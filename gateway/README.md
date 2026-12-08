# Personal UI live gateway

Read-only bridge between Orca (Engineering) and the live Personal UI build.
It runs on A1, binds the Tailnet address only, and serves one JSON endpoint plus
the Vite build.

```
Mac / tailnet browser
  └── http://100.71.21.59:8092/personal-ui/     (static live build)
        └── GET /api/attention  (Bearer token)  (same origin)
              └── orca bot item list --bot Engineering --all
                  orca bot work list --bot Engineering
                  orca worktree ps --since 7d
                  gh pr view <n> --repo <owner/repo>   (linked PRs only)
```

## Contract

`GET /api/attention` → `200 application/json`

```json
{
  "mode": "live",
  "generated_at": "2026-12-08T11:20:00Z",
  "owner_label": "Engineering",
  "counts": { "decide": 17, "today": 5, "reply": 0, "stuck": 8, "protected": 0 },
  "items": [
    {
      "id": "live:engineering:item:310",
      "section": "decide",
      "domain": "engineering",
      "title": "…",
      "why_now": "…",
      "deadline": null,
      "impact": "high",
      "risk": "none",
      "source": "Orca · Engineering item #310",
      "last_verified": "2026-12-08T11:20:00Z",
      "detail": "question gist + option labels only",
      "actions": [{ "id": "view", "label": "查看决定与选项", "kind": "read" }]
    }
  ]
}
```

`items[]` matches `src/types.ts` (`AttentionItem`). `counts` and the optional
`gateway`/`stale` fields are additive and ignored by the renderer.

### Mapping

| Orca source | Section | Notes |
| --- | --- | --- |
| item `status=needs_you` | `decide` | title + ask **gist** + decision option labels; no full ask body, description, done-means or comments |
| item `status=needs_you` matching payment/identity/renewal keywords | `protected` | only a `protected` action (official URL when the item has one) and the flow's local reminder; **no write/execute action** |
| item `status=planned` / `in_progress` | `today` | honest "no calendar deadline yet" copy |
| item `status=waiting` | `stuck` | `wait.text` becomes why-now |
| `orca bot work list` `failed` | `stuck` | worker title + dispatch id |
| `orca bot work list` `working` ≥ 6 h | `stuck` | threshold `PERSONAL_UI_STALE_WORKER_HOURS` |
| `orca worktree ps` agent `waiting`/`blocked` ≥ 6 h | `stuck` | threshold `PERSONAL_UI_AGENT_WAIT_HOURS` |
| linked PR CI `failure` | `stuck` | `gh pr view` rollup, falling back to Orca's cached `pr.checks` |
| linked PR CI `pending`/`none` | `today` | read-only PR link |
| `reply` / calendar / mail | empty | not connected in v1 |

Every action is `kind: "read"` (or `protected` for the protected section).
There is no write path: non-GET/HEAD/OPTIONS requests return `405 read_only`.

## Security

- Binds exactly `PERSONAL_UI_HOST` (default `100.71.21.59`), never `0.0.0.0`.
- Bearer token is read at startup from `PERSONAL_UI_TOKEN_FILE`, which must be
  mode `0600`; comparison uses `hmac.compare_digest`.
- CORS only allows `PERSONAL_UI_ALLOWED_ORIGIN` (the live app origin). Same
  origin requests work without CORS.
- API responses are `Cache-Control: no-store`; static HTML/SW are `no-cache`.
- No token is compiled into either the public Pages bundle or the live bundle.
  The live page asks for the token once and stores it in that browser's
  `localStorage` under `personal-ui-gateway-token`.
- `/api/health` is unauthenticated and returns only `{ok, service, version}`.

## Source commands (audited)

All are read-only and work from a plain environment with `HOME` and `PATH`:

```sh
orca bot item list --bot Engineering --all --limit 100 --json
# result.items[]: {uid, number, title, description, doneMeans, status,
#   question:{gist,text,decisions:[{question,replies:[{label,recommended}]}]},
#   wait:{text,at}, links:[{kind,ref,pr:{number,url,state,checks,review,title}}],
#   updatedAt, lastActivityAt}

orca bot work list --bot Engineering --json
# result.items[]: {id, dispatchId, title, state, workspace, pr, startedAt, source}

orca worktree ps --since 7d --limit 100 --json
# result.worktrees[].agents[]: {orcaSessionId, state, taskTitle, stateStartedAt}

gh pr view <n> --repo <owner/repo> \
  --json number,title,state,url,reviewDecision,statusCheckRollup
```

Cross-bot items are technically readable with `--bot <name>` from the
Engineering bot context. v1 deliberately stays Engineering-only: domain
judgment and permissions stay with each owning bot, and the next step is for
those bots to publish the same `owner_attention` contract (item 310's plan).

## Run locally (A1)

```sh
python3 -m unittest discover -s gateway -p 'test_*.py'
PERSONAL_UI_HOST=127.0.0.1 \
PERSONAL_UI_PORT=8092 \
PERSONAL_UI_TOKEN_FILE=$HOME/.config/personal-ui/gateway-token \
PERSONAL_UI_STATIC_DIR=$HOME/personal-ui-live/static \
PERSONAL_UI_ALLOWED_ORIGIN=http://127.0.0.1:8092 \
python3 gateway/server.py
```

## Deploy to A1

```sh
gh run list --workflow live.yml --branch "$(git rev-parse --abbrev-ref HEAD)"
gateway/deploy-a1.sh <run-id>
```

The script downloads the `personal-ui-live` artifact, installs it under
`~/personal-ui-live/`, copies this gateway, creates
`~/.config/personal-ui/gateway-token` (0600) once, writes
`~/.config/personal-ui/gateway.env` (0600) once, installs
`gateway/personal-ui-live.service` as a user unit and restarts it. The token is
never printed. `gateway/gateway.env.example` documents the env file.

## Rollback

```sh
systemctl --user disable --now personal-ui-live.service
rm ~/.config/systemd/user/personal-ui-live.service
systemctl --user daemon-reload
```

The public demo on GitHub Pages is unaffected; it never calls the gateway and
still builds with the default `demo` mode.
