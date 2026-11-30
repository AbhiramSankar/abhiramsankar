# Audit

**Status:** in progress (audit done and triaged; fixes started: H2 is fixed)
**Last updated:** 2026-11-30

## Goal
A read-only audit of the codebase in `docs/audit.md`, grouped by priority. It covers deps, duplication, comments, CI and responsive SCSS. Its findings are then fixed in later sessions, one group at a time.

## Decisions made
- The audit was read-only and made no code changes. That's what was asked for.
- `_old/`, `dist/`, `.wrangler/`, `node_modules/`, `yarn.lock` and `.dev.vars` were excluded from every scan. CLAUDE.md forbids reading them.
- `wrangler` stays even though depcheck flagged it. It's a false positive, because the CLI and CI use it.
- Finding IDs never change. Retired items keep their number and get an "E" entry. This keeps references from the session log and commits valid.
- **E1 (formerly H1):** the committed `.env` holds a retired password and stays tracked as an easter egg. The value is only bait, and the live `CONSTRUCTION_PWD` is different.
- **E1 design:** the decoy goes in a `HONEYPOT_PWD` Worker secret. The Worker checks it before the real password and returns 418 with a joke message. This keeps the value out of source and fails safe.
- **E2 (formerly H4):** `overflow: hidden` on `html`, `body` and `#root` is intentional. A slide system is planned: vertical slides, with horizontal sub-slides inside some of them. The old finding is now a list of requirements for it.

## Files touched
- `docs/audit.md`: new file. Contains 5 High, 27 Medium, 20 Low and 2 Intentional (E1, E2) findings.
- `docs/sessions/audit.md`: this log.
- `src/components/Contact/index.jsx`: you added the `handleContact` import (fixes H2). This wasn't done by Claude.
- `docs/session/_TEMPLATE.md` moved to `docs/sessions/_TEMPLATE.md`: you renamed the folder.

## Open issues
- `yarn lint` fails with 28 errors (H6). `eslint.config.js` doesn't ignore `_old/`, and there are unused imports in `src/`. The CLAUDE.md "lint must pass" rule can't be met until this is fixed.
- CLAUDE.md requires shared breakpoint mixins, but none exist yet (M8).
- `docs/audit.md` doesn't mark H2 as fixed yet.
- E1 is designed but not built. Building it means you have to set `HONEYPOT_PWD` in `.dev.vars` and with `wrangler secret put`. Deploys will fail until it's set.

## Next steps
1. **Quick fixes:**
   - H3: change `to=` to `href=` on the resume and CV links in ComingSoon and NotFound.
   - H6: add `_old` and `.wrangler` to `globalIgnores`, then remove the unused imports.
   - Mark H2 as fixed in the audit.
   - Then run `yarn lint` and `yarn build`.
2. **Breakpoints:** add `src/_breakpoints.scss` with mobile-first mixins (M8). Then fix H5 (Contact layout) and M9 (broken `clamp()` sizes), so that each slide fits `100dvh` (E2).
3. **Shared pieces** (M15–M19): `src/common/useLetterAnimation.js`, `UI/IconButton`, `UI/StatusPage`, and SCSS mixins for the code-tag decorations and expanding buttons.
4. **Unused dependencies (M1):** ask before removing any of the seven.
5. **CI hardening:** H7 (lint step plus a PR workflow), M25–M27 and L1–L6.
6. **Optional:** build the E1 honeypot, following the design in `docs/audit.md` under E1.
