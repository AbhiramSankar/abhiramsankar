# Testing

**Status:** in progress. Vitest: 53/53. E2E functional (5 projects): 62 passed, 8 skipped. The `screenshots` project (75 tests) has no baselines yet for the new viewport names, so it fails until it is regenerated. Sessions 7 and 8 are uncommitted.
**Last updated:** 2026-12-05

## Goal
Unit tests (Vitest, RTL, jsdom) for the highest-value pieces in `docs/audit.md`, plus Playwright E2E against the production build, with screenshot baselines for the responsive phase.

## Decisions made
- **Vitest:** a separate `vitest.config.js` with `ui` (jsdom) and `worker` (Node) projects, so the Worker doesn't start and `setup.js` doesn't crash in Node. No Workers pool (incompatible with vitest 5.1) and no `user-event` (`fireEvent` only). Mocks only at the boundary under test.
- **Contact handler (M22, done):** bad bodies → 400, a missing EmailJS env var → 500, and EmailJS detail is logged but never shown to users.
- **Playwright:**
  - Chromium against `yarn build && yarn preview` on 4173, so it tests the real production build.
  - `screenshots` runs only `visual.spec.js`, so baselines aren't repeated per project.
  - Map tiles are served as a blank PNG, because aborting them logs console errors. Nav links are matched by `href` because they're icon-only.
  - Screenshots use `page.clock` with a 15s settle, because 10s caught the GSAP logo mid-fade. Baselines are OS-specific. They are **tracked in git** (the `.gitignore` line is commented out); an earlier note in this log said they were gitignored.
- **Target viewports (session 8, user):**
  - `e2e/viewports.js` holds the user's 15 screens: desktop1–3 (1920x1080, 1524x864, 1366x1366, no landscape), mobile1–3 (360x800, 390x844, 393x873) and tablet1–3 (768x1024, 810x1080, 820x1180), with phones and tablets in both orientations. It is plain data so the config can import it.
  - Baselines are named `<route>-<viewport>.png`, e.g. `home-mobile1-portrait.png` (5 routes × 15 = 75).
  - The functional specs run on 5 projects: `desktop` (desktop2), `mobile` (mobile1-portrait), `mobile-landscape` (800x360, exactly on the breakpoint), `tablet` (tablet1-portrait) and `tablet-landscape` (1024x768, the sidebar on touch). Phone and tablet projects set `isMobile` and `hasTouch`. All are Chromium.
  - Layout rule: width > 800 shows the Sidebar, ≤ 800 the top bar (matches the `max-width: 800px` SCSS). `MENU_BREAKPOINT` and `hasSidebar()` in `e2e/utils.js` are the only place this lives; `sidebar.spec.js` skips by width, not `isMobile`.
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
- **Session 8** (uncommitted):
  - `e2e/viewports.js` (new): `VIEWPORTS` (15) and `viewportByName`
  - `e2e/utils.js`: `MENU_BREAKPOINT` and `hasSidebar`
  - `playwright.config.js`: a `functional()` helper and 5 device projects that replace the presets
  - `e2e/visual.spec.js`: loops over `VIEWPORTS`; baselines are named after viewports
  - `e2e/sidebar.spec.js`: skips use `hasSidebar(viewport)`; `NAV_ORDER[2]` became `routeByName('contact')`

## Open issues
- **Baselines need regenerating:** the 15 old `{route}-{375,768,1440}.png` files are unused now. Delete them with `git rm`, then run `yarn test:e2e:update --project=screenshots` (user approval needed). Any flag flip changes screenshots; that's expected.
- **CI:** nothing runs in `deploy.yml` (H7). `test:e2e:ci` includes `screenshots`, which fails on a runner without baselines, so it needs Linux baselines or a `--project` filter.
- **E2E cleanups:** `LOADER_MS` in `e2e/utils.js` is unused. The `exact: false` in `contact.spec.js:81` is redundant. (The sidebar width skips and `NAV_ORDER[2]` were fixed in session 8.)
- **App bugs (responsive phase):** `overflow: hidden` on `html`, `body` and `#root` clips tall pages. Contact overlaps at 375px. The mobile menu stays open after a tap. Nav links lack an `aria-label`. The Sidebar's `exact` and `activeclassname` props are dead v5 props.
- **Carried over:** M23 (`contact.js:117-119` logs personal details). H6 (34 old lint problems; Prettier isn't installed). `Home/index.jsx` has an uncleared 5100ms timer and unused imports. `.yarn/install-state.gz` is tracked.

## Next steps
1. `git rm` the 15 old baselines, run `yarn test:e2e:update --project=screenshots` (75 new), re-run `yarn test:e2e` until it's green, then commit sessions 7 and 8 without `.yarn/install-state.gz`.
2. The user writes a practice spec (the 404 "Back to Home" button returns to `/`), and Claude reviews it.
3. The remaining E2E cleanups above.
4. Add `yarn test:run` and `yarn test:e2e:ci` to `deploy.yml` before Build (H7). Decide the screenshots question first.
5. Responsive phase: copy `e2e/__screenshots__/win32/` as the "before" set, fix the app bugs, then re-baseline.
6. Separate session logs for lint (H6) with the Home cleanup, and for M23.
