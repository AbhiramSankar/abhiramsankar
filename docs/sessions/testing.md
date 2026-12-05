# Testing

**Status:** in progress. Vitest: 53/53. E2E: `test:e2e` 49 passed, 5 skipped, 3 failed; `test:e2e:ci` 31 passed, 5 skipped, 3 failed. The only failures are the 3 stale `contact-*` screenshot baselines. Session 7 is uncommitted.
**Last updated:** 2026-12-04

## Goal
Unit tests (Vitest, RTL, jsdom) for the highest-value pieces in `docs/audit.md`, plus Playwright E2E against the production build, with screenshot baselines for the responsive phase.

## Decisions made
- **Vitest:** a separate `vitest.config.js` with `ui` (jsdom) and `worker` (Node) projects, so the Worker doesn't start and `setup.js` doesn't crash in Node. No Workers pool (incompatible with vitest 5.1) and no `user-event` (`fireEvent` only). Mocks only at the boundary under test.
- **Contact handler (M22, done):** bad bodies → 400, a missing EmailJS env var → 500, and EmailJS detail is logged but never shown to users.
- **Playwright:**
  - Chromium against `yarn build && yarn preview` on 4173, so it tests the real production build.
  - Projects `desktop`, `mobile` and `tablet` run the functional specs; `screenshots` runs only `visual.spec.js`, so baselines aren't tripled.
  - Map tiles are served as a blank PNG, because aborting them logs console errors. Nav links are matched by `href` because they're icon-only.
  - Screenshots use `page.clock` with a 15s settle, because 10s caught the GSAP logo mid-fade. Baselines are gitignored and local (user).
- **Flag-driven e2e (session 7):**
  - E2E never forces the flags, because production builds must stay in maintenance (user). Unlocking every test was rejected.
  - `gate.spec.js` (blocking) generates one test per flagged page, so publishing a page needs no edits.
  - Content tests for flagged pages run unlocked through the `e2e/fixtures.js` fixture and are tagged `@wip` by `wipTag`, so they can't block CI while a page is unfinished.
  - The fixture seeds sessionStorage `portfolioMaintenece` = `{ state: { isMaintenanceUnlocked: true }, version: 0 }`, which matches the `persist` config in `ui.jsx`.
  - `test:e2e:ci` = `playwright test --grep-invert @wip`, exactly as the user specified, so it still includes `screenshots`.
  - The fixture's `use` callback is named `provide`, because the react-hooks lint rule flags `use(...)`.
  - The unit tests mock `config/maintenance`, so they never read the real flags.

## Files touched
- **Sessions 1–6** (committed, up to `9ffb527`): the Vitest setup and helpers, Contact H2 and M22 fixes, unit tests for components, the store and the Worker, plus the Playwright config, `e2e/` specs and utils, and the eslint and gitignore entries.
- **Session 7** (uncommitted):
  - `e2e/fixtures.js` (new): a `test` whose `page` boots unlocked, via `addInitScript`
  - `e2e/gate.spec.js` (new): flagged pages show ComingSoon and not their content, with no console errors
  - `e2e/utils.js`: added `isGated`, `wipTag` and `routeByName`; `unlockMaintenance` moved into the fixture
  - `e2e/routes.spec.js`: each route's real content; flagged routes run unlocked and are `@wip`
  - `e2e/contact.spec.js`: uses the fixture, inside a `describe` with `wipTag`
  - `e2e/sidebar.spec.js`: `NAV_ORDER` built with `routeByName`; the logo test follows the flags
  - `src/App.test.jsx`: `vi.mock` of the maintenance config with explicit flags
  - `package.json`: the `test:e2e:ci` script
  - `CLAUDE.md`: test commands as short lines, a Tests entry under Architecture, "After changes" now includes `test:run` (and `test:e2e` for UI or routing), plus the `@wip` convention

## Open issues
- **Stale contact baselines:** `contact-{375,768,1440}.png` show the form, but contact is flagged, so the page renders ComingSoon. Run `yarn test:e2e:update --project=screenshots` (user approval needed, since it overwrites local baselines). Any flag flip changes screenshots; that's expected.
- **CI:** nothing runs in `deploy.yml` (H7). `test:e2e:ci` includes `screenshots`, which fails on a runner without baselines, so it needs Linux baselines or a `--project` filter.
- **E2E cleanups:** the sidebar skips use `isMobile`, but the menu depends on width (use `viewport.width <= 800`). Replace `NAV_ORDER[2]` with `routeByName('contact')` (`sidebar.spec.js:34`, `:53`). `LOADER_MS` in `e2e/utils.js` is unused. The `exact: false` in `contact.spec.js:81` is redundant.
- **App bugs (responsive phase):** `overflow: hidden` on `html`, `body` and `#root` clips tall pages. Contact overlaps at 375px. The mobile menu stays open after a tap. Nav links lack an `aria-label`. The Sidebar's `exact` and `activeclassname` props are dead v5 props.
- **Carried over:** M23 (`contact.js:117-119` logs personal details). H6 (34 old lint problems; Prettier isn't installed). `Home/index.jsx` has an uncleared 5100ms timer and unused imports. `.yarn/install-state.gz` is tracked.

## Next steps
1. Re-baseline the contact screenshots (with approval), re-run `yarn test:e2e` until it's green, then commit session 7 without `.yarn/install-state.gz`.
2. The user writes a practice spec (the 404 "Back to Home" button returns to `/`), and Claude reviews it.
3. The E2E cleanups above (2 files, so no plan is needed).
4. Add `yarn test:run` and `yarn test:e2e:ci` to `deploy.yml` before Build (H7). Decide the screenshots question first.
5. Responsive phase: copy `e2e/__screenshots__/win32/` as the "before" set, fix the app bugs, then re-baseline.
6. Separate session logs for lint (H6) with the Home cleanup, and for M23.
