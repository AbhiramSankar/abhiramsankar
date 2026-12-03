# Testing

**Status:** in progress: 9 test files and 53 tests pass; the Worker API is covered, M22 is fixed, and session 5 is uncommitted
**Last updated:** 2026-12-03

## Goal
Vitest + React Testing Library + jsdom test suite with global mocks (GSAP, react-leaflet, `matchMedia`), covering the highest-value pieces from `docs/audit.md` first.

## Decisions made
- **Config:** separate `vitest.config.js`, because the `cloudflare()` plugin would start the Worker runtime. Globals are off: import from `vitest`.
- **Two projects:** `ui` (jsdom with `setup.js`) and `worker` (Node, no setup), because a per-file `@vitest-environment node` comment still runs `setup.js`, which crashes on `window`.
- **No Workers pool:** `@cloudflare/vitest-pool-workers` needs `vitest ^4.1.0` (we're on 5.1.2). Handlers are plain functions tested with a stub `env` and `vi.stubGlobal('fetch')`.
- **Deps:** `vitest`, `jsdom`, `@testing-library/{react,dom,jest-dom}`. There's no `user-event`, so tests use `fireEvent`, and `setup.js` mocks use `createElement`.
- **Mocking:** only at the boundary under test. Each test resets the store and `sessionStorage`. Helpers live in `src/test/utils.jsx` and `worker/test/utils.js` because they're test-only.
- **Timers:** fake timers only where timers matter (Layout's Loader, Home's letter swap). Contact uses real timers and `waitFor`.
- **Coverage routes:** the theme and toast are tested through Layout. Home has no router, so its CTAs are checked by href, target and rel.
- **`expectApiShape`** checks every Worker response for exactly `{ success, msg }` and a non-empty `msg`, so the client contract is enforced.
- **Contact handler:**
  - EmailJS bodies are read as text and parsed as JSON only when possible, because EmailJS answers in either.
  - The EmailJS `.then` chains on `fetch` only, because validation and honeypot returns used to fall into it.
  - Bad JSON or a non-object body → 400 (user). It gets its own `onRejected`, so other errors can't land there.
  - EmailJS 400 detail is logged only, and users see the generic msg (user). The text isn't user-friendly, and it exposes configuration details.
  - Missing `SERVICE_ID`, `TEMPLATE_ID` or `PUBLIC_KEY` → 500 with no `fetch` (user), so a misconfigured deploy fails fast. Only the names are logged. `PRIVATE_KEY` stays optional.
  - `errorResponse` stays local to `contact.js`, keeping the change small. The older returns wait for audit M21's shared `respond.js`.

## Files touched
- **Sessions 1–4** (`cdd7e82`, `cfbc615`, `9363241`, `55a7b3f`):
  - the Vitest setup, mocks, helpers and the `ui`/`worker` split
  - the H2 fix in `Contact/index.jsx`
  - the first M22 fixes in `worker/api/contact.js`
  - tests for Logo, MaintenanceGate, the store, Layout, Contact, App, Home, `maintenance.js` and `contact.js`
- **Session 5** (uncommitted):
  - `worker/api/contact.js`: `REQUIRED_ENV`, `GENERIC_ERROR`, `errorResponse` and `badJsonResponse`; the env guard; bad-body 400s; the catch no longer shows EmailJS 400 text
  - `worker/api/contact.test.js`: 25 tests, up from 17
    - bad, empty or `null` body → 400
    - each missing env var → 500, with no `fetch`
    - a missing private key omits `accessToken`
    - the phone number is trimmed
    - EmailJS 400s are logged and show the generic msg
    - new `sentPayload` helper
  - `docs/audit.md`: M22 marked fixed, summary row updated, M23 line numbers refreshed
  - `docs/sessions/testing.md`: condensed and updated

## Verified
- `yarn test:run`: 9 files and 53 tests pass in about 3.6s. ESLint is clean on `worker/`. `yarn build` exits 0.
- Mutation checks: the `55a7b3f` `contact.js` fails exactly the 8 behaviour-change tests. The pre-session-4 file failed 14.

## Open issues
- **M23:** `contact.js:117-119` logs the sender's name, email and subject, and `wrangler.jsonc` samples logs at 1.
- **Lint:** full `yarn lint` fails with about 34 problems in older files (H6), which blocks a CI lint gate. Prettier isn't installed.
- **`Home/index.jsx`:** the 5100ms timer is never cleared, and there are unused imports (`Link`, `faEnvelope`, `faFile`, `faUser`).
- **`.yarn/install-state.gz`** is tracked and changes on every install.
- **`src/config/maintenance.jsx`** has unrelated uncommitted edits. Keep them out of testing commits.

## Next steps
1. Commit session 5. Stage only `worker/api/contact*.js` and `docs/`.
2. Add `yarn test:run` to `.github/workflows/deploy.yml` before the Build step (H7). It's one file, and the tests run in about 4s.
3. More coverage:
   - `unlockMaintenance` in `src/store/ui.jsx` (mock `verifyMaintPwd`)
   - ComingSoon login
   - Sidebar
   - Map (may need a `leaflet` mock)
   - the `worker/index.js` router: the 404 shape, and that each route reaches its handler
4. Separately, in its own session log: lint (H6) with the Home cleanup, and M23 log redaction.
