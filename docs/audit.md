# Codebase Audit

**Date:** 2026-11-30 · **Scope:** `src/`, `worker/`, configs, `.github/workflows/deploy.yml` · **Mode:** read-only, so no code was changed

**Excluded, per CLAUDE.md:** `_old/`, `dist/`, `.wrangler/`, `node_modules/`, `yarn.lock`, `.dev.vars`

## Summary

| Priority | Count | Themes |
|---|---|---|
| 🔴 High | 5 (1 fixed: H2) | ~~The contact form crashing on submit~~ (fixed), dead buttons on 3 of 4 routes, a Contact page with no responsive styles, failing lint, no gate in deploy |
| 🟠 Medium | 27 (1 fixed: M22) | 7 unused deps, no breakpoint system, broken `clamp()` sizes, duplicated components and styles, Worker error-handling bugs (contact fixed), CI hardening |
| 🟢 Low | 20 | Functions with no comment (29 of 29), stray assets (about 52 MB), invalid or dead CSS, typos |
| 🎭 Intentional | 2 | A retired password in `.env`, kept as an easter egg (E1, formerly H1). Native scroll turned off on purpose for a planned slide system (E2, formerly H4). |

IDs stay stable across edits, so H1 and H4 no longer exist. The High list starts at H2 and skips H4.

**Suggested order of fixes:**
1. H3 and H6 (H2 is done). These are small fixes to code.
2. Add breakpoint mixins (M8). Then fix H5 and M9 using those mixins, keeping in mind the E2 rule that every slide fits the screen.
3. Refactor the duplicated code (M15–M21).
4. Harden CI (H7, M25–M27 and the Low items).
5. Optional, whenever you like: build the E1 easter egg.

---

## 🎭 Intentional / by design

### E1. `.env` with a retired maintenance password: kept as an easter egg (formerly H1) `[by-design]`
- **What's there:**
  - `.env` is tracked. It was added in commit `7a8f019` and pushed to GitHub and GitLab.
  - It contains `VITE_CONSTRUCTION_PWD`, which the owner has confirmed is an **outdated** value. It's left in the repo on purpose as bait.
  - The value isn't reproduced here.
- **Caveats:**
  - Never reuse this value anywhere, and never set the live `CONSTRUCTION_PWD` back to it.
  - Because of the `VITE_` prefix, the value would be inlined into the client bundle if code ever read `import.meta.env.VITE_CONSTRUCTION_PWD`. That's harmless for a decoy, but it's a reason not to put anything real in `VITE_` variables.
- **Pending implementation** (agreed design, not built yet). The goal: anyone who digs the password out of git and tries it gets a joke instead of an unlock.
  1. **Worker secret.** Add `HONEYPOT_PWD`, holding the old value. Set it in `.dev.vars` and with `yarn wrangler secret put HONEYPOT_PWD`. It goes in a secret, not in source.
  2. **Decoy check.** In `worker/api/maintenance.js`, after the empty-password check and **before** the real comparison:
     - Use `if (env.HONEYPOT_PWD && pwd === env.HONEYPOT_PWD)`.
     - Checking it first fails safe: even if the two values were ever the same, the decoy never unlocks anything.
     - Return `Response.json({ success: false, msg }, { status: 418, headers: { 'Cache-control': 'no-store' } })`.
     - Draft message: *"Ah, a fellow git archaeologist. That password retired ages ago and now guards nothing but this message. Respect for the digging, though. The real one isn't in the commit history."*
  3. **Wrangler config.** Add `"HONEYPOT_PWD"` to `secrets.required` in `wrangler.jsonc`. ⚠️ Deploys fail until the secret is set.
  4. **No client changes needed.** On a non-2xx response, `unlockMaintenance` (`src/store/ui.jsx:28`) returns `e.response.data`. ComingSoon then shows its `msg` as an error toast.
  5. **Verify.** In `yarn dev`, try each password on the ComingSoon login:
     - the old password should give a 418 and the joke toast, with the page still locked
     - the real password should unlock
     - a wrong password should give a 401
     - an empty password should give a 400

### E2. Native scroll is turned off on purpose, for a slide system (formerly H4) `[by-design]`
- **What's there:**
  - `src/index.css:1-7` sets `html, body, #root { height: 100%; overflow: hidden }`.
  - This is deliberate. Pages will move through a **slideshow-style system** instead of native scroll: vertical slides per page, and horizontal sub-slides inside some slides for a page's sections.
  - The `sectionCount` value per route (`src/store/ui.jsx:13-18`), which already picks Layout's red or white theme, is the natural starting point for the slide index and slide count.
