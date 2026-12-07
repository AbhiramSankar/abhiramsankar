# CLAUDE.md

Portfolio SPA: React 19 + Vite, SCSS, GSAP, Zustand, react-router v7. Served by a **Cloudflare Worker** (`worker/`) that also handles `/api/*`. README's Vercel references are outdated (`vercel.json` only redirects to the workers.dev URL).

## Commands
- **Yarn 4 only** (Corepack). Never npm; CI uses `yarn install --immutable`.
- `yarn dev` (runs the Worker too; secrets come from `.dev.vars`), `yarn build` (outputs to `dist/`), `yarn preview`, `yarn lint`
- Unit tests (watch): `yarn test`
- Unit tests (single run, CI): `yarn test:run`
- E2E: `yarn test:e2e` (Playwright on the production build, port 4173, everything). `yarn test:e2e:ci` skips `@wip`. `yarn test:e2e:update` rewrites the OS-specific screenshot baselines.
- E2E tags follow `src/config/maintenance.jsx`: a flagged page gets a gate test, and its content tests are tagged `@wip` (via `wipTag`) and run unlocked through `e2e/fixtures.js`. Publishing a page needs no test edits.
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
- **Tests:** unit tests sit next to the component as `index.test.jsx` (Vitest + RTL + jsdom, `vitest.config.js`). `src/test/setup.js` globally `vi.mock`s `gsap` (no-op stubs), `react-leaflet` (plain divs) and `window.matchMedia`. E2E specs and helpers live in `e2e/`.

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
- **After changes:** run `yarn lint`, `yarn test:run` and `yarn build`, and fix failures before reporting done. Run `yarn test:e2e` after UI or routing changes (it's slower, so not every time).
- Keep changes small and scoped to the task. Don't reformat unrelated files.
- **Refactors:** a refactor must not change behavior or appearance.
  - Never edit tests to make them pass, except to update import paths. If a test fails, the refactor is wrong.
  - Never run `--update-snapshots` / `test:e2e:update`. If a screenshot differs, stop and show me the diff image.
  - Delete dead or invalid code; don't "fix" it. Fixing it changes behavior and belongs in its own commit.
  - `yarn lint` must report no new problems compared to the baseline recorded in `docs/sessions/refactor.md`.