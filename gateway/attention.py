"""Pure mapping: Orca Engineering state -> Personal UI `owner_attention`.

No I/O in this module so the mapping is unit-testable. `server.py` collects the
raw Orca/GitHub state and passes it in.

Privacy rule for v1: only fields the UI needs leave the gateway. Item
descriptions, done-means, comments and the full ask body are never copied into
the feed. A Needs-you item contributes its title, the ask *gist*, and the
decision *option labels* only.
"""

from __future__ import annotations

import re
import time
from typing import Any, Iterable

# Sections understood by src/types.ts.
DECIDE = "decide"
TODAY = "today"
REPLY = "reply"
STUCK = "stuck"
PROTECTED = "protected"

DOMAIN = "engineering"

STATUS_LABEL = {
    "in_progress": "进行中",
    "planned": "计划中",
    "waiting": "等待中",
    "needs_you": "Needs you",
}

# Conservative title/gist classifier. Engineering items today do not match;
# the mapping is still implemented (and unit-tested) so payment/identity items
# can never grow an execute button.
PROTECTED_RE = re.compile(
    r"支付|付款|续费|充值|购买|下单|身份|护照|身份证|银行|发票|合同|签署|官方门户"
    r"|billing|payment|identity|renew|subscribe",
    re.IGNORECASE,
)

CHECK_FAILURE = {"FAILURE", "TIMED_OUT", "ACTION_REQUIRED", "CANCELLED", "ERROR", "FAILING"}
CHECK_PENDING = {"PENDING", "QUEUED", "IN_PROGRESS", "WAITING", "EXPECTED", "REQUESTED"}


def _truncate(text: Any, limit: int) -> str:
    value = "" if text is None else str(text)
    value = re.sub(r"\s+", " ", value).strip()
    if len(value) <= limit:
        return value
    return value[: limit - 1].rstrip() + "…"


def _iso(ms: Any) -> str:
    try:
        return time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(float(ms) / 1000.0))
    except (TypeError, ValueError, OverflowError, OSError):
        return time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())


def _age_hours(ms: Any, now_ms: float) -> float:
    try:
        return max(0.0, (now_ms - float(ms)) / 3_600_000.0)
    except (TypeError, ValueError):
        return 0.0


def _age_text(hours: float) -> str:
    if hours < 1:
        return f"{max(1, round(hours * 60))} 分钟"
    if hours < 48:
        return f"{hours:.1f} 小时".replace(".0 ", " ")
    return f"{hours / 24:.1f} 天".replace(".0 ", " ")


def _read_action(label: str) -> dict[str, Any]:
    """A local, in-app read action; the card's `detail` is shown in the modal."""
    return {"id": "view", "label": label, "kind": "read"}


def _link_action(label: str, url: str) -> dict[str, Any]:
    return {"id": "open", "label": label, "kind": "read", "href": url}


def _decision_detail(question: dict[str, Any]) -> str:
    """Gist + question/option labels. Never the full ask body."""
    lines: list[str] = []
    gist = _truncate(question.get("gist"), 320)
    if gist:
        lines.append(gist)
    for decision in question.get("decisions") or []:
        ask = _truncate(decision.get("question"), 200)
        if not ask:
            continue
        if lines:
            lines.append("")
        lines.append(f"问题：{ask}")
        for index, reply in enumerate(decision.get("replies") or [], start=1):
            label = _truncate(reply.get("label"), 140)
            if not label:
                continue
            recommended = "（推荐）" if reply.get("recommended") else ""
            lines.append(f"{index}. {label}{recommended}")
    return "\n".join(lines) or "在 Orca 中查看这个决定。"


def _base_item(
    *,
    item_id: str,
    section: str,
    title: str,
    why_now: str,
    impact: str,
    risk: str,
    source: str,
    now_ms: float,
    actions: list[dict[str, Any]],
    detail: str | None = None,
    deadline: str | None = None,
) -> dict[str, Any]:
    out: dict[str, Any] = {
        "id": item_id,
        "section": section,
        "domain": DOMAIN,
        "title": title,
        "why_now": why_now,
        "deadline": deadline,
        "impact": impact,
        "risk": risk,
        "source": source,
        "last_verified": _iso(now_ms),
        "actions": actions,
    }
    if detail:
        out["detail"] = detail
    return out


def _official_url(item: dict[str, Any]) -> str | None:
    for link in item.get("links") or []:
        for key in ("url", "href"):
            value = link.get(key)
            if isinstance(value, str) and value.startswith("http"):
                return value
        ref = link.get("ref")
        if link.get("kind") in {"url", "link"} and isinstance(ref, str) and ref.startswith("http"):
            return ref
    return None


def _is_protected(item: dict[str, Any], ask_text: str) -> bool:
    haystack = f"{item.get('title') or ''} {ask_text}"
    return bool(PROTECTED_RE.search(haystack))