- **Requirements for the slide system.** These are what's left of the original finding:
  1. **Every slide fits the screen.** Each slide must fit `100dvh` at every breakpoint, or scroll inside itself. Today Home, ComingSoon and NotFound already overflow short portrait and landscape phones, because of fixed `75px` margins (M10) and `clamp()` sizes that never scale (M9). The decorative `</body></html>` tag in the Layout (M12) then overlaps the buttons.
  2. **Use `dvh`, not `vh`.** Replace `100vh` with `100dvh` (`src/index.css:13`) so mobile browser bars don't cut off the bottom of a slide.
  3. **Remove the leftover override.** The `max-width: 425px` rule that sets `body { overflow: visible }` (`src/index.css:26`) goes against this design, and does nothing anyway because `#root` is still hidden. Remove it when the slide system is built.
  4. **Inputs and accessibility:**
     - Support mouse wheel, touch swipe, the arrow keys and PageUp/PageDown.
     - Respect `prefers-reduced-motion`.
     - Don't capture wheel or touch events inside the Leaflet map, the contact textarea, or any slide that scrolls inside itself.
     - Make sure keyboard focus moves to the active slide.
  5. **No new dependency needed.** GSAP's `Observer` and/or `ScrollTrigger` plugins come with the installed `gsap` package.

---

## 🔴 High

### H2. The contact form calls a function it never imports `[bug]` ✅ Fixed
- **Status:** fixed 2026-11-30 (testing session). Added the import below to `src/components/Contact/index.jsx`. `src/components/Contact/index.test.jsx` now covers the submit path: its 3 `/api/contact` tests fail with this `ReferenceError` if the import is removed.
- **Evidence (before the fix):**
  - `src/components/Contact/index.jsx:89` calls `handleContact(data)`. It is never imported; lint reports `no-undef`.
  - Once validation passes, the form is set to `loading` and then throws a `ReferenceError`. The button stays on "SENDING..." for good.
  - This is hidden right now only because `contact: true` in `src/config/maintenance.jsx`.
- **Fix:** `import { handleContact } from '../../services/apiStore'`.

### H3. The "Quick overview" and "View full CV" buttons do nothing on ComingSoon and NotFound `[bug]`
- **Evidence:**
  - Plain `<a>` elements are given `to={resumeLink}` or `to={portfolioLink}` instead of `href`:
    - `src/components/ComingSoon/index.jsx:119-136`
    - `src/components/NotFound/index.jsx:73-90`
  - ComingSoon is currently the page for `/about-me`, `/my-work` and `/contact-me`, so every visitor sees two dead buttons.
- **Fix:** change `to` to `href`. This is also solved by the shared button in M16.

### H5. The Contact page has no responsive rules at all `[responsive]`
- **Evidence:** `src/components/Contact/index.scss` has no media queries. The layout always sits in one flex row:
  - `.textZone` with `min-width: 40%` (line 14)
  - `.mapContainer` with `width: 53%` (line 379)
  - `.contactContainer`, absolutely positioned at `right: 2em; top: 2em` with `z-index: 9999` (lines 282-289)
- **What happens on a phone:**
  - The form and the map get squeezed into the same row.
  - The contact card covers the map.
  - `.inputWrapper` keeps email and phone side by side.
  - Leaflet's `height: 100%` has no definite height once the layout stacks.
- **This blocks turning off the Contact maintenance flag.**
- **Fix:**
  - Mobile first: one column with form, then the card (static, not absolute), then the map with a definite height (`min-height` or `aspect-ratio`).
  - Switch to the row layout from a desktop breakpoint mixin (M8).

