# Personal UI

Personal UI is the **Appless** demo of Personal OS: a task input / flow picker, an **OpenUI renderer host**, an action handler and a theme. There are **no fixed screens and no domain components**; the page tree is an OpenUI Lang spec generated per flow, and the flow decides the structure.

The five-section attention dashboard is **one possible flow output**, not a fixed page. The demo ships three pre-generated flows so GitHub Pages can show genuinely different structures without an LLM or backend.

## Live demo

**https://onezion12344.github.io/personal-ui/**

Static PWA on GitHub Pages. Synthetic data only: no account, no A1/Tailscale, no real API calls, no real actions. The header says `Demo data` and the flow note says the specs are **静态预生成** (live will generate them on demand).

Screenshots: [`docs/screenshot-flow-triage.png`](docs/screenshot-flow-triage.png), [`docs/screenshot-flow-triage-board.png`](docs/screenshot-flow-triage-board.png), [`docs/screenshot-flow-approval.png`](docs/screenshot-flow-approval.png), [`docs/screenshot-flow-reply.png`](docs/screenshot-flow-reply.png), [`docs/screenshot-flow-approval-confirm.png`](docs/screenshot-flow-approval-confirm.png), [`docs/screenshot-flow-reply-confirm.png`](docs/screenshot-flow-reply-confirm.png), [`docs/screenshot-flow-spec.png`](docs/screenshot-flow-spec.png), [`docs/screenshot-flow-dark.png`](docs/screenshot-flow-dark.png), [`docs/screenshot-flow-desktop.png`](docs/screenshot-flow-desktop.png).

## Live (Tailnet, read-only)

The same source also builds a live variant (`VITE_ATTENTION_MODE=live`) that
renders real **Engineering** Orca items and worker/CI status from an A1-hosted,
Tailnet-only gateway:

- **http://100.71.21.59:8092/personal-ui/** (Tailscale only; asks for the
  gateway token once per browser)
- `GET /api/attention` → the app's `owner_attention` contract; bearer token,
  read-only, no write path, CORS limited to the live origin
- Gateway, mapping, audited Orca commands and rollback: [`gateway/README.md`](gateway/README.md)
- Built by `.github/workflows/live.yml` (artifact, no deploy); the public Pages
  workflow still builds the demo-only bundle and never calls the gateway.
- v1 limitation: Engineering-only; no calendar/mail yet; not all Orca items
  have deadlines, so the `today` column says so instead of inventing one.

## The three flows

| Flow | Page structure (chosen by the spec) |
| --- | --- |
| **今天要处理什么** | A triage **board**: load chart, five generic `Grid` columns, card lists, tags and per-item buttons. |
| **审批这个部署** | A **single approval screen**: one card, a verbatim `CodeBlock` diff, an impact `Table`, and Approve / Reject buttons. No board, no form. |
| **回复 Anna 的邮件** | A **thread + draft/form**: two message cards, then a `Form` with `Input` / `TextArea` fields and Send / Save buttons. |

All three are real OpenUI Lang strings rendered by `@openuidev/react-lang@1.3.0` + `@openuidev/react-ui@0.20.3` (MIT, `thesysdev/openui`). The **查看当前 spec** control opens the exact string being rendered.

## What "Appless" means here

- Zero fixed screens and zero domain components. The registry contains only generic primitives.
- A flow produces an OpenUI Lang spec; switching flow changes the page tree without touching React.
- Honest constraint: a renderer cannot have literally zero primitives. "Appless" here means **zero fixed screens/domain components + a minimal generic primitive contract**. Generating and executing arbitrary React/HTML at runtime is a security and consistency risk this demo does not take; that would be a separate owner decision.

## Generic primitive contract

`generic-ui@1` — the prebuilt OpenUI library plus one generic layout primitive (`Grid`):

`Stack`, `Grid`, `Card`, `CardHeader`, `TextContent`, `MarkDownRenderer`, `Tag`, `TagBlock`, `Separator`, `Callout`, `CodeBlock`, `Table`, `Col`, `BarChart`, `Series`, `Image`, `Form`, `FormControl`, `Input`, `TextArea`, `Button`, `Buttons`.

No `AttentionCard`, `Section`, `DecisionBlock`, `ApprovalCard`, `ImpactBadge`, `RiskBadge`, `Diff`, or `ActionButton` in the registry. A Playwright test asserts this.

