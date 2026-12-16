# Personal UI — shadcn/ui experiment page (item 591)

## Status

Preview-only, **not deployed**. Per owner instruction, the shadcn redesign is isolated as a separate
experiment entry and route; the existing main demo (`index.html`, `src/App.tsx`, the OpenUI flows and
styles) is byte-for-byte untouched. Nothing has been pushed to `main` or any remote, and the GitHub
Pages workflow has not been triggered. After owner approval, deploying only the experiment path keeps
the current demo at `/personal-ui/` as-is.

- Local branch: `onezion12344/gardeneel` (worktree `/home/ubuntu/orca/workspaces/personal-ui/gardeneel`)
- Experiment route in the Vite build: `/personal-ui/experiment/` (from `experiment/index.html`)
- Main demo route: `/personal-ui/` (unchanged)

## What changed

- Added a separate multi-page Vite entry (`experiment/index.html` + `src/experiment/`) and wired
  `build.rollupOptions.input` for both `index.html` and `experiment/index.html`; added the `@` alias.
- Added Tailwind 3 + PostCSS + `tailwindcss-animate` + `components.json` (shadcn `new-york`, zinc
  base colour, CSS variables) scoped to the experiment bundle (`src/experiment/index.css`), with a
  `.dark` class theme driven by the existing `personal-ui-theme` localStorage key.
- Built a shadcn/ui app shell and five screens populated with synthetic demo data only:
  - **Shell**: collapsible-on-mobile sidebar (今天 / 收件箱 / 日历 / 代理 / 设置), sticky top bar with
    search button + `⌘K`/`Ctrl+K` command palette, notification button, theme dropdown, account menu.
  - **今天 (Today)**: stat cards, Recharts attention-trend chart explicitly labelled mock data,
    “今日节奏” list, tabs (需要你 / 进行中 / 已完成) with counts, attention cards with status/impact/
    domain/tag badges, avatars, progress bars, tooltips, per-card dropdown menus, detail sheet with
    checklist + complete/reopen, loading skeletons and an empty state with demo-data reset.
  - **收件箱 (Inbox)**: messages table on desktop, touch-friendly list on phone, search + unread
    filter, unread state, row dropdown actions (read/unread, archive), detail sheet with mock reply
    composer and toast feedback, empty search state, mark-all-read.
  - **日历 (Calendar)**: localized `react-day-picker` month grid with seeded events, selected-day
    agenda, event detail dialog, new-event dialog with validation and toast.
  - **代理 (Agents)**: agent cards with status badges, progress, tooltips and pause/resume dropdown.
  - **设置 (Settings)**: theme picker (浅色/深色/跟随系统), notification switches, profile/region form
    with inputs and selects, save toast, reset-demo-data action.
- Added Playwright coverage in `tests/experiment.spec.ts` (6 tests) and a screenshot capture script
  `scripts/capture-experiment-preview.mjs`. Existing `tests/openui.spec.ts` (8 tests) still passes.
- README gained a short section pointing at the experiment route; everything else in the main demo
  is unchanged.

## shadcn/ui components used

`button`, `badge`, `card`, `input`, `textarea`, `label`, `tabs`, `dialog`, `sheet`, `dropdown-menu`,
`tooltip`, `avatar`, `progress`, `separator`, `skeleton`, `table`, `select`, `switch`, `scroll-area`,
`command` (cmdk), `calendar` (react-day-picker), `sonner` (Toaster), plus `cn()` in
`src/experiment/lib/utils.ts` and CSS-variable tokens in `src/experiment/index.css`.

Supporting libraries: Radix UI primitives, Tailwind CSS 3.4, `class-variance-authority`,
`tailwind-merge`, `clsx`, `lucide-react`, `cmdk`, `sonner`, `recharts`, `react-day-picker`, `date-fns`.

## Mock-data / privacy notes

All items, mail, calendar events, agents and chart numbers are fixed synthetic content defined in
`src/experiment/lib/mock-data.ts` (demo day 2026-12-16). No backend, no network calls, no analytics,
and every screen carries a “演示数据 / Mock” cue. The chart subtitle explicitly states it does not
represent real statistics. Only synthetic `example.com` addresses and a demo display name are used.

## Build and test output

Ran locally on the Linux box (`npm run typecheck`, `npm run build`, `npx playwright test`):

- `npm run typecheck`: passed (0 errors)
- `npm run build`: passed; outputs `dist/index.html` (main demo) and `dist/experiment/index.html`
  (experiment), PWA service worker regenerated.
- `npx playwright test`: **14 passed** (6 new experiment tests + 8 existing OpenUI tests),
  including the existing offline reload test for the main demo and phone/desktop overflow checks
  at 390×844 and 1280×860 in light and dark.

## Live URL

`https://onezion12344.github.io/personal-ui/` — **not changed yet** (current live site is still the
Appless OpenUI demo). The experiment is only in the local build; nothing was pushed or deployed.

## Screenshots

Captured from the local production build (`vite preview`) with Playwright. Before screenshots of the
current live site are included for comparison.

Copied to:
`/home/ubuntu/.orca/bots/engineering/reports/personal-ui-shadcn-preview/`

In-repo copies: `docs/shadcn-before-{desktop,mobile}.png` and `docs/experiment-*.png`:

- Before (live main demo): `docs/shadcn-before-desktop.png`, `docs/shadcn-before-mobile.png`
- Desktop light: `experiment-desktop-light-{today,inbox,calendar,agents,settings,command-palette,item-sheet}.png`
- Desktop dark: `experiment-desktop-dark-{today,inbox,calendar,agents,settings,command-palette,item-sheet}.png`
- Phone light (390×844): `experiment-phone-light-{today,inbox,calendar,agents,settings,navigation}.png`
- Phone dark (390×844): `experiment-phone-dark-{today,inbox,calendar,agents,settings,navigation}.png`

## How to preview locally

```sh
npm ci
npm run build
npm run preview -- --host 127.0.0.1 --port 4173
# open http://127.0.0.1:4173/personal-ui/experiment/
# main demo remains at http://127.0.0.1:4173/personal-ui/
node scripts/capture-experiment-preview.mjs http://127.0.0.1:4173/personal-ui docs
```

## What is left

- Owner review of the screenshots/preview.
- Only after approval: deploy the experiment entry (push to `main` or a PR) and verify
  `https://onezion12344.github.io/personal-ui/experiment/` while confirming
  `https://onezion12344.github.io/personal-ui/` is unchanged.
