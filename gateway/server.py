#!/usr/bin/env python3
"""Personal UI live gateway: read-only `owner_attention` over the tailnet.

Serves the live Vite build at `/personal-ui/` and one JSON endpoint:

    GET /api/attention   (Authorization: Bearer <token>)
    GET /api/health

Data comes from read-only Orca CLI calls (`bot item list`, `bot work list`,
`worktree ps`) plus optional `gh pr view` enrichment for linked PRs. There is
no write path: every non-GET/HEAD/OPTIONS request is refused.

Security posture:
  * binds one address (tailnet IP by default), never 0.0.0.0;
  * bearer token read from a 0600 file and compared in constant time;
  * CORS allows only the configured live app origin;
  * API responses contain only the `owner_attention` fields the UI renders.
"""

from __future__ import annotations

import hmac
import json
import mimetypes
import os
import posixpath
import re
import shutil
import stat
import subprocess
import sys
import threading
import time
import traceback
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from typing import Any
from urllib.parse import urlsplit

from attention import (
    build_feed,
    checks_from_gh_rollup,
    normalize_orca_checks,
)

SERVICE = "personal-ui-gateway"
VERSION = "1.0.0"
GITHUB_PR_RE = re.compile(r"https://github\.com/([^/]+)/([^/]+)/pull/(\d+)")


def _env(name: str, default: str) -> str:
    value = os.environ.get(name)
    return value if value not in (None, "") else default


def _env_float(name: str, default: float) -> float:
    try:
        return float(os.environ.get(name, default))
    except (TypeError, ValueError):
        return default


def _env_int(name: str, default: int) -> int:
    try:
        return int(os.environ.get(name, default))
    except (TypeError, ValueError):
        return default


def _iso_now() -> str:
    return time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())


def log(message: str) -> None:
    sys.stderr.write(f"{_iso_now()} {SERVICE}: {message}\n")
    sys.stderr.flush()


class GatewayError(RuntimeError):
    """A source failed; the HTTP layer turns this into a 503."""