## Run locally

```sh
npm ci
npm run dev        # http://localhost:5173/personal-ui/
npm run typecheck  # tsc --noEmit
npm run build      # typecheck + static build to dist/
npm run preview    # http://localhost:4173/personal-ui/
npm run test:e2e   # Playwright: 3 flow structures, spec proof, actions, offline
npm run icons      # regenerate PWA icons (no image dependencies)
```

## Architecture

```
src/
  types.ts                     owner_attention data model (used by the triage flow)
  data/adapter.ts              loadAttention(); DemoAdapter; LiveAdapter stub
  data/demo.json               16 synthetic items for the triage flow
  flows/
    types.ts                   FlowDefinition + generic action-context types
    specUtils.ts               OpenUI Lang string/context emitters
    triageSpec.ts              flow 1 builder: demo.json -> board spec
    approvalSpec.ts            flow 2: pre-generated single-approval spec
    replySpec.ts               flow 3: pre-generated thread + form spec
    index.ts                   FLOWS registry + keyword flow matching
  openui/genericLibrary.tsx    Grid + generic primitive contract (generic-ui@1)
  components/
    FlowPicker.tsx             shell chrome: task input, flow chips, theme, spec link
    Modal.tsx / SpecModal.tsx  dialog shell + exact-spec viewer
    ConfirmWriteModal.tsx      generic exact-payload confirmation
    InfoModal.tsx              generic read/detail modal
    icons.tsx
  App.tsx                      shell only: load feed, pick flow, <Renderer>,
                               onAction sink, theme, modals
tests/openui.spec.ts           three structures, no domain components, spec-only change
playwright.config.ts
vite.config.ts                 base `/personal-ui/`, PWA manifest + service worker
.github/workflows/deploy.yml   typecheck + build + Playwright + Pages deploy
```

## How it works

- **Shell only:** the task input / flow chips select a flow; `<Renderer response={spec} library={genericUiLibrary} onAction={...} initialState={...} />` renders it. No item→card JSX mapping.
- **Flow 1** is generated deterministically from `demo.json` by `buildTriageSpec()`. **Flows 2 and 3** are pre-generated spec builders with synthetic content. All are labelled as static demo specs.
- **Action context:** buttons use `@ToAssistant(message, { kind, ... })`. The shell's generic `onAction` reads:
  - `kind: "write"` → exact-payload confirmation modal (`payloadJson`, plus the submitted form state when present);
  - `kind: "detail"` → generic info modal;
  - `kind: "remind"` → local toast, no action;
  - `@OpenUrl(...)` → opens the official/linked page.
  Protected pages have only official links and reminders — no write or execute button.
- **Proof the spec drives the page:** the **查看当前 spec** control shows the exact string. `window.__PERSONAL_UI__.renderSpec(next)` re-renders a modified spec; Playwright replaces one phrase in the spec and asserts the DOM changes.
- **PWA:** manifest, icons, Workbox service worker; the demo is installable and opens offline after the first load (the triage flow's Grid, card list and chart are cached).

## `owner_attention` data (triage flow input)

The triage flow reads the same typed event structure as before:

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

This is a data contract for one flow, not a fixed screen. A live agent can read other sources and emit different flows.

## Verification

- Playwright: `npm run test:e2e` (8 tests) — three different DOM fingerprints (Grid vs CodeBlock/Table vs Form/Input/TextArea), registry has no domain components, task input routes to a flow, exact spec modal, spec-only DOM change, exact write payloads (including form state), protected-only links/reminders, offline reload.
- CI runs typecheck + build + Playwright + deploy on every push to `main`.
- 390×844 horizontal overflow is 0 for every flow; light/dark both render.

## Deploy

Pushing to `main` runs [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml): `npm ci` → typecheck → build → `npx playwright install --with-deps chromium` → `npm run test:e2e` → configure Pages → upload `dist` → deploy. Pages uses `build_type=workflow`; Vite `base` is `/personal-ui/`.

## Status

- Product definition: Appless — no fixed screens/domain components; flow decides structure.
- OpenUI/Matrix/PWA spike: item 306; this demo uses `thesysdev/openui` directly.
- `LiveAdapter` now reads the A1 gateway (`gateway/`), but only in the live build; the public demo still uses synthetic data.
- Still demo-only on GitHub Pages; write routing back to owning bots is the next item.