### H6. `yarn lint` fails: 28 errors and 7 warnings `[tooling]`
- **Evidence:**
  - `eslint.config.js:8` ignores only `dist`, so `_old/` is linted too. Most of the errors are there.
  - Errors in `src/`:
    - `App.jsx:1`: `useState` imported and not used.
    - `Home/index.jsx:11,12,15`: `faEnvelope`, `faFile`, `faUser` not used.
    - `NotFound/index.jsx:8`: `faLaptopCode` not used.
    - `Layout/index.jsx:14`: `isLoading` not used.
    - `Layout/index.jsx:64`: `react-hooks/set-state-in-effect`.
    - `UI/Logo/index.jsx:7`: `props` not used.
    - ~~`Contact/index.jsx:89`: `no-undef` (this is H2).~~ Fixed with H2. Lint is now 34 problems (27 errors).
  - Warnings: `exhaustive-deps` at `ComingSoon:49`, `Contact:50`, `Layout:85`.
  - Some unused imports aren't flagged, because `varsIgnorePattern: '^[A-Z_]'` skips names that start with a capital: `Link` at `Home/index.jsx:4`, and `ComingSoon` at `About/index.jsx:2` and `Work/index.jsx:1`.
  - CLAUDE.md requires lint to pass after every change, which is impossible right now. This also blocks adding a lint step to CI (H7).
- **Fix:**
  - Add `'_old'` and `'.wrangler'` to `globalIgnores`.
  - Remove the unused imports.
  - Fix the Layout effect. One option is to drive `showOutlet` from a timer started in the route-change handler, or to key the outlet on `location.key`.

### H7. `deploy.yml` deploys with no quality gate `[ci]`
- **Evidence:** the workflow runs `install`, then `build`, then `wrangler deploy`. There is no lint step.
- **Other gaps:**
  - No workflow runs on push or on pull requests.
  - Broken code (such as H2) reaches production as long as Vite can bundle it.
- **Fix:**
  - Once H6 is fixed, add `yarn lint` before `Build`.
  - Add a `ci.yml` that runs on `pull_request` and `push`, with lint and build.

---

## 🟠 Medium

### Dependencies
Source: `yarn dlx depcheck --ignore-patterns=_old,dist,.wrangler,node_modules`. Each result was then checked with grep across `src/`, `worker/`, `index.html` and SCSS.

| # | Package | Verdict | Evidence / note |
|---|---|---|---|
| M1 | `@emailjs/browser` | **Remove** | No imports. The Worker calls the EmailJS REST API with `fetch` (`worker/api/contact.js:1`). |
| M1 | `resend` | **Remove** | No imports. EmailJS is the provider. |
| M1 | `jquery` | **Remove** | No imports. |
| M1 | `loaders.css` | **Remove** | No imports. Loader styles are hand-written in `UI/Loader/index.scss`. |
| M1 | `font-awesome` (v4, deprecated) | **Remove** | No imports. The app uses `@fortawesome/*` v7 SVG icons. |
| M1 | `@fortawesome/fontawesome-free` | **Remove** | This is the webfont and CSS kit, and nothing imports it. The SVG packages cover all the icons used. |
| M1 | `@fortawesome/free-regular-svg-icons` | **Remove** | No `far` or regular icons are imported. |
| M2 | `@types/react`, `@types/react-dom` | Optional | The project has no TypeScript. They only help editor IntelliSense. Remove both or keep both. |
| — | `wrangler` | **Keep** (false positive) | Used by the CLI, by `wrangler.jsonc` `$schema`, and by CI. |
| — | `@fortawesome/fontawesome-svg-core` | **Keep** | Peer dependency of `react-fontawesome`. |
| — | `animate.css` | **Keep** | Pulled in by `@import 'animate.css'` in `src/App.scss:1`. Sass `@import` is deprecated, so move to `@use`. |
| M3 | `sass` | Move | It's a build tool, so it belongs in `devDependencies`. |
| M4 | `@turf/turf` | Consider removing | It's the whole Turf suite, used once at runtime to intersect Ontario with a fixed circle (`UI/Map/index.jsx:28-47`). The inputs are static, so precompute the GeoJSON once and import it. That drops Turf, and probably most of `canada.json` (140 KB), from the bundle. |
| M5 | Leaflet CSS | De-duplicate | It's loaded twice: from the unpkg CDN in `index.html:8-13` and through `import 'leaflet/dist/leaflet.css'` in `src/main.jsx:6`. Drop the CDN link. |
| M6 | `vite` | Review | Pinned to `^8.0.0-beta.13` through `resolutions`. Move to the stable 8.x release if one is out. |

### Responsive and SCSS (all pages)

**M7. `_variables.scss` defines unequal colours under equal-looking names.**
- `$secondary_10`, `$secondary_25` and `$secondary_50` are all `0.5` alpha (`src/_variables.scss:9-11`).
- The Contact map background, which uses `_10`, gets 50%.