class Collector:
    """Collects Orca/GitHub state and caches the mapped feed."""

    def __init__(self, config: dict[str, Any]) -> None:
        self.config = config
        self._lock = threading.Lock()
        self._feed: dict[str, Any] | None = None
        self._feed_at = 0.0
        self._feed_error: str | None = None
        self._pr_cache: dict[str, tuple[float, dict[str, Any]]] = {}
        self._orca = shutil.which("orca")
        self._gh = shutil.which("gh")

    # ---- subprocess helpers -------------------------------------------------

    def _run_json(self, args: list[str], timeout: float) -> dict[str, Any]:
        if not self._orca:
            raise GatewayError("orca CLI not found on PATH")
        try:
            proc = subprocess.run(
                args,
                capture_output=True,
                text=True,
                timeout=timeout,
                check=False,
                env=os.environ.copy(),
            )
        except subprocess.TimeoutExpired as exc:
            raise GatewayError(f"{args[1]} timed out after {timeout:g}s") from exc
        except OSError as exc:
            raise GatewayError(f"{args[1]} could not start: {exc}") from exc

        if proc.returncode != 0:
            detail = (proc.stderr or proc.stdout or "").strip().splitlines()
            raise GatewayError(
                f"{' '.join(args[:3])} exited {proc.returncode}: "
                f"{detail[-1] if detail else 'no output'}"
            )
        try:
            payload = json.loads(proc.stdout)
        except json.JSONDecodeError as exc:
            raise GatewayError(f"{args[1]} returned non-JSON output") from exc
        if not payload.get("ok"):
            error = payload.get("error") or {}
            raise GatewayError(str(error.get("message") or f"{args[1]} returned ok=false"))
        return payload.get("result") or {}

    def _orca_json(self, args: list[str]) -> dict[str, Any]:
        return self._run_json(["orca", *args, "--json"], self.config["source_timeout"])

    # ---- source collection --------------------------------------------------

    def _collect_orca(self) -> tuple[list[dict[str, Any]], list[dict[str, Any]], list[dict[str, Any]]]:
        bot = self.config["bot"]
        items = self._orca_json(
            ["bot", "item", "list", "--bot", bot, "--all", "--limit", "100"]
        ).get("items") or []
        works = self._orca_json(["bot", "work", "list", "--bot", bot]).get("items") or []
        worktrees = self._orca_json(
            ["worktree", "ps", "--since", self.config["worktree_since"], "--limit", "100"]
        ).get("worktrees") or []
        return items, works, worktrees

    def _gh_pr(self, number: int, owner: str, repo: str) -> dict[str, Any] | None:
        if not self._gh:
            return None
        args = [
            "gh",
            "pr",
            "view",
            str(number),
            "--repo",
            f"{owner}/{repo}",
            "--json",
            "number,title,state,url,reviewDecision,statusCheckRollup",
        ]
        try:
            proc = subprocess.run(
                args,
                capture_output=True,
                text=True,
                timeout=self.config["gh_timeout"],
                check=False,
                env=os.environ.copy(),
            )
        except (subprocess.TimeoutExpired, OSError) as exc:
            log(f"gh pr view {owner}/{repo}#{number} failed: {exc}")
            return None
        if proc.returncode != 0:
            log(f"gh pr view {owner}/{repo}#{number} exited {proc.returncode}")
            return None
        try:
            return json.loads(proc.stdout)
        except json.JSONDecodeError:
            return None

    def _collect_prs(
        self, items: list[dict[str, Any]], works: list[dict[str, Any]]
    ) -> dict[str, dict[str, Any]]:
        prs: dict[str, dict[str, Any]] = {}
        for item in items:
            for link in item.get("links") or []:
                pr = link.get("pr") or {}
                if link.get("kind") == "pr" and pr.get("ref"):
                    prs[pr["ref"]] = dict(pr)
        for work in works:
            pr = work.get("pr") or {}
            if pr.get("ref"):
                prs[pr["ref"]] = dict(pr)

        now = time.time()
        for ref, pr in list(prs.items()):
            match = GITHUB_PR_RE.match(str(pr.get("url") or ""))
            if not match:
                pr["checks"] = normalize_orca_checks(pr.get("checks"))
                continue
            owner, repo, number = match.group(1), match.group(2), int(match.group(3))

            cached = self._pr_cache.get(ref)
            if cached and now - cached[0] < self.config["pr_cache_ttl"]:
                pr.update(cached[1])
                continue

            gh = self._gh_pr(number, owner, repo)
            enrichment: dict[str, Any] = {}
            if gh:
                enrichment = {
                    "state": str(gh.get("state") or pr.get("state") or "").upper(),
                    "title": gh.get("title") or pr.get("title"),
                    "url": gh.get("url") or pr.get("url"),
                    "checks": checks_from_gh_rollup(gh.get("statusCheckRollup")),
                    "review": _review_label(gh.get("reviewDecision")),
                }
            else:
                enrichment = {
                    "state": str(pr.get("state") or "").upper(),
                    "checks": normalize_orca_checks(pr.get("checks")),
                    "review": _review_label(pr.get("review")),
                }
            enrichment["ownerRepo"] = f"{owner}/{repo}"
            enrichment["number"] = number
            self._pr_cache[ref] = (now, enrichment)
            pr.update(enrichment)
        return prs

    # ---- public API ---------------------------------------------------------

    def get_feed(self) -> tuple[dict[str, Any], bool, float]:
        """Return (feed, stale, age_seconds). Raises GatewayError if cold and down."""
        with self._lock:
            age = time.time() - self._feed_at
            if self._feed is not None and age < self.config["cache_ttl"]:
                return self._feed, False, age
            try:
                feed = self._refresh()
            except Exception as exc:  # noqa: BLE001 - surface a useful 503
                self._feed_error = str(exc)
                log(f"refresh failed: {exc}")
                if self._feed is not None:
                    return self._feed, True, age
                raise GatewayError(str(exc)) from exc
            self._feed = feed
            self._feed_at = time.time()
            self._feed_error = None
            return feed, False, 0.0

    def _refresh(self) -> dict[str, Any]:
        started = time.monotonic()
        items, works, worktrees = self._collect_orca()
        prs = self._collect_prs(items, works)
        feed = build_feed(
            bot_name=self.config["bot"],
            items=items,
            works=works,
            worktrees=worktrees,
            pr_status=prs,
            stale_worker_hours=self.config["stale_worker_hours"],
            agent_wait_hours=self.config["agent_wait_hours"],
        )
        feed["gateway"] = {
            "service": SERVICE,
            "version": VERSION,
            "bot": self.config["bot"],
            "read_only": True,
            "collect_ms": round((time.monotonic() - started) * 1000),
            "sources": ["orca bot item list", "orca bot work list", "orca worktree ps", "gh pr view"],
        }
        return feed


