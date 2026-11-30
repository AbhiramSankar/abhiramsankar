# Testing

**Status:** blocked (dev dependencies not installed yet)
**Last updated:** 2026-11-30

## Goal
A working unit/component test setup (Vitest + React Testing Library + jsdom) with global mocks for GSAP, react-leaflet and `matchMedia`, `yarn test` / `yarn test:run` scripts, and one passing smoke test.

## Decisions made
- Separate `vitest.config.js` instead of extending `vite.config.js`, because the `cloudflare()` plugin would start the Worker runtime inside tests.
- Vitest globals stay off. Tests import `describe`/`it`/`expect`/`vi` from `vitest`, so ESLint needs no new globals. `cleanup` is registered explicitly in setup.
- `setup.js` stays `.js` (as requested), so the react-leaflet mock uses `createElement`, not JSX.
- `leaflet` itself is not mocked. Mock it only if a Map test needs it.
- Smoke test targets `Logo` because it exercises the GSAP mock (`registerPlugin`, `context`, `matchMedia`, timelines), asset imports and SCSS stubbing.
- Dev deps to add: `vitest`, `jsdom`, `@testing-library/react`, `@testing-library/dom`, `@testing-library/jest-dom`. Left out for now: `user-event` and coverage.

## Files touched
- `package.json`: added `test` and `test:run` scripts (dependencies not added yet)
- `vitest.config.js`: new; jsdom, setup file, `src/**/*.test.{js,jsx}`
- `src/test/setup.js`: new; jest-dom matchers, cleanup, and matchMedia/GSAP/react-leaflet mocks
- `src/components/UI/Logo/index.test.jsx`: new smoke test
- `CLAUDE.md`: replaced "No test suite yet" with the test commands and conventions
- `docs/sessions/testing.md`: new; this log

## Verified so far
- `yarn build` passes with the new files in place.
- The 3 new files pass ESLint (`yarn eslint vitest.config.js src/test/setup.js src/components/UI/Logo/index.test.jsx`).
- Not yet run: `yarn test:run`, because the packages aren't installed.

## Open issues
- The dev dependencies are **not installed**. `yarn add -D` was blocked by the permission classifier, so `package.json` has the scripts but not the packages, and `yarn test` fails for now.
- The project uses Vite 8 beta (pinned in `resolutions`). Vitest's `vite` peer range may not accept it. Check the install output for peer warnings.
- Full `yarn lint` fails with 35 problems (28 errors) in files this session didn't touch: Contact, Home, Layout, NotFound, Logo, etc. Not in scope here.
- The smoke test hasn't run yet, so the mocks are unproven. Most likely failure points: the timeline stub missing a method, or `leaflet` itself needing a mock.

## Next steps
1. Run `yarn add -D vitest jsdom @testing-library/react @testing-library/dom @testing-library/jest-dom`. Fix any Vite 8 peer conflict before going on.
2. Run `yarn test:run` and confirm the Logo smoke test passes. If it fails, adjust the stubs in `src/test/setup.js`.
3. Sanity check: break the GSAP mock on purpose, confirm the test fails, then restore it.
4. Run `yarn build` again, then commit `package.json` and `yarn.lock` with the setup files.
5. Later: add `yarn test:run` to `.github/workflows/deploy.yml`, write Worker API tests (`worker/api/*`), and test Map, Contact and `useUIStore`.
6. Separately: fix the existing lint errors (their own session log).