**M8. No shared breakpoint mixins exist, though CLAUDE.md requires them.**
- Five different media queries are hard-coded and all are desktop-first (`max-width`):

  | Query | Uses |
  |---|---|
  | `max-width: 800px` | ×7 |
  | `orientation: landscape and max-height: 750px` | ×6 |
  | `max-width: 900px` | Logo |
  | `max-width: 425px` | `index.css` |

- GSAP repeats the breakpoints in JS at `UI/Logo/index.jsx:52-54`.
- **Fix:** add a `src/_breakpoints.scss` partial with `$bp-*` tokens and `@mixin from($bp)` / `@mixin landscape-short`. Then use them everywhere, written mobile-first.

**M9. Most `clamp()` sizes never scale.**
- The middle value subtracts instead of adding, for example `clamp(3.5rem, 3.5vw - 3.5rem, 7rem)`.
- With `html { font-size: 62.5% }`, `3.5vw - 35px` only goes above the `35px` minimum on screens wider than 2000px. So the minimum is always used, and the "fluid" type is fixed in practice.
- There are 17 live cases:
  - `Home/index.scss`: 19, 50, 245, 248, 299, 306, 319, 332
  - `Contact/index.scss`: 20
  - `ComingSoon/index.scss`: 19, 300, 341, 355
  - `NotFound/index.scss`: 19, 229, 269, 283
- **Fix:** `clamp(min, X vw + Y rem, max)`, with values worked out for the real range.

**M10. Home.**
- Home and the Logo switch to mobile at different widths. From 801–900px, Home keeps the desktop layout while the Logo has already gone to absolute and centred (`UI/Logo/index.scss:52`).
- The Logo is a fixed `406px × 609px` (`UI/Logo/index.scss:5-6`). From 901px to about 1200px, it plus the 75px sidebar, the `80%` page width, the `5em` gap and the `min-width: 40%` text squeeze or overflow.
- Vertical spacing is fixed in px: `margin-bottom: 75px` on h1 and `margin: 75px 0` on h2 (`Home/index.scss:23,61`). That's about 225px, which short phones can't fit inside a single slide (see E2).
- `p { font-size: 12px }` at 800px and below (line 256).

**M11. Button labels only show on hover, so touch screens never show them.**
- `.buttonText` stays at `opacity: 0` until `:hover`. This applies to every `.button`, the contact social buttons and the map recenter button.
- On phones the buttons show only an icon, and they have no `aria-label`.
- **Fix:** show the labels by default below the desktop breakpoint, or use `@media (hover: hover)`. Add `aria-label` as well.

**M12. Layout.**
- The decorative `<html><body>` tags are absolutely positioned with px values: `left: 35px`, `font-size: 20px`, `line-height: 35px` (`Layout/index.scss:26-76`).
- On small screens they overlap the page content.
- The `tagThemeRed` and `tagThemeWhite` blocks are copies that differ only in `color`. Repeated three times, that's about 90 lines → one mixin.

**M13. Sidebar.**
- `nav { … }` and `ul { … }` are global selectors at the root of the file (`UI/Sidebar/index.scss:31,114`). They set `position: absolute`, `top: 40%`, `bottom: 20px` and so on.
- Any `<nav>` or `<ul>` that About or Work adds later will inherit them. Scope them under `.navBar`.
- On mobile, the menu opens at `top: 70px` while the header is `55px` tall (`45px` in landscape) (lines 153, 175, 250). That leaves a gap.
- The menu doesn't close after you tap a link, because the NavLinks have no `onClick`.
- The hamburger and close controls are bare `<svg>` elements with `onClick` (`UI/Sidebar/index.jsx:92-115`). Keyboards can't reach them, and screen readers don't announce them.
- `exact` and `activeclassname` are leftover react-router v5 props (`Sidebar/index.jsx:35-58`). They end up as unknown DOM attributes.

**M14. `@font-face` for Helvetica Neue uses an invalid format hint.**
- `format('ttf')` at `src/App.scss:7` should be `format('truetype')`. Browsers skip sources whose hint they don't recognise.
- `$primary_font` therefore falls back on every page.
- `App.scss` also redeclares `$primary` (line 3) instead of using `@use` with the variables, which breaks the CLAUDE.md SCSS rule.

### Duplicated code

