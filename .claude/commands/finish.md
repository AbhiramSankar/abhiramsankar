---
description: Review, verify and log a refactor session before committing
---
Wrap up this session:

1. Use the code-reviewer agent on the current changes. Fix every blocker and should-fix it reports, then run it again until it reports none.
2. Run `yarn lint && yarn test:run && yarn test:e2e && yarn build`. Lint may report only the problems in the baseline recorded in the session log, and no new ones. If anything else fails, stop and show me. Do not edit tests or update snapshots.
3. Follow `.claude/commands/log.md` to update the session log.
4. Show me `git status` and a commit message in the form `refactor: <what>`. Do not commit. I will.