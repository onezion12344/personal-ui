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

Static React + Vite PWA on GitHub Pages. The attention surface is rendered by the **OpenUI renderer** (`@openuidev/react-lang@1.3.0` + `@openuidev/react-ui@0.20.3`, MIT, from `thesysdev/openui`) from an **OpenUI Lang spec**, not by hand-written card JSX.

Synthetic demo data only: no account, no A1/Tailscale, no real API calls, no real actions. The header carries a `Demo data` badge and a **查看 spec** control that opens the exact spec string being rendered. `write` actions show the exact payload and then simulate success locally.

Screenshots: [`docs/screenshot-openui-phone-light.png`](docs/screenshot-openui-phone-light.png) (live), [`docs/screenshot-openui-phone-dark.png`](docs/screenshot-openui-phone-dark.png), [`docs/screenshot-openui-spec.png`](docs/screenshot-openui-spec.png), [`docs/screenshot-openui-write-confirm.png`](docs/screenshot-openui-write-confirm.png), [`docs/screenshot-openui-chart-card.png`](docs/screenshot-openui-chart-card.png), [`docs/screenshot-openui-table-card.png`](docs/screenshot-openui-table-card.png). Before the rework: [`docs/screenshot-phone-light.png`](docs/screenshot-phone-light.png).

## Run locally

```sh
npm ci
npm run dev        # http://localhost:5173/personal-ui/
npm run typecheck  # tsc --noEmit
npm run build      # typecheck + static build to dist/
npm run preview    # http://localhost:4173/personal-ui/
npm run test:e2e   # Playwright: OpenUI rendering, spec-only change, actions, offline
npm run icons      # regenerate PWA icons (no image dependencies)
```

## Architecture

```
src/
  types.ts                  typed owner_attention model (item, action, feed)
  data/adapter.ts           loadAttention(); DemoAdapter; LiveAdapter stub
  data/demo.json            16 synthetic fixtures, all five sections
  spec/buildSpec.ts         deterministic OpenUI Lang builder: feed -> spec string
  openui/library.tsx        versioned registry layered on openuiLibrary:
                            Section, AttentionCard, ImpactBadge, RiskBadge,
                            Diff, DecisionBlock, ActionButton
  lib/actions.ts            action key + index for onAction dispatch
  lib/format.ts             zh-CN date/deadline formatting (Asia/Shanghai)
  components/
    Header.tsx              chrome: date, count, refresh, badges, spec link
    Modal.tsx               accessible dialog shell
    SpecModal.tsx           read-only view of the exact spec being rendered
    DetailModal.tsx         chrome: detail view for `read` actions
    ConfirmWriteModal.tsx   chrome: exact payload, then simulated success
    decisionViews.tsx       shared decision/diff views used by OpenUI components
    icons.tsx               app icons
  App.tsx                   shell only: load feed, build spec, <Renderer>,
                            ThemeProvider, onAction, modals
tests/openui.spec.ts        proves OpenUI rendering + spec-only DOM change
playwright.config.ts
vite.config.ts              base `/personal-ui/`, PWA manifest + service worker
.github/workflows/deploy.yml  typecheck + build + Playwright + Pages deploy
```

## How the OpenUI rendering works

- `buildSpec(feed, now)` emits OpenUI Lang: `root = Stack([...])` → five `Section(...)` statements → 16 `AttentionCard(...)` statements, plus `ImpactBadge`, `RiskBadge`, `DecisionBlock`, `Diff`, and `ActionButton` sub-statements. The monthly-report card body uses the built-in `Table`/`Col`; the CI card body uses the built-in `BarChart`/`Series`.
- `personalUiLibrary = openuiLibrary.extend({ components: { add: [...] } })` registers the Personal UI primitives on top of the prebuilt OpenUI library. `<Renderer response={spec} library={personalUiLibrary} onAction={...} />` renders the whole surface.
- The React shell has **no card or section JSX**: it loads the feed, builds the spec, provides theme/layout, handles `onAction`, and renders the surrounding chrome (header, spec modal, confirmation/detail modals, footer).
- **Changing the spec changes the page.** The **查看 spec** control shows the exact string. For automated proof, `window.__PERSONAL_UI__.renderSpec(nextSpec)` re-renders with a modified spec; Playwright replaces one card title in the spec and asserts the DOM changes (see `tests/openui.spec.ts`).
- `ActionButton` fires a typed `custom` action (`{ actionId, kind }`). The shell resolves `actionId` to the item/action and opens the exact-payload confirmation modal for `write`. `read-link` and `protected-open` are plain anchors; `protected-remind` only stores a local reminder.

**Action rules.** `read` opens a link or an in-app demo detail. `write` opens a confirmation modal that prints the exact `confirm_payload` before simulating the intent; nothing leaves the page. `protected` (money / identity) renders only **打开官方页面** and **设提醒** — there is no execute button.

**Adapter seam.** `loadAttention()` returns an `AttentionFeed`. `DemoAdapter` loads `src/data/demo.json` and re-anchors it to today (whole-day shift for deadlines, exact age for `last_verified`). `LiveAdapter` is an interface-only stub: it throws with a note that live mode requires the A1-hosted Personal OS gateway behind Tailscale.

**PWA.** `vite-plugin-pwa` generates the manifest and Workbox service worker; the demo is installable and opens offline after the first load (precached app shell + entry chunk, including the Table/Chart cards).

## Deploy

Pushing to `main` runs [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml): `npm ci` → `npm run typecheck` → `npm run build` → `npx playwright install --with-deps chromium` → `npm run test:e2e` → configure Pages → upload the `dist` artifact → deploy. Pages is configured with `build_type=workflow`. Vite `base` is `/personal-ui/`.

## Status

- v0 scope and product decisions: item 310.
- OpenUI/Matrix/PWA feasibility spike: item 306. The demo now uses the spike's embeddable renderer (`thesysdev/openui`) directly; the custom component registry is layered on `openuiLibrary`.
- This repository is the home of the web app. No secrets, tokens or personal data belong here.