| # | What's repeated | Where | Move to |
|---|---|---|---|
| M15 | `useState('textAnimate')` plus a `setTimeout` that switches to `'textAnimateHover'`, with no cleanup | `Home:19-33`, `Contact:21-34`, `NotFound:16-29`, `ComingSoon:15-33` | `src/common/useLetterAnimation.js(delayMs)`, which clears its timeout on unmount |
| M16 | The expanding icon button: `<a className="button" target rel><FontAwesomeIcon/><span className="buttonText">`, used **12 times**. Also its SCSS `.button` block, which appears **6 times**. | JSX: Home, ComingSoon, NotFound, Contact. SCSS: `Home:138`, `Contact:164,234,329`, `ComingSoon:117`, `NotFound`, `Map:74` | `src/components/UI/IconButton/`, plus an `expand-button($w, $w-hover)` mixin in a `_mixins.scss` partial |
| M17 | The resume and CV button pair | Home, ComingSoon, NotFound | `UI/ResumeButtons`, built on IconButton |
| M18 | ComingSoon and NotFound are near-copies: same layout and same JSX structure. Their SCSS differs by about 10 lines, plus ComingSoon's login block (about 220 lines duplicated). | `ComingSoon/*`, `NotFound/*` | `UI/StatusPage`, taking title words, paragraphs and an icon. ComingSoon wraps it and adds the login. |
| M19 | The `<h1>`, `<h2>` and `<p>` code-tag pseudo-elements, written **21 times** | Home ×6, Contact ×4, ComingSoon ×4, NotFound ×4, Layout ×3 | `@mixin code-tag($tag, $size, $color)` |
| M20 | Social URLs (LinkedIn, GitHub, GitLab) hard-coded in two places. `resumeLink` and `portfolioLink` are static values stored in Zustand state. | `Sidebar/index.jsx:65-90`, `Contact/index.jsx:206-232`, `store/ui.jsx:9-12` | `src/config/links.js` constants |
| M21 | Contact validation (required fields, email regex, the same messages) | `Contact/index.jsx:66-85`, `worker/api/contact.js:22-45` | `src/common/validateContact.js`, imported by both. Check that the Worker bundle can import from `src/`. |

**Smaller simplifications:**
- `Layout/index.jsx:24-61`: the `notify` switch has 5 branches that are the same apart from the toast type. It can become `(toast[type] ?? toast)(msg, { onClose })`.
- `services/apiStore.jsx:10-32`: two identical wrappers, each with a `.catch(e => { throw e })` that does nothing. One `post(path, body)` helper would cover both.
- `worker/api/*.js`: `Response.json({ success, msg }, { status, headers: no-store })` is repeated 8 times → a `worker/api/respond.js` helper.

### Worker and API

**M22.** `worker/api/contact.js` error handling: ✅ fixed 2026-12-03 (testing session). `worker/api/contact.test.js` covers each case below.
- ~~The honeypot response uses the key `message`, not `msg`. That breaks the `{ success, msg }` contract.~~ ✅ Fixed: the key is now `msg`.
- ~~The catch reads `e.msg`, but `Error` objects carry `.message`. So upstream 400 errors reach the user as `msg: undefined`.~~ ✅ Fixed: the catch reads `e.message` and falls back to the generic message when it's empty.
- ~~`emailRes.json()` throws on EmailJS's plain-text error bodies, so the 400 and 429 handling never runs.~~ ✅ Fixed: EmailJS answers in JSON or text, so the new `readEmailError` reads the body as text and parses JSON only when it can.
- ✅ Fixed, found while testing: the validation and honeypot responses fell through into the EmailJS `.then` as if they were EmailJS replies.
  - Validation 400s took the error path and lost `msg`, so users saw `{ success: false }` with no message.
  - The honeypot reply was swapped for the normal success response, which hid the `message` bug.
  - EmailJS handling now chains only on `fetch`, in a separate `handleEmailResponse` function.
- ~~A request body that isn't valid JSON returns 500 instead of 400.~~ ✅ Fixed: malformed, empty and non-object bodies get a 400 with a playful `msg`.
- ✅ Changed later the same day:
  - EmailJS 400 details (e.g. "The template ID is invalid") are now only logged. Users see the generic message.
  - Missing `EMAILJS_SERVICE_ID`, `EMAILJS_TEMPLATE_ID` or `EMAILJS_PUBLIC_KEY` now returns 500 without calling EmailJS, and the missing names are logged.

