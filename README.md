# Personal UI

The daily attention surface of **Personal OS**.

Personal UI answers one question: **what needs me today?** It is not another app with fixed screens. The bots that make up Personal OS each publish the things that need the owner's attention; Personal UI merges, ranks and renders them into one page.

## The five sections

1. **要你拍板** — decisions waiting on the owner (Needs you items, pending proposals, blocked work).
2. **今天与本周** — deadlines, exams, calendar events, time-sensitive commitments.
3. **要你回** — messages and threads that need a reply.
4. **卡住了** — failed/stalled workers, PRs, CI, infrastructure or backup alerts.
5. **钱与身份（受保护）** — renewals, payments, account/identity actions. Read-only reminders and official links; **no generated execute button**.

## Design rules

- **Read direct**; **write requires confirmation** showing the exact consequence; **identity / payment / limited claims / orders / publishing never get a generated execute button**.
- Every card shows its **source** and **why it is here** (deadline, who is waiting, impact, reversibility, `last_verified`). No black-box urgency.
- The domain bot keeps its own judgment and permissions; Personal UI only aggregates, dedupes, ranks and renders. It never receives every private datum in one prompt.
- Long-text editing, reading/judgment tasks, always-on monitoring, irreversible batch writes and official-portal strong-auth actions do not belong in generated UI.

## `owner_attention` event

Each bot publishes a structured feed. Proposed schema:

```json
{
  "id": "coo:item:310",
  "domain": "coo",
  "title": "Personal UI: pick the first version scope",
  "why_now": "Blocks the first build; 2 days old",
  "deadline": "2026-12-10T23:59:59+08:00",
  "impact": "high",
  "risk": "none",
  "source": "orca item 310",
  "last_verified": "2026-12-08T17:10:00+08:00",
  "actions": [
    { "id": "open", "label": "Open item", "kind": "read" },
    { "id": "answer", "label": "Answer", "kind": "write", "confirm_payload": { "item": 310, "text": "..." } }
  ]
}
```

`actions[].kind`: `read` (direct), `write` (confirm + exact payload), `protected` (display only; open official page). The UI never executes a `write`/`protected` action itself; it sends a typed intent to the owning bot/tool layer.

## Web first, native later

- The app is a static PWA (React + Vite + TypeScript). It can run at a public URL without the A1 server.
- **Demo mode**: bundled synthetic fixtures, clearly marked "Demo data"; no personal data, no real actions. This is what can be sent to an audience.
- **Live mode**: the same app served from A1 behind Tailscale; data from the Personal OS bots; actions gated by the owning bot.
- A native shell (Capacitor first, then Compose/SwiftUI if needed) comes after the web surface proves useful.

## Live demo (v0)

**https://onezion12344.github.io/personal-ui/**

Static React + Vite PWA on GitHub Pages. Synthetic demo data only: no account, no A1/Tailscale, no real API calls, no real actions. The header carries a `Demo data` badge; `write` actions show the exact payload and then simulate success locally.

Screenshots: [`docs/screenshot-live-phone.png`](docs/screenshot-live-phone.png) (live Pages), [`docs/screenshot-phone-light.png`](docs/screenshot-phone-light.png), [`docs/screenshot-phone-dark.png`](docs/screenshot-phone-dark.png), [`docs/screenshot-approval-card.png`](docs/screenshot-approval-card.png), [`docs/screenshot-write-confirm.png`](docs/screenshot-write-confirm.png), [`docs/screenshot-approval-reject.png`](docs/screenshot-approval-reject.png), [`docs/screenshot-protected.png`](docs/screenshot-protected.png).

## Run locally

```sh
npm ci
npm run dev        # http://localhost:5173/personal-ui/
npm run typecheck  # tsc --noEmit
npm run build      # typecheck + static build to dist/
npm run preview    # http://localhost:4173/personal-ui/
npm run icons      # regenerate PWA icons (no image dependencies)
```

## Architecture

```
src/
  types.ts                  typed owner_attention model (item, action, feed)
  data/adapter.ts           loadAttention(); DemoAdapter; LiveAdapter stub
  data/demo.json            16 synthetic fixtures, all five sections
  registry.tsx              section metadata + action-kind component registry
  lib/format.ts             zh-CN date/deadline formatting (Asia/Shanghai)
  components/
    Header.tsx              date, count, refresh, Demo data badge, theme toggle
    SectionBlock.tsx        one of the five sections
    AttentionCard.tsx       title, why_now, source, deadline, last_verified, actions
    actions.tsx             read / write / protected renderers (registry target)
    Modal.tsx               accessible dialog shell
    DetailModal.tsx         demo detail view for `read` actions without a link
    ConfirmWriteModal.tsx   shows the exact payload, then simulates success
vite.config.ts              base `/personal-ui/`, PWA manifest + service worker
.github/workflows/deploy.yml  typecheck + build + deploy to Pages on `main`
```

**Action rules.** `read` opens a link or an in-app demo detail. `write` opens a confirmation modal that prints the exact `confirm_payload` before simulating the intent; nothing leaves the page. `protected` (money / identity) renders only **打开官方页面** and **设提醒** — there is no execute button.

**Adapter seam.** `loadAttention()` returns an `AttentionFeed`. `DemoAdapter` loads `src/data/demo.json` and re-anchors it to today (whole-day shift for deadlines, exact age for `last_verified`). `LiveAdapter` is an interface-only stub: it throws with a note that live mode requires the A1-hosted Personal OS gateway behind Tailscale.

**PWA.** `vite-plugin-pwa` generates the manifest and Workbox service worker; the demo is installable and opens offline after the first load (precached app shell + fixtures).

## Deploy

Pushing to `main` runs [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml): `npm ci` → `npm run typecheck` → `npm run build` → configure Pages → upload the `dist` artifact → deploy. Pages is configured with `build_type=workflow`. Vite `base` is `/personal-ui/`.

## Status

- v0 scope and product decisions: item 310.
- OpenUI/Matrix/PWA feasibility spike: item 306. v0 uses plain React components; the spike's embeddable renderer (`thesysdev/openui`) is noted as a v1 option, not a v0 dependency.
- This repository is the home of the web app. No secrets, tokens or personal data belong here.

