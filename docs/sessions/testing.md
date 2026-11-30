# Testing

**Status:** setup done; first high-value tests written (6 files, 18 tests passing)
**Last updated:** 2026-11-30

## Goal
A working unit/component test setup (Vitest + React Testing Library + jsdom) with global mocks for GSAP, react-leaflet and `matchMedia`, `yarn test` / `yarn test:run` scripts, and one passing smoke test.

## Decisions made
- Separate `vitest.config.js` instead of extending `vite.config.js`, because the `cloudflare()` plugin would start the Worker runtime inside tests.
- Vitest globals stay off. Tests import `describe`/`it`/`expect`/`vi` from `vitest`, so ESLint needs no new globals. `cleanup` is registered explicitly in setup.
- `setup.js` stays `.js` (as requested), so the react-leaflet mock uses `createElement`, not JSX.
- `leaflet` itself is not mocked. Mock it only if a Map test needs it.
- Smoke test targets `Logo` because it exercises the GSAP mock (`registerPlugin`, `context`, `matchMedia`, timelines), asset imports and SCSS stubbing.
- Dev deps installed (by the user): `vitest@^5.1.2`, `jsdom@^31.0.1`, `@testing-library/react@^16.3.3`, `@testing-library/dom@^10.4.2`, `@testing-library/jest-dom@^8.0.0`. Left out for now: `user-event` and coverage.
- High-value test targets were picked from `docs/audit.md`: MaintenanceGate, useUIStore, Contact form, NotFound route.
- **Audit H2 fixed as part of this work** (user's choice): added the missing `handleContact` import to `Contact/index.jsx`. Before the fix, every valid submit threw a `ReferenceError`. With the import removed again on purpose, the 3 API tests fail with that error, so they guard against it coming back.
- The theme logic (`sectionCount` odd or 0 → `tagThemeRed`, even → `tagThemeWhite`) lives in Layout, not the store, so it's tested through Layout. The toast trigger is tested in two places: the store test checks that `setNotifyContent` sets the state, and the Layout test checks that the message appears in the real ToastContainer. No direct `toast` import anywhere.
- Fake timers (`vi.useFakeTimers()` + `skipLoader()`) only in tests that render Layout (Layout, App). Use synchronous `getBy*` after advancing timers there, because `findBy*`/`waitFor` don't advance Vitest's fake timers. Contact renders without Layout, so it uses real timers and `waitFor`.
- Test-only helpers live in `src/test/utils.jsx` (`renderAt`, `skipLoader`, `resetUIStore`), not in `src/common/`. Every test resets the store from a snapshot and clears `sessionStorage`.
- Contact tests mock `apiStore` and the `Map` component. MaintenanceGate tests mock the maintenance config and `ComingSoon`. The App test renders the real tree, including real `leaflet` and `@turf/turf`, which import fine under jsdom.
- Prettier isn't installed in the project, so formatting was checked by hand (lines ≤ 80 chars).
- The Vite peer warning is accepted, not fixed. `vite@8.0.0-beta.14` doesn't satisfy `^8.0.0` because semver excludes prereleases, and `@vitejs/plugin-react@5.1.4` doesn't list Vite 8 at all. Tests and build both work anyway.

## Files touched
- `package.json`: `test` and `test:run` scripts plus the 5 dev deps
- `yarn.lock`, `.yarn/install-state.gz`: from the install
- `vitest.config.js`: new; jsdom, setup file, `src/**/*.test.{js,jsx}`
- `src/test/setup.js`: new; jest-dom matchers, cleanup, and matchMedia/GSAP/react-leaflet mocks
- `src/components/UI/Logo/index.test.jsx`: new smoke test
- `CLAUDE.md`: replaced "No test suite yet" with the test commands and conventions
- `docs/sessions/testing.md`: this log
- All of the above are committed in `cdd7e82 test: setup testing`.
- Session 2 (uncommitted):
  - `src/components/Contact/index.jsx`: the H2 fix, adding `import { handleContact } from '../../services/apiStore'`
  - `src/test/utils.jsx`: new shared test helpers
  - `src/components/UI/MaintenanceGate/index.test.jsx`: new; 3 tests (flag true, flag false, flag true but unlocked)
  - `src/store/ui.test.jsx`: new; 2 tests (`setNotifyContent` set and clear, `sectionCount` covers every route)
  - `src/components/Layout/index.test.jsx`: new; 6 tests (Loader before the page, 4 theme cases, toast shown)
  - `src/components/Contact/index.test.jsx`: new; 5 tests (missing fields, bad email, payload plus SENDING..., success plus reset, API error msg)
  - `src/App.test.jsx`: new; 1 test (unknown path renders NotFound)

## Verified so far
- `yarn test:run`: 1 file, 1 test passing (~2s).
- Sanity check: with `timeline` removed from the GSAP mock, the test fails (`TypeError: default.timeline is not a function`). The line was then restored and the test passes again, so the mocks really are in use.
- `yarn build` exits 0 (only the existing chunk-size warning).
- Session 2: `yarn test:run` passes 6 files and 18 tests in about 4s, with no warnings in the output. ESLint is clean on all new files. Full `yarn lint` went from 35 problems to 34 (the H2 `no-undef` is gone). `yarn build` exits 0.

## Open issues
- Full `yarn lint` fails with 34 problems (27 errors) in files this work didn't touch: Contact, Home, Layout, NotFound, Logo, etc. Not in scope here.
- `.yarn/install-state.gz` is tracked by git and changes on every install, so the tree shows it as modified after installs. It's usually gitignored. Decide whether to untrack it.
- ESLint peer mismatch (`eslint@10` vs `@eslint/js` and 2 others) predates this work. Not in scope here.

## Next steps
1. Commit session 2's work (the H2 fix, the 6 test files, and H2 marked fixed in `docs/audit.md`).
2. Add `yarn test:run` to `.github/workflows/deploy.yml` (before build).
3. Write Worker API tests (`worker/api/*`). These likely need a `node` environment override per file instead of jsdom. The audit's M22 bugs in `contact.js` (`message` vs `msg`, `e.msg`) are good first targets.
4. More coverage: `unlockMaintenance` (mock `verifyMaintPwd` for success and failure), ComingSoon login, Sidebar, Map (may need a `leaflet` mock).
5. Separately: fix the existing lint errors (their own session log).