**M23. Personal data in logs.**
- `contact.js:117-119` logs the sender's name, email and subject.
- `wrangler.jsonc` keeps logs and traces at a sampling rate of `1`.
- Either drop these logs or redact them.

**M24. The maintenance gate.**
- `worker/api/maintenance.js:20` compares the password with a plain `===`.
- The endpoint has no rate limit, so the password can be brute-forced.
- The gate itself only runs in the browser: the `portfolioMaintenece` sessionStorage flag can be set by hand, and the gated pages ship in the bundle anyway.
- That's acceptable for a "coming soon" screen, but it shouldn't be relied on to keep anything private.
- **Fix:** add Cloudflare rate limiting on `/api/maintenance/unlock`.

### CI (`deploy.yml` and `.yarnrc.yml`)

**M25.** Any branch can be deployed.
- `workflow_dispatch` lets you pick any ref.
- **Fix:** restrict deployment branches on the `production` environment in the GitHub settings, or add `if: github.ref == 'refs/heads/main'`.

**M26.** There's no `concurrency` group, so two dispatches can race each other.
- **Fix:** `concurrency: { group: production-deploy, cancel-in-progress: false }`.

**M27.** `.yarnrc.yml` turns off Yarn's supply-chain protections, and CI inherits these settings:
- `enableScripts: true`
- `approvedGitRepositories: ["**"]`
- `npmMinimalAgeGate: 0`

Keep the defaults unless a package actually needs one of these changes.

---

## 🟢 Low

### CI
- **L1.** No dependency cache.
  - Move `corepack enable` before `setup-node` and add `cache: yarn`.
- **L2.** Actions are pinned to major tags (`checkout@v7`, `setup-node@v7`, `wrangler-action@v4`).
  - These are the current majors, so they're not out of date.
  - Pinning to commit SHAs, with Dependabot for `github-actions`, guards against a retagged action.
- **L3.** The job has no `timeout-minutes`.
- **L4.** CI uses Node 24 but the project doesn't declare a version: there's no `engines` field and no `.nvmrc`. Local and CI versions can drift apart.
- **L5.** The `wrangler-action` setup is implicit.
  - Set `packageManager: yarn`, and make the Wrangler version match the devDependency.
- **L6.** Nothing checks the site after deploy.
  - For example, a `curl` that expects the 404 JSON from `/api/does-not-exist`.

### Functions missing comments (CLAUDE.md: "every function gets a one-line comment")
**None of the 29 named functions has a comment.** Every one is listed in the appendix.

### Stray or unused assets (about 52 MB in git)
- **L7.** Junk files that are safe to delete:
  - `src/assets/img/abhiramsankar.github.io-main.zip` (**29 MB**)
  - `src/assets/img/work_bg/old/` (**23 MB**, superseded by the PNGs)
  - `src/assets/img/LogoS - Copy.png`
  - `src/assets/img/logo6.svg`
  - `src/assets/react.svg`
  - `public/vite.svg`
- **L8.** `cert_icons/` has `.jpg` and `.png` copies of the same four logos. Keep one format.
- **L9.** These are unused but probably meant for About and Work, so leave them:
  - `assets/data/{myCertificates,myHistory,myWork,skills}.json`
  - `img/{cert,skills,work_bg,work_icons}/`
  - `AboutMe.png`, `ISB.png`, `Ignite.png`, `NITPY.png`

