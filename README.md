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

## Status

- v0 scope and product decisions: item 310.
- OpenUI/Matrix/PWA feasibility spike: item 306.
- This repository is the home of the web app. No secrets, tokens or personal data belong here.
