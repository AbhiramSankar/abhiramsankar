# Testing

**Status:** in progress. All work is committed through `45896b0`. Vitest: 53/53. E2E functional (5 projects): 62 passed, 8 skipped (expected sidebar/menu skips). `screenshots` (75 tests) fails until baselines are regenerated for the new viewport names; the 15 old baselines are still on disk.
**Last updated:** 2026-12-06

## Goal
Unit tests (Vitest, RTL, jsdom) for the highest-value pieces in `docs/audit.md`, plus Playwright E2E against the production build, with screenshot baselines for the responsive phase.

## Decisions made
- **Vitest:** a separate `vitest.config.js` with `ui` (jsdom) and `worker` (Node) projects, so the Worker doesn't boot in tests. No Workers pool (incompatible with vitest 5.1) and no `user-event`, to avoid new dependencies. Mocks only at the boundary under test.
- **Contact handler (M22, done):** bad bodies → 400, a missing EmailJS env var → 500, and EmailJS detail is logged but never shown, so users get only the playful `msg`.
- **Playwright basics:** Chromium against `yarn build && yarn preview` on 4173, so the real production build is tested. Map tiles are served as a blank PNG because aborting them logs console errors. Nav links are matched by `href` because they're icon-only.
- **Screenshots:** `page.clock` with a 15s settle, because 10s caught the GSAP logo mid-fade. Only the `screenshots` project runs `visual.spec.js`, so baselines aren't repeated per project. Baselines are OS-specific and **tracked in git** (the `.gitignore` line is commented out).
- **Flag-driven e2e (session 7):** e2e never forces maintenance flags, because production must stay gated (user).
  - `gate.spec.js` generates one test per flagged page, so publishing a page needs no test edits.
  - Content tests for flagged pages run unlocked through `e2e/fixtures.js` (it seeds the `portfolioMaintenece` sessionStorage the store persists) and are tagged `@wip`, so they can't block CI.
  - `test:e2e:ci` = `--grep-invert @wip` (as the user specified), so it still includes `screenshots`.
  - The fixture callback is named `provide`, because react-hooks lint flags `use(...)`. Unit tests mock `config/maintenance` so real flags never leak in.
- **Target viewports (session 8, user):**
  - `e2e/viewports.js` lists the user's 15 real screens (desktop1–3, plus mobile1–3 and tablet1–3 in portrait and landscape). It is plain data so `playwright.config.js` can import it without loading `@playwright/test` or the app config.
  - Baselines are named `<route>-<viewport>.png` (e.g. `home-mobile1-portrait.png`), so a diff is readable without a lookup table.
  - The functional specs run on 5 of the 15 sizes, to keep the run count reasonable: `desktop` 1524x864, `mobile` 360x800, `mobile-landscape` 800x360 (exactly on the breakpoint), `tablet` 768x1024 and `tablet-landscape` 1024x768 (the sidebar on touch). Phone and tablet projects set `isMobile` and `hasTouch` to exercise touch emulation.
  - Layout is decided by width, not `isMobile`: > 800 shows the Sidebar, ≤ 800 the top bar, matching the SCSS `max-width: 800px`. It lives only in `MENU_BREAKPOINT` and `hasSidebar()` in `e2e/utils.js`, because `isMobile` is now true on the 1024-wide tablet, which shows the sidebar.

## Files touched
- **Sessions 1–6** (`9ffb527` and earlier): the Vitest setup and helpers, Contact H2 and M22 fixes, unit tests for components, the store and the Worker, the first Playwright config, specs and utils, plus eslint and gitignore entries.
- **Session 7** (`1fe40be`): `e2e/fixtures.js` and `e2e/gate.spec.js` (new); `utils.js` (`isGated`, `wipTag`, `routeByName`); `routes`, `contact` and `sidebar` specs follow the flags; `src/App.test.jsx` mocks the flags; `package.json` (`test:e2e:ci`); `CLAUDE.md` (test commands, the `@wip` convention); the 3 contact baselines were refreshed.
- **Session 8** (`45896b0`):
  - `e2e/viewports.js` (new): `VIEWPORTS` (15 entries) and `viewportByName`, built from 9 base sizes
  - `e2e/utils.js`: `MENU_BREAKPOINT = 800` and `hasSidebar(viewport)`
  - `playwright.config.js`: a `functional()` helper and 5 device projects that replace the iPhone 13 and iPad Mini presets
  - `e2e/visual.spec.js`: loops over `VIEWPORTS`; baselines are named after the viewport
  - `e2e/sidebar.spec.js`: skips use `hasSidebar(viewport)`; `NAV_ORDER[2]` became `routeByName('contact')`
- **Session 9:** `docs/sessions/testing.md` (this log, condensed)

## Open issues
- **Stale baselines:** `e2e/__screenshots__/win32/{home,about,work,contact,not-found}-{375,768,1440}.png` (15 files) are no longer used, and the 75 new ones don't exist yet. `yarn test:e2e` fails on `screenshots` until both are dealt with.
- **CI (H7):** `deploy.yml` runs no tests. `test:e2e:ci` includes `screenshots`, which fails on a Linux runner with only `win32` baselines. Either add Linux baselines or filter to the 5 functional projects in CI.
- **E2E cleanups:** `LOADER_MS` in `e2e/utils.js` is unused. `exact: false` in `contact.spec.js:81` is redundant.
- **App bugs (responsive phase):** `overflow: hidden` on `html`, `body` and `#root` clips tall pages. Contact overlaps on small phones. The mobile menu stays open after a tap. Nav links lack an `aria-label`. The Sidebar's `exact` and `activeclassname` are dead v5 props. Media queries hard-code `800px` instead of using shared mixins (CLAUDE.md rule).
- **Carried over:** M23 (`contact.js:117-119` logs personal details). H6 (34 old lint problems in `src/`; Prettier isn't installed). `Home/index.jsx` has an uncleared 5100ms timer and unused imports. `.yarn/install-state.gz` is tracked but kept out of commits.

## Next steps
1. Regenerate baselines (user approval needed): `git rm e2e/__screenshots__/win32/*-375.png e2e/__screenshots__/win32/*-768.png e2e/__screenshots__/win32/*-1440.png`, then `yarn test:e2e:update --project=screenshots` (75 new PNGs), then `yarn test:e2e` until it's green. Review a few baselines (e.g. `home-mobile1-landscape.png`, `contact-mobile1-portrait.png`) before committing.
2. The user writes a practice spec (the 404 "Back to Home" button returns to `/`), and Claude reviews it.
3. The E2E cleanups above (1–2 files, so no plan is needed).
4. CI (H7): decide on screenshots in CI, then add `yarn test:run` and `yarn test:e2e:ci` to `deploy.yml` before Build.
5. Responsive phase: keep the step 1 baselines as the "before" set, fix the app bugs, then re-baseline.
6. Open separate session logs for lint (H6) with the Home cleanup, and for M23.
