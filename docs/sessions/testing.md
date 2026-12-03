# Testing

**Status:** in progress: 7 test files and 24 tests pass; Home page covered
**Last updated:** 2026-12-03

## Goal
Vitest + React Testing Library + jsdom test suite with global mocks (GSAP, react-leaflet, `matchMedia`), covering the highest-value pieces from `docs/audit.md` first.

## Decisions made
- Separate `vitest.config.js`: the `cloudflare()` plugin in `vite.config.js` would start the Worker runtime inside tests.
- Vitest globals off (import from `vitest`), so ESLint needs no new globals; `cleanup` is registered in `setup.js`.
- `setup.js` stays `.js`, so mocks use `createElement`, because JSX only compiles in `.jsx` files.
- Dev deps: `vitest`, `jsdom`, `@testing-library/{react,dom,jest-dom}`. No `user-event` or coverage yet, so tests use `fireEvent`.
- The Vite `8.0.0-beta.14` peer warning is accepted: tests and build work anyway.
- Audit H2 (the missing `handleContact` import) is fixed; without it the Contact submit path couldn't be tested.
- The theme is tested through Layout, because the odd/even → red/white rule lives there, not in the store.
- The toast is checked twice: the store test checks the state, and the Layout test checks the real ToastContainer. No direct `toast` import is needed.
- Fake timers are used only where timers matter (Layout's Loader, Home's letter swap). Use sync `getBy*` there, because `findBy*`/`waitFor` don't advance fake timers.
- Contact uses real timers and `waitFor`, because it doesn't render Layout, so there's no Loader delay.
- Test helpers live in `src/test/utils.jsx`, not `src/common/`, because they're test-only.
- Every test resets the store and `sessionStorage`, so the persisted unlock flag can't leak between tests.
- Mock only at the boundary under test. App renders the real tree.
- Home is rendered without a router: it uses no `Link`, so a router would add nothing.
- Home's CTAs are external `<a>`s. "Navigation" is tested as href, target and rel, plus updates from the store, because clicking would only trigger jsdom's navigation stub.

## Files touched
- Session 1 (`cdd7e82`):
  - `vitest.config.js`, `src/test/setup.js`, `UI/Logo/index.test.jsx`
  - `package.json`, `yarn.lock`, the test commands in `CLAUDE.md`
- Session 2 (`cfbc615`):
  - `Contact/index.jsx`: the H2 fix
  - `src/test/utils.jsx`: new helpers
  - tests for MaintenanceGate, `store/ui`, Layout, Contact and App
  - `docs/audit.md`: H2 marked fixed
- Session 3 (uncommitted):
  - `src/components/Home/index.test.jsx`: new; 6 tests:
    - intro render
    - store links on both CTAs
    - new tab plus `noopener`
    - links update with the store
    - letter class swap at 5100ms
    - delay classes `_7` to `_51`
  - `docs/sessions/testing.md`: this log

## Verified
- `yarn test:run`: 7 files and 24 tests pass in about 6s.
- ESLint is clean on all test files. `yarn build` exits 0 (only the existing chunk-size warning).
- Earlier sanity checks still hold: breaking the GSAP mock fails Logo, and removing the H2 import fails the Contact API tests.

## Open issues
- Full `yarn lint` fails with about 34 problems in older files (audit H6), which blocks a CI lint gate.
- Prettier isn't installed, so formatting isn't enforced.
- `.yarn/install-state.gz` is tracked and changes on every install; decide whether to untrack it.
- `Home/index.jsx`:
  - The 5100ms `setTimeout` is never cleared, so it can fire after unmount.
  - Unused imports: `Link`, `faEnvelope`, `faFile`, `faUser`.
  - The internal CTAs (About, Contact) are commented out; if they return, add a test that clicks them and checks the route.
- `Contact/index.jsx:51` has an `exhaustive-deps` warning (audit H6).
- `src/config/maintenance.jsx` has uncommitted changes that predate this session and aren't part of the testing work.

## Next steps
1. Add `yarn test:run` to `.github/workflows/deploy.yml` before Build (audit H7).
2. Worker API tests for `worker/api/*`, using a per-file `// @vitest-environment node`. Start with the M22 bugs in `contact.js`: the `message` vs `msg` key, and the `e.msg` read.
3. More coverage:
   - `unlockMaintenance` (mock `verifyMaintPwd` for success and failure)
   - ComingSoon login
   - Sidebar
   - Map (may need a `leaflet` mock)
4. Separately: fix lint (audit H6), including the Home timer cleanup and unused imports, in its own session log.
