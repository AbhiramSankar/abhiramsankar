# Testing

**Status:** in progress: setup works, first high-value tests passing (6 files, 18 tests)
**Last updated:** 2026-11-30

## Goal
Vitest + React Testing Library + jsdom test suite with global mocks (GSAP, react-leaflet, `matchMedia`), covering the highest-value pieces from `docs/audit.md` first.

## Decisions made
- Separate `vitest.config.js`, not extending `vite.config.js`: the `cloudflare()` plugin would start the Worker runtime inside tests.
- Vitest globals off. Tests import `describe`/`it`/`vi` from `vitest`, so ESLint needs no new globals. `cleanup` is registered in setup.
- `setup.js` stays `.js`, so the react-leaflet mock uses `createElement`, because JSX only compiles in `.jsx` files.
- Dev deps: `vitest`, `jsdom`, `@testing-library/{react,dom,jest-dom}`. No `user-event` or coverage yet, so tests use `fireEvent`.
- The Vite peer warning is accepted, not fixed. `8.0.0-beta.14` doesn't satisfy `^8.0.0` under semver, and tests and build work anyway.
- Audit H2 fixed in this work (user's choice): without the import, the Contact submit path couldn't be tested at all.
- The theme logic is tested through Layout, because the odd/even → red/white rule lives in `Layout/index.jsx`, not the store.
- The toast is tested in two places: the store test checks the state, and the Layout test checks the real ToastContainer. This avoids importing `toast` directly.
- Fake timers plus `skipLoader()` only in tests that render Layout. Use sync `getBy*` there, because `findBy*`/`waitFor` don't advance Vitest's fake timers.
- Contact uses real timers and `waitFor`, because it doesn't render Layout, so there's no Loader delay.
- Test helpers go in `src/test/utils.jsx`, not `src/common/`, because they're test-only code.
- Every test resets the store from a snapshot and clears `sessionStorage`. The persisted unlock flag would otherwise leak between tests.
- Mock only at the boundary under test. Contact mocks `apiStore` and `Map`; MaintenanceGate mocks the config and `ComingSoon`; App renders the real tree.

## Files touched
- Session 1 (committed in `cdd7e82`):
  - setup files: `vitest.config.js`, `src/test/setup.js`, `UI/Logo/index.test.jsx`
  - `package.json`, `yarn.lock`
  - the test commands in `CLAUDE.md`
- Session 2 (committed in `cfbc615`, except this log rewrite):
  - `src/components/Contact/index.jsx`: H2 fix, the missing `handleContact` import
  - `src/test/utils.jsx`: new; `renderAt`, `skipLoader`, `resetUIStore`, `LOADER_MS`
  - `src/components/UI/MaintenanceGate/index.test.jsx`: new; flag true, flag false, flag true but unlocked
  - `src/store/ui.test.jsx`: new; `setNotifyContent` set and clear, `sectionCount` covers every route
  - `src/components/Layout/index.test.jsx`: new; Loader then page, 4 theme cases, toast shown
  - `src/components/Contact/index.test.jsx`: new; required fields, bad email, payload plus SENDING..., success plus reset, API error msg
  - `src/App.test.jsx`: new; unknown path renders NotFound
  - `docs/audit.md`: H2 marked fixed; the summary, H6 lint list and suggested order updated
  - `docs/sessions/testing.md`: this log
  - `.yarn/install-state.gz`: changed by Yarn on install, not by hand

## Verified
- `yarn test:run`: 6 files and 18 tests pass in about 4s, with no warnings.
- Sanity checks:
  - Breaking the GSAP mock fails the Logo test.
  - Removing the H2 import fails the 3 Contact API tests with a `ReferenceError`.
- ESLint is clean on all new files. `yarn build` exits 0.

## Open issues
- Full `yarn lint` fails with 34 problems (27 errors), all in older files (audit H6). It's out of scope, but it blocks a CI lint gate.
- Prettier isn't installed in the project. New files were formatted by hand (≤ 80 chars), so formatting isn't enforced anywhere.
- `.yarn/install-state.gz` is tracked by git and changes on every install. It's usually gitignored; decide whether to untrack it.
- `Contact/index.jsx:51` has an existing `exhaustive-deps` warning (audit H6). It doesn't affect the tests.

## Next steps
1. Add `yarn test:run` to `.github/workflows/deploy.yml` before Build (audit H7).
2. Worker API tests for `worker/api/*`, using a per-file `// @vitest-environment node`. Start with the M22 bugs in `contact.js`: the `message` vs `msg` key, and the `e.msg` read.
3. More coverage:
   - `unlockMaintenance` (mock `verifyMaintPwd` for success and failure)
   - ComingSoon login
   - Sidebar
   - Map, which may need a `leaflet` mock
4. Separately: fix the lint errors (audit H6) in their own session log.
