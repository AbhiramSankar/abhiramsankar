# Testing

**Status:** in progress: 9 test files and 45 tests pass; the Worker API is covered and M22 is mostly fixed
**Last updated:** 2026-12-03

## Goal
Vitest + React Testing Library + jsdom test suite with global mocks (GSAP, react-leaflet, `matchMedia`), covering the highest-value pieces from `docs/audit.md` first.

## Decisions made
- **Config:** separate `vitest.config.js`, because the `cloudflare()` plugin would start the Worker runtime. Globals are off: import from `vitest`.
- **Two projects:** `ui` (jsdom with `setup.js`) and `worker` (Node, no setup). A per-file `@vitest-environment node` comment still runs `setup.js`, which crashes on `window`.
- **No Workers pool:** `@cloudflare/vitest-pool-workers` 0.23.0 needs `vitest ^4.1.0` (we're on 5.1.2). Handlers are tested as plain functions with a stub `env` and `vi.stubGlobal('fetch')`; Node 24 has `Request` and `Response.json`.
- `setup.js` stays `.js`, so mocks use `createElement`. Dev deps: `vitest`, `jsdom`, `@testing-library/{react,dom,jest-dom}`. No `user-event`, so tests use `fireEvent`.
- **Mocking:** only at the boundary under test. Each test resets the store and `sessionStorage`. Helpers live in `src/test/utils.jsx` and `worker/test/utils.js`, not `src/common/`, because they're test-only.
- **Fake timers** are used only where timers matter (Layout's Loader, Home's letter swap), with sync `getBy*`. Contact uses real timers and `waitFor`.
- **Theme and toast:** the theme is tested through Layout. The toast is checked in the store test and through Layout's real ToastContainer.
- **Home:** no router; the external CTAs are checked by href, target and rel.
- **`{ success, msg }`:** `expectApiShape` checks every response for exactly these two keys and a non-empty `msg`.
- **EmailJS bodies:** read as text, then parsed as JSON only when possible, because EmailJS answers in JSON or text (user, from the docs).
- **Contact fix:** the EmailJS `.then` now chains on `fetch` only, because early validation and honeypot returns fell into it. The fix was confirmed by running the new tests against the old file: 14 failed.

## Files touched
- Sessions 1–3 (`cdd7e82`, `cfbc615`, `9363241`):
  - the Vitest setup, mocks and helpers
  - the H2 fix in `Contact/index.jsx`
  - tests for Logo, MaintenanceGate, the store, Layout, Contact, App and Home
- Session 4 (uncommitted):
  - `vitest.config.js`: split into the `ui` and `worker` projects
  - `worker/api/contact.js`:
    - honeypot `message` → `msg`
    - `e.msg` → `e.message`, with a fallback
    - new `readEmailError`, which reads JSON or text bodies
    - new `handleEmailResponse`, chained on `fetch`
  - `worker/test/utils.js`: new; `makeRequest`, `expectApiShape`
  - `worker/api/maintenance.test.js`: new; correct → 200, wrong → 401, missing password or bad JSON → 400, plus `no-store`
  - `worker/api/contact.test.js`: new; 17 tests:
    - required fields and a bad email → 400
    - honeypot → 200 with no `fetch`
    - success payload
    - EmailJS 500→502, 429→429, 400 with a text, JSON or empty body, and a network failure → 500
  - `docs/audit.md`: M22 marked mostly fixed, with the new bug; summary row updated
  - `docs/sessions/testing.md`: this log

## Verified
- `yarn test:run`: 9 files and 45 tests pass in about 3s.
- ESLint is clean on `vitest.config.js` and `worker/`. `yarn build` exits 0.
- Mutation checks:
  - The old `contact.js` fails 14 tests.
  - Putting back only the honeypot `message` key fails the honeypot test.

## Open issues
- **M22, still open:** a request body that isn't valid JSON gets 500 instead of 400 (`req.json()` rejects into the generic catch).
- **EmailJS 400s** show users EmailJS's raw text (e.g. "The template ID is invalid"), which isn't playful. Consider a fixed friendly message.
- **Lint:** full `yarn lint` fails with about 34 problems in older files (audit H6), which blocks a CI lint gate. Prettier isn't installed.
- **`.yarn/install-state.gz`** is tracked and changes on every install.
- **`Home/index.jsx`:** the 5100ms timer is never cleared, and there are unused imports (`Link`, `faEnvelope`, `faFile`, `faUser`).
- **`src/config/maintenance.jsx`** has uncommitted edits that aren't part of this work. Leave them out of testing commits.

## Next steps
1. Add `yarn test:run` to `.github/workflows/deploy.yml` before Build (audit H7).
2. Close M22: return 400 with a playful `msg` for a bad JSON body in `contact.js`, and add a test (`maintenance.js` already does this).
3. More coverage:
   - `unlockMaintenance` in the store (mock `verifyMaintPwd`)
   - ComingSoon login
   - Sidebar
   - Map (may need a `leaflet` mock)
   - the `worker/index.js` router: the 404 shape, and that each route reaches its handler
4. Separately: fix lint (audit H6), including the Home timer cleanup and unused imports, in its own session log.