def _review_label(value: Any) -> str:
    key = str(value or "").upper()
    return {
        "APPROVED": "已批准",
        "CHANGES_REQUESTED": "要求修改",
        "REVIEW_REQUIRED": "等待评审",
    }.get(key, "无评审结论")


def _load_token(path: str) -> str:
    try:
        info = os.stat(path)
    except FileNotFoundError as exc:
        raise SystemExit(f"token file not found: {path}") from exc
    if info.st_mode & 0o077:
        raise SystemExit(f"token file must be 0600 (mode is {stat.S_IMODE(info.st_mode):04o}): {path}")
    with open(path, "r", encoding="utf-8") as handle:
        token = handle.read().strip()
    if len(token) < 24:
        raise SystemExit(f"token file is too short (<24 chars): {path}")
    return token


def _config() -> dict[str, Any]:
    host = _env("PERSONAL_UI_HOST", "100.71.21.59")
    port = _env_int("PERSONAL_UI_PORT", 8092)
    token_file = _env(
        "PERSONAL_UI_TOKEN_FILE", os.path.expanduser("~/.config/personal-ui/gateway-token")
    )
    static_dir = _env(
        "PERSONAL_UI_STATIC_DIR", os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "dist")
    )
    return {
        "host": host,
        "port": port,
        "token": _load_token(token_file),
        "static_dir": os.path.abspath(static_dir),
        "bot": _env("PERSONAL_UI_BOT", "Engineering"),
        "allowed_origin": _env("PERSONAL_UI_ALLOWED_ORIGIN", f"http://{host}:{port}"),
        "worktree_since": _env("PERSONAL_UI_WORKTREE_SINCE", "7d"),
        "cache_ttl": _env_float("PERSONAL_UI_CACHE_TTL", 30.0),
        "pr_cache_ttl": _env_float("PERSONAL_UI_PR_CACHE_TTL", 120.0),
        "source_timeout": _env_float("PERSONAL_UI_SOURCE_TIMEOUT", 25.0),
        "gh_timeout": _env_float("PERSONAL_UI_GH_TIMEOUT", 10.0),
        "stale_worker_hours": _env_float("PERSONAL_UI_STALE_WORKER_HOURS", 6.0),
        "agent_wait_hours": _env_float("PERSONAL_UI_AGENT_WAIT_HOURS", 6.0),
    }


class GatewayServer(ThreadingHTTPServer):
    daemon_threads = True
    allow_reuse_address = True

    def __init__(self, address: tuple[str, int], config: dict[str, Any], collector: Collector):
        super().__init__(address, GatewayHandler)
        self.config = config
        self.collector = collector

    def server_bind(self) -> None:
        # Keep the configured bind address; never fall back to all interfaces.
        super().server_bind()


class GatewayHandler(BaseHTTPRequestHandler):
    server_version = f"{SERVICE}/{VERSION}"
    protocol_version = "HTTP/1.1"

    # ---- plumbing -----------------------------------------------------------

    @property
    def config(self) -> dict[str, Any]:
        return self.server.config  # type: ignore[attr-defined]

    @property
    def collector(self) -> Collector:
        return self.server.collector  # type: ignore[attr-defined]

    def log_message(self, fmt: str, *args: Any) -> None:
        log(f"{self.address_string()} {fmt % args}")

    def _send(
        self,
        status: int,
        body: bytes = b"",
        content_type: str = "text/plain; charset=utf-8",
        extra: dict[str, str] | None = None,
        head_only: bool = False,
    ) -> None:
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("X-Frame-Options", "DENY")
        for key, value in (extra or {}).items():
            self.send_header(key, value)
        self.end_headers()
        if body and not head_only:
            self.wfile.write(body)

    def _json(self, status: int, payload: dict[str, Any], extra: dict[str, str] | None = None) -> None:
        body = json.dumps(payload, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
        headers = {"Cache-Control": "no-store", **(extra or {})}
        self._send(status, body, "application/json; charset=utf-8", headers)

    def _cors_headers(self) -> dict[str, str]:
        return {
            "Access-Control-Allow-Origin": self.config["allowed_origin"],
            "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
            "Access-Control-Allow-Headers": "Authorization, Content-Type",
            "Access-Control-Max-Age": "600",
            "Vary": "Origin",
        }

    def _origin_allowed(self) -> bool:
        origin = self.headers.get("Origin")
        return origin is None or origin == self.config["allowed_origin"]

    def _authorized(self) -> bool:
        header = self.headers.get("Authorization", "")
        if not header.startswith("Bearer "):
            return False
        return hmac.compare_digest(header[7:].strip(), self.config["token"])

    # ---- methods ------------------------------------------------------------

    def do_OPTIONS(self) -> None:  # noqa: N802
        path = urlsplit(self.path).path
        if not path.startswith("/api/"):
            self._send(HTTPStatus.NO_CONTENT)
            return
        if not self._origin_allowed():
            self._json(HTTPStatus.FORBIDDEN, {"error": "origin_not_allowed"})
            return
        self._send(HTTPStatus.NO_CONTENT, extra=self._cors_headers())

    def do_HEAD(self) -> None:  # noqa: N802
        self._route(head_only=True)

    def do_GET(self) -> None:  # noqa: N802
        self._route(head_only=False)

    def _read_only(self) -> None:
        self._json(
            HTTPStatus.METHOD_NOT_ALLOWED,
            {"error": "read_only", "message": "This gateway only serves GET/HEAD/OPTIONS."},
            {"Allow": "GET, HEAD, OPTIONS"},
        )

    do_POST = _read_only  # noqa: N815
    do_PUT = _read_only  # noqa: N815
    do_PATCH = _read_only  # noqa: N815
    do_DELETE = _read_only  # noqa: N815

    def _route(self, *, head_only: bool) -> None:
        path = urlsplit(self.path).path
        if path.startswith("/api/"):
            self._route_api(path, head_only=head_only)
            return
        self._route_static(path, head_only=head_only)

    # ---- API ----------------------------------------------------------------

    def _route_api(self, path: str, *, head_only: bool) -> None:
        if not self._origin_allowed():
            self._json(HTTPStatus.FORBIDDEN, {"error": "origin_not_allowed"})
            return

        if path == "/api/health":
            self._json(
                HTTPStatus.OK,
                {
                    "ok": True,
                    "service": SERVICE,
                    "version": VERSION,
                    "read_only": True,
                    "generated_at": _iso_now(),
                },
                self._cors_headers(),
            )
            return

        if path != "/api/attention":
            self._json(HTTPStatus.NOT_FOUND, {"error": "not_found"}, self._cors_headers())
            return

        if not self._authorized():
            self._json(
                HTTPStatus.UNAUTHORIZED,
                {"error": "unauthorized", "message": "Send Authorization: Bearer <token>."},
                {**self._cors_headers(), "WWW-Authenticate": 'Bearer realm="personal-ui"'},
            )
            return

        try:
            feed, stale, age = self.collector.get_feed()
        except GatewayError as exc:
            self._json(
                HTTPStatus.SERVICE_UNAVAILABLE,
                {
                    "error": "gateway_unavailable",
                    "message": "Orca sources are not readable right now. Retry shortly.",
                    "detail": str(exc),
                    "generated_at": _iso_now(),
                },
                self._cors_headers(),
            )
            return
        except Exception:  # noqa: BLE001 - never leak a traceback to the client
            log("unhandled error:\n" + traceback.format_exc())
            self._json(
                HTTPStatus.INTERNAL_SERVER_ERROR,
                {"error": "internal", "generated_at": _iso_now()},
                self._cors_headers(),
            )
            return

        payload = dict(feed)
        if stale:
            payload["stale"] = True
            payload["stale_seconds"] = round(age)
        self._json(HTTPStatus.OK, payload, self._cors_headers())

    # ---- static app ---------------------------------------------------------

    def _route_static(self, path: str, *, head_only: bool) -> None:
        if path in ("", "/"):
            self._redirect("/personal-ui/")
            return
        if path == "/personal-ui":
            self._redirect("/personal-ui/")
            return
        if not path.startswith("/personal-ui/"):
            self._send(HTTPStatus.NOT_FOUND, b"Not found\n", head_only=head_only)
            return

        relative = posixpath.normpath(path[len("/personal-ui/") :])
        if relative in ("", "."):
            relative = "index.html"
        if relative.startswith("..") or relative.startswith("/"):
            self._send(HTTPStatus.FORBIDDEN, b"Forbidden\n", head_only=head_only)
            return

        root = self.config["static_dir"]
        candidate = os.path.abspath(os.path.join(root, relative))
        if os.path.commonpath([root, candidate]) != root:
            self._send(HTTPStatus.FORBIDDEN, b"Forbidden\n", head_only=head_only)
            return

        # SPA fallback: unknown extension-less paths get index.html.
        if not os.path.isfile(candidate) and "." not in posixpath.basename(relative):
            candidate = os.path.join(root, "index.html")

        if not os.path.isfile(candidate):
            self._send(HTTPStatus.NOT_FOUND, b"Not found\n", head_only=head_only)
            return

        try:
            with open(candidate, "rb") as handle:
                body = handle.read()
        except OSError:
            self._send(HTTPStatus.INTERNAL_SERVER_ERROR, b"Read error\n", head_only=head_only)
            return

        content_type = mimetypes.guess_type(candidate)[0] or "application/octet-stream"
        if candidate.endswith(".webmanifest"):
            content_type = "application/manifest+json"
        if candidate.endswith((".html", ".js", ".css")):
            content_type += "; charset=utf-8"

        if "/assets/" in path:
            cache = "public, max-age=31536000, immutable"
        elif candidate.endswith(("index.html", "sw.js", "registerSW.js")) or candidate.endswith(".webmanifest"):
            cache = "no-cache"
        else:
            cache = "public, max-age=3600"

        self._send(
            HTTPStatus.OK,
            body,
            content_type,
            {
                "Cache-Control": cache,
                "Content-Security-Policy": (
                    "default-src 'self'; img-src 'self' data:; "
                    "style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; "
                    "connect-src 'self'; font-src 'self' data:; manifest-src 'self'; "
                    "worker-src 'self'"
                ),
            },
            head_only=head_only,
        )

    def _redirect(self, location: str) -> None:
        self._send(HTTPStatus.FOUND, b"", extra={"Location": location})


def main() -> int:
    config = _config()
    if not os.path.isfile(os.path.join(config["static_dir"], "index.html")):
        log(f"warning: static dir has no index.html: {config['static_dir']}")

    collector = Collector(config)
    server = GatewayServer((config["host"], config["port"]), config, collector)
    log(
        f"listening on http://{config['host']}:{config['port']} "
        f"(bot={config['bot']}, origin={config['allowed_origin']}, static={config['static_dir']})"
    )
    try:
        server.serve_forever(poll_interval=0.5)
    except KeyboardInterrupt:
        log("shutting down")
    finally:
        server.server_close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
