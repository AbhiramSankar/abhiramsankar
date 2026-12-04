# CLAUDE.md

Portfolio SPA: React 19 + Vite, SCSS, GSAP, Zustand, react-router v7. Served by a **Cloudflare Worker** (`worker/`) that also handles `/api/*`. README's Vercel references are outdated (`vercel.json` only redirects to the workers.dev URL).

## Commands
- **Yarn 4 only** (Corepack). Never npm; CI uses `yarn install --immutable`.
- `yarn dev` (runs the Worker too; secrets come from `.dev.vars`), `yarn build` (outputs to `dist/`), `yarn preview`, `yarn lint`
- Tests: `yarn test` (watch), `yarn test:run` (single run, CI). Vitest + React Testing Library + jsdom, configured in `vitest.config.js` (no Cloudflare plugin). Test files go next to the component as `index.test.jsx`. Global mocks (GSAP, react-leaflet, `matchMedia`) live in `src/test/setup.js`.
- E2E: `yarn test:e2e` (Playwright, Chromium; builds and serves `vite preview` on 4173). Specs and helpers are in `e2e/`. `yarn test:e2e:update` rewrites the screenshot baselines in `e2e/__screenshots__/<platform>/`, which are OS-specific.
- Deploy: `.github/workflows/deploy.yml` is manual only (`workflow_dispatch`). It runs build, then `wrangler deploy`.
- Prettier: no semicolons, single quotes, 2-space indent, `trailingComma: es5`

## Architecture (gotchas only; read the code for the rest)
- **Routes:** `App.jsx`, with `Layout` as the parent route. Each page is wrapped in `<MaintenanceGate page="...">`. Flags live in `src/config/maintenance.jsx` (`true` shows ComingSoon).
- **Worker API:** `worker/index.js` routes on `"METHOD /path"`. To add an endpoint, put a handler in `worker/api/` and add a `case`. Always return `Response.json({ success, msg }, { status })`. The client shows `msg` to users, so keep the playful tone.
- **State:** `src/store/ui.jsx` (`useUIStore`). `sectionCount` per route decides Layout's red or white theme.
- **Toasts:** use `setNotifyContent({ msg, type })` from the store. Never import `toast` directly.
- **API calls:** always use `src/services/apiStore.jsx` (axios, `baseURL: '/api'`).
- **Components:** `src/components/<Name>/index.jsx` plus `index.scss`. Shared UI goes in `src/components/UI/`. Every SCSS file starts with `@use '<relative>/variables'`.
- **Page transitions:** Layout shows `Loader` for about 3s on each route change. Account for this in UI tests.

## Rules
- **Never read or edit:** `_old/` (legacy CRA reference), `dist/`, `.wrangler/`, `node_modules/`, `yarn.lock`, `.dev.vars`
- **Session logs:** `docs/sessions/<feature>.md`. Read only the log for the current task. Update it at the end of each session (status, decisions, files touched, next steps).
- **Plan first:** for any change touching more than 2 files, propose a plan and wait for approval.
- **Comments:** every function gets a one-line comment above it explaining what it does.
- **Shared code:**
  - Repeated components go in `src/components/UI/`.
  - Repeated hooks and helpers go in `src/common/`.
  - Repeated styles become SCSS mixins or variables in `src/_variables.scss`, or partials next to it.
  - Don't duplicate code; reuse what exists.
- **No new dependencies** without asking. Prefer removing unused ones.
- **SCSS:** mobile-first. Use shared breakpoint mixins and no hard-coded media query values. Use `rem` and `clamp()` rather than fixed `px` for sizing.
- **After changes:** run `yarn lint` and `yarn build`, and fix any failures before reporting done.
- Keep changes small and scoped to the task. Don't reformat unrelated files.