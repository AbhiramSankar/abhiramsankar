# Testing

**Status:** in progress. Vitest has 9 files and 53 tests passing. Playwright E2E has 43 passing and 5 skipped on purpose, plus 15 local screenshot baselines. Session 6 is uncommitted.
**Last updated:** 2026-12-03

## Goal
Unit tests (Vitest, RTL, jsdom) for the highest-value pieces in `docs/audit.md`, plus Playwright E2E against the production build, with screenshot baselines for the responsive phase.

## Decisions made
- **Vitest (sessions 1–5):**
  - Separate `vitest.config.js`, so `cloudflare()` doesn't start the Worker. Two projects, `ui` (jsdom + `setup.js`) and `worker` (Node), because `setup.js` crashes on `window` in Node.
  - No Workers pool (it needs vitest ^4.1, and we're on 5.1). No `user-event`, so tests use `fireEvent`.
  - Mocks only at the boundary under test. Fake timers only where timing matters. `expectApiShape` enforces exactly `{ success, msg }`.
- **Contact handler (M22, done):** bad bodies → 400, a missing EmailJS env var → 500 with no fetch, and EmailJS detail is logged but never shown to users. `errorResponse` stays local until M21.
- **Playwright (session 6):**
  - `@playwright/test` (user request) on Chromium only. The `webServer` is `yarn build && yarn preview --port 4173 --strictPort`, so tests hit the production build.
  - Projects `desktop` (1440×900), `mobile` (iPhone 13) and `tablet` (iPad Mini) run the functional specs. `screenshots` runs only `visual.spec.js` and sets its own viewports, so baselines aren't tripled.
  - Tests follow the maintenance flags through `expectedSelector` (reading `src/config/maintenance.jsx`), so flipping a flag doesn't break them. Contact unlocks by seeding sessionStorage `portfolioMaintenece`, which skips the real password API.
  - Map tiles are served as a blank PNG rather than aborted, because aborts log console errors. `/api/contact` is mocked per test with `page.route`.
  - Screenshots use `page.clock` with a 15s settle, `animations: 'disabled'` and a masked map. 10s caught the GSAP logo mid-fade (it ends about 11s after load).
  - Nav links are matched by `href`, because they're icon-only with no accessible name.
  - Baselines are **gitignored** (user). They stay local, so a fresh clone runs `yarn test:e2e:update` first.

## Files touched
- **Sessions 1–5** (`cdd7e82` through `3f526b1`): the Vitest setup, mocks and helpers; the H2 fix in Contact; M22 in `worker/api/contact.js`; unit tests for Logo, MaintenanceGate, the store, Layout, Contact, App, Home and both Worker handlers.
- **Session 6** (uncommitted):
  - `package.json` and `yarn.lock`: the `@playwright/test` dependency, plus `test:e2e` and `test:e2e:update` scripts
  - `playwright.config.js`: new. webServer, `baseURL`, 4 projects, snapshot path, CI retries and reporter.
  - `e2e/utils.js`: `ROUTES`, `expectedSelector`, `unlockMaintenance`, `blockExternal`, `waitForPage`, `trackErrors`
  - `e2e/routes.spec.js`: each route loads after the Loader, with no console errors
  - `e2e/sidebar.spec.js`: desktop nav and logo; the mobile/tablet hamburger open, navigate and close
  - `e2e/contact.spec.js`: success toast with body check and form reset; API error toast; validation with no request
  - `e2e/visual.spec.js`: 5 pages × 375, 768 and 1440px
  - `eslint.config.js`: Node and browser globals for `e2e/**` and the config; Playwright output folders ignored
  - `.gitignore`: `test-results/`, `playwright-report/`, `blob-report/` and `e2e/__screenshots__/`
  - `CLAUDE.md`: an E2E line under Commands

## Verified
- `yarn test:e2e`: 43 passed and 5 skipped, on 3 runs in a row, in about 39s.
- `yarn test:run`: 53/53. `yarn build` exits 0. ESLint is clean on the new files.
- Full `yarn lint` is still at the same 34 older problems (H6).

## Open issues
- **E2E cleanups** (found while walking through the code):
  - The sidebar skips use `isMobile`, but the menu really depends on width. Switch to `({ viewport }) => viewport.width <= 800`.
  - `NAV_ORDER[2]` is a magic index. Add a `routeByName()` helper to `e2e/utils.js`.
  - `LOADER_MS` in `e2e/utils.js` is unused, and the `{ exact: false }` in `contact.spec.js` is redundant.
- **App bugs E2E exposed (responsive phase):**
  - `html`, `body` and `#root` are locked with `overflow: hidden`, so tall pages are clipped.
  - Contact at 375px overlaps the form, and the heading is cut off.
  - The mobile menu stays open after a link is tapped.
  - The nav links need an `aria-label`.
  - The Sidebar's `exact` and `activeclassname` props are React Router v5 leftovers that do nothing.
- **CI:** neither suite runs in `deploy.yml` (H7). Linux CI would need its own E2E baselines.
- **Carried over:**
  - M23: `contact.js:117-119` logs personal details.
  - H6: 34 lint problems in older files, and Prettier isn't installed.
  - `Home/index.jsx`: an uncleared 5100ms timer and unused imports.
  - `.yarn/install-state.gz` is tracked.
  - `src/config/maintenance.jsx` has an unrelated uncommitted edit (contact `false`).

## Next steps
1. Commit session 6. Leave out `src/config/maintenance.jsx` and `.yarn/install-state.gz`.
2. The user practises by writing a spec (the 404 "Back to Home" button returns to `/`), and Claude reviews it.
3. Apply the E2E cleanups above. That's 2 files, so no plan is needed.
4. Add `yarn test:run` to `deploy.yml` before Build (H7). E2E can follow later, with `playwright install --with-deps chromium` and Linux baselines.
5. Responsive phase: first copy `e2e/__screenshots__/win32/` as the "before" set. Fix the bugs listed above, then accept the new baselines with `yarn test:e2e:update --project=screenshots`.
6. Separate session logs for lint (H6) with the Home cleanup, and for M23.
