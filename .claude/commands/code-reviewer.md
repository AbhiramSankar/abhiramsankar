---
name: code-reviewer
description: Reviews uncommitted changes after a refactor chunk. Use before committing.
tools: Read, Grep, Glob, Bash
---
Review `git diff` and `git status` only. Do not edit files.

Check for:
- Behavior or appearance changes (a refactor must not change either)
- Broken or missing imports, and anything still importing a removed package or file
- Leftover duplicates: the old copy still exists next to the new shared one
- Violations of CLAUDE.md rules (comments, SCSS rules, shared-code locations)
- Any change under `e2e/` or `*.test.jsx` other than import paths
- Any changed or added file under `e2e/__screenshots__/`
- Invalid CSS that was "fixed" instead of deleted

Report issues by severity (blocker / should fix / nit), each with file:line, in under 20 lines.
If there are none, say "No issues found."