def _needs_item(item: dict[str, Any], now_ms: float) -> dict[str, Any]:
    question = item.get("question") or {}
    number = item.get("number")
    gist = _truncate(question.get("gist"), 240) or "Orca item 标记为 Needs you，正在等你决定。"
    detail = _decision_detail(question)
    source = f"Orca · {item.get('owner', {}).get('name') or 'Engineering'} item #{number}"

    if _is_protected(item, gist):
        url = _official_url(item)
        action: dict[str, Any] = {
            "id": "official",
            "label": "打开官方页面" if url else "在官方应用处理",
            "kind": "protected",
        }
        if url:
            action["official_url"] = url
        return _base_item(
            item_id=f"live:{DOMAIN}:protected:{number}",
            section=PROTECTED,
            title=_truncate(item.get("title"), 160),
            why_now=gist,
            impact="high",
            risk="high",
            source=source,
            now_ms=now_ms,
            actions=[action],
            detail=detail,
        )

    return _base_item(
        item_id=f"live:{DOMAIN}:item:{number}",
        section=DECIDE,
        title=_truncate(item.get("title"), 160),
        why_now=gist,
        impact="high",
        risk="none",
        source=source,
        now_ms=now_ms,
        actions=[_read_action("查看决定与选项")],
        detail=detail,
    )


def _waiting_item(item: dict[str, Any], now_ms: float) -> dict[str, Any]:
    number = item.get("number")
    wait = item.get("wait") or {}
    reason = _truncate(wait.get("text"), 260) or "Orca item 处于等待状态。"
    since = _age_text(_age_hours(wait.get("at"), now_ms))
    updated = _age_text(_age_hours(item.get("updatedAt"), now_ms))
    detail = f"等待原因：{reason}\n等待开始：{since}前\n最近更新：{updated}前\n在 Orca 中处理：item #{number}"
    return _base_item(
        item_id=f"live:{DOMAIN}:waiting:{number}",
        section=STUCK,
        title=f"等待中：{_truncate(item.get('title'), 140)}",
        why_now=reason,
        impact="medium",
        risk="low",
        source=f"Orca · Engineering item #{number}",
        now_ms=now_ms,
        actions=[_read_action("查看等待原因")],
        detail=detail,
    )


def _active_item(item: dict[str, Any], now_ms: float) -> dict[str, Any]:
    number = item.get("number")
    status = item.get("status") or "in_progress"
    label = STATUS_LABEL.get(status, status)
    updated = _age_text(_age_hours(item.get("updatedAt"), now_ms))
    why = f"Orca 中标记为「{label}」· 最近更新 {updated}前；本版尚未接入日历，因此没有截止时间。"
    detail = (
        f"item #{number} · {_truncate(item.get('title'), 200)}\n"
        f"状态：{label}\n最近更新：{updated}前\n"
        "本版只读；请在 Orca 中推进这个 item。"
    )
    return _base_item(
        item_id=f"live:{DOMAIN}:active:{number}",
        section=TODAY,
        title=_truncate(item.get("title"), 160),
        why_now=why,
        impact="medium",
        risk="none",
        source=f"Orca · Engineering item #{number}",
        now_ms=now_ms,
        actions=[_read_action("查看 item 状态")],
        detail=detail,
    )


def _work_item(work: dict[str, Any], now_ms: float, stale_hours: float) -> dict[str, Any] | None:
    state = work.get("state")
    age = _age_hours(work.get("startedAt"), now_ms)
    if state == "failed":
        why = f"worker 状态 failed · 开始于 {_age_text(age)}前"
        impact = "high"
        title = f"Worker 失败：{_truncate(work.get('title'), 140)}"
    elif state == "working" and age >= stale_hours:
        why = f"worker 仍在 working，已运行 {_age_text(age)}，超过 {stale_hours:g} 小时阈值"
        impact = "medium"
        title = f"Worker 运行超过 {stale_hours:g} 小时：{_truncate(work.get('title'), 130)}"
    else:
        return None

    work_id = work.get("dispatchId") or work.get("id")
    detail = (
        f"worker：{_truncate(work.get('title'), 200)}\n"
        f"状态：{state}\n开始：{_age_text(age)}前\n"
        f"dispatch：{work_id}\n来源：Orca bot work list"
    )
    pr = work.get("pr") or {}
    if pr.get("url"):
        detail += f"\nPR：{pr.get('url')}"
    return _base_item(
        item_id=f"live:{DOMAIN}:work:{work_id}",
        section=STUCK,
        title=title,
        why_now=why,
        impact=impact,
        risk="low",
        source=f"Orca · Engineering worker {work_id}",
        now_ms=now_ms,
        actions=[_read_action("查看 worker 状态")],
        detail=detail,
    )


def _agent_item(worktree: dict[str, Any], agent: dict[str, Any], now_ms: float, wait_hours: float) -> dict[str, Any] | None:
    state = agent.get("state")
    started = agent.get("stateStartedAt") or agent.get("updatedAt")
    age = _age_hours(started, now_ms)
    if state not in {"waiting", "blocked"} or age < wait_hours:
        return None

    name = worktree.get("displayName") or worktree.get("repo") or "worktree"
    task = agent.get("taskTitle") or agent.get("displayName") or "(untitled agent)"
    session = agent.get("orcaSessionId") or agent.get("paneKey")
    detail = (
        f"agent：{_truncate(task, 200)}\n状态：{state}\n已等待：{_age_text(age)}\n"
        f"worktree：{name}\n会话：{session}"
    )
    return _base_item(
        item_id=f"live:{DOMAIN}:agent:{session}",
        section=STUCK,
        title=f"Agent 等待输入超过 {wait_hours:g} 小时：{_truncate(task, 120)}",
        why_now=f"worktree「{_truncate(name, 60)}」里的 agent 已 {_age_text(age)}没有推进",
        impact="medium",
        risk="low",
        source=f"Orca · worktree {name}",
        now_ms=now_ms,
        actions=[_read_action("查看 agent 状态")],
        detail=detail,
    )


def _pr_item(ref: str, status: dict[str, Any], now_ms: float) -> dict[str, Any] | None:
    state = str(status.get("state") or "").upper()
    if state in {"MERGED", "CLOSED"}:
        return None

    checks = status.get("checks") or "none"
    title = _truncate(status.get("title"), 140) or ref
    url = status.get("url") or ""
    review = status.get("review") or "无评审结论"
    number = status.get("number")
    owner_repo = status.get("ownerRepo") or ""
    source = f"Orca · GitHub {owner_repo}#{number}" if owner_repo else f"Orca · GitHub {ref}"

    if checks == "failure":
        section, impact, risk = STUCK, "high", "medium"
        why = f"CI 检查失败 · {review}"
    elif checks == "pending":
        section, impact, risk = TODAY, "medium", "low"
        why = f"CI 检查仍在运行 · {review}"
    else:
        section, impact, risk = TODAY, "low", "low"
        why = "未拿到 CI 检查结果（Actions 可能未启用）· 只读展示"

    detail = f"PR：{title}\n状态：{state or 'OPEN'}\nCI：{checks}\n评审：{review}"
    if url:
        detail += f"\n{url}"
    actions = [_link_action("打开 PR", url)] if url else [_read_action("查看 PR 详情")]
    return _base_item(
        item_id=f"live:{DOMAIN}:pr:{ref}",
        section=section,
        title=f"PR #{number}：{title}" if number else f"PR：{title}",
        why_now=why,
        impact=impact,
        risk=risk,
        source=source,
        now_ms=now_ms,
        actions=actions,
        detail=detail,
    )


def normalize_orca_checks(value: Any) -> str:
    text = str(value or "").lower()
    if text in {"success", "passing", "passed"}:
        return "success"
    if text in {"failure", "failing", "failed", "error"}:
        return "failure"
    if text in {"pending", "queued", "in_progress", "waiting"}:
        return "pending"
    return "none"


def checks_from_gh_rollup(rollup: Iterable[dict[str, Any]] | None) -> str:
    entries = list(rollup or [])
    if not entries:
        return "none"
    conclusions = {
        str(entry.get("conclusion") or entry.get("state") or "").upper() for entry in entries
    }
    conclusions.discard("")
    if conclusions & CHECK_FAILURE:
        return "failure"
    if conclusions & CHECK_PENDING:
        return "pending"
    if conclusions and conclusions <= {"SUCCESS", "SKIPPED", "NEUTRAL"}:
        return "success"
    return "none"


def _impact_rank(item: dict[str, Any]) -> int:
    return {"high": 0, "medium": 1, "low": 2}.get(item.get("impact", ""), 3)


def build_feed(
    *,
    bot_name: str,
    items: list[dict[str, Any]],
    works: list[dict[str, Any]],
    worktrees: list[dict[str, Any]],
    pr_status: dict[str, dict[str, Any]],
    now_ms: float | None = None,
    stale_worker_hours: float = 6.0,
    agent_wait_hours: float = 6.0,
) -> dict[str, Any]:
    """Build the `owner_attention` feed from already-collected Orca state."""
    now = float(now_ms if now_ms is not None else time.time() * 1000)

    feed_items: list[dict[str, Any]] = []
    seen_ids: set[str] = set()

    def add(item: dict[str, Any] | None) -> None:
        if not item or item["id"] in seen_ids:
            return
        seen_ids.add(item["id"])
        feed_items.append(item)

    for item in items:
        status = item.get("status")
        if status == "needs_you":
            add(_needs_item(item, now))
        elif status == "waiting":
            add(_waiting_item(item, now))
        elif status in {"in_progress", "planned"}:
            add(_active_item(item, now))

    for work in works:
        add(_work_item(work, now, stale_worker_hours))

    for worktree in worktrees:
        for agent in worktree.get("agents") or []:
            add(_agent_item(worktree, agent, now, agent_wait_hours))

    for ref, status in pr_status.items():
        add(_pr_item(ref, status, now))

    # Stable, useful order inside each section: impact, then recency is already
    # baked into the source order; keep source order after impact.
    feed_items.sort(key=lambda item: _impact_rank(item))

    counts: dict[str, int] = {DECIDE: 0, TODAY: 0, REPLY: 0, STUCK: 0, PROTECTED: 0}
    for item in feed_items:
        counts[item["section"]] = counts.get(item["section"], 0) + 1

    return {
        "mode": "live",
        "generated_at": _iso(now),
        "owner_label": bot_name,
        "items": feed_items,
        "counts": counts,
    }