### Invalid or dead CSS
- **L10.** `animation: fadeIn 3s timing-linear 5s both` is invalid (`timing-linear` isn't a timing function), so the browser drops the whole declaration.
  - It appears at `ComingSoon/index.scss:218` and `NotFound/index.scss:218`.
  - Use `linear`.
- **L11.** `padding: auto` at `ComingSoon/index.scss:240` is invalid.
- **L12.** `&span` compiles to `h1span`, which matches nothing.
  - It appears at `ComingSoon:29`, `NotFound:29` and `Contact:30`.
  - The intended selector is `span` or `& span`.
- **L13.** Dead blocks:
  - `Contact/index.scss:228-280` styles `.homeButtons`, which doesn't exist in Contact.
  - `Home/index.scss:277` targets `.button:nth-child(3)`, but only two buttons render.
  - Large commented-out blocks remain: `Home:186-231` and `Home:384-438`, plus the same pattern in ComingSoon and NotFound.
- **L14.** `.homeButtons` declares `gap` twice (`Home:134,137`, `Contact:230,233`).
- **L15.** Hex colours are hard-coded instead of using variables:
  - `#0d1014`, `#1a2028` and `#333f4f` in Sidebar SCSS and JSX `color` props
  - `#7994b5` at `Home:60`
  - `#A10B0B` at `Map/index.jsx:79,81`
  - `#0d1014` at `Layout:81`
  - `'La Belle Aurore'` as a literal instead of `$quaternary_font` (`Home:70,110`)

### Smaller issues
- **L16.** The "BACK TO HOME" `<Link>` on NotFound has `target="_blank"` (`NotFound/index.jsx:67`), so it opens a new tab.
- **L17.** A hidden `50×50px` button sits bottom-right on ComingSoon (`.maintanenceDevToggle`, `ComingSoon/index.scss:223`).
  - Taps in that corner on mobile open the login.
  - It has no `aria-label`.
- **L18.** `AnimatedLetters` only generates stagger delays for indices 1–52 (`UI/AnimatedLetters/index.scss:25`). Longer strings lose the stagger without warning.
- **L19.** `index.html`:
  - The `.ico` favicon is declared as `type="image/svg+xml"` (line 5).
  - The title has a typo: "Porfolio" (line 7).
- **L20.** Spelling mistakes in identifiers and UI text:
  - `lockMaintanence` (`store/ui.jsx:39`)
  - `portfolioMaintenece` (line 44)
  - `isMintenanceUnlocked` (`MaintenanceGate:6`)
  - `maintanenceDevToggle`
  - The user-facing label "Enter **Maintanence** Password" (`ComingSoon/index.jsx:159`)
  - Also, the README still describes Vercel.

---

## Appendix A: raw depcheck output
```
Unused dependencies
* @emailjs/browser
* @fortawesome/fontawesome-free
* @fortawesome/free-regular-svg-icons
* font-awesome
* jquery
* loaders.css
* resend
Unused devDependencies
* @types/react-dom
* wrangler
```

## Appendix B: functions missing a one-line comment

| File | Line | Function |
|---|---|---|
| `src/App.jsx` | 12 | `App` |
| `src/store/ui.jsx` | 21 | `useUIStore` (store factory) |
| `src/store/ui.jsx` | 26 | `setLoading` |
| `src/store/ui.jsx` | 27 | `setNotifyContent` |
| `src/store/ui.jsx` | 28 | `unlockMaintenance` |
| `src/store/ui.jsx` | 39 | `lockMaintanence` |
| `src/services/apiStore.jsx` | 10 | `verifyMaintPwd` |
| `src/services/apiStore.jsx` | 23 | `handleContact` |
| `src/components/About/index.jsx` | 4 | `About` |
| `src/components/Work/index.jsx` | 4 | `Work` |
| `src/components/Home/index.jsx` | 18 | `Home` |
| `src/components/Contact/index.jsx` | 20 | `Contact` |
| `src/components/Contact/index.jsx` | 52 | `handleSubmit` |
| `src/components/ComingSoon/index.jsx` | 14 | `ComingSoon` |
| `src/components/ComingSoon/index.jsx` | 51 | `toggleLogin` |
| `src/components/ComingSoon/index.jsx` | 66 | `handleSubmit` |
| `src/components/NotFound/index.jsx` | 15 | `NotFound` |
| `src/components/Layout/index.jsx` | 11 | `Layout` |
| `src/components/Layout/index.jsx` | 24 | `notify` |
| `src/components/UI/AnimatedLetters/index.jsx` | 3 | `AnimatedLetters` |
| `src/components/UI/Loader/index.jsx` | 5 | `Loader` |
| `src/components/UI/Logo/index.jsx` | 7 | `Logo` |
| `src/components/UI/MaintenanceGate/index.jsx` | 5 | `MaintenanceGate` |
| `src/components/UI/Map/index.jsx` | 23 | `Map` |
| `src/components/UI/Map/index.jsx` | 54 | `handleRecenter` |
| `src/components/UI/Sidebar/index.jsx` | 22 | `Sidebar` |
| `worker/index.js` | 5 | `fetch` (Worker entry) |
| `worker/api/contact.js` | 3 | `handleContact` |
| `worker/api/maintenance.js` | 1 | `maintenanceUnlocked` |

Inline callbacks and `useEffect` bodies are not listed: the Sidebar `onClick`s, the `reachabilityArea` memo and the `partialize` callback. Comment them only if they're pulled out into named functions.
