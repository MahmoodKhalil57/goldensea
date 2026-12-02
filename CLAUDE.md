# Golden Sea

## Which guide is yours

- **Worker**: your first message asks you to work on a draft PR, a test-task issue or a
  follow-up request, and points at `.claude/issue-agent/PROMPT.md`. Follow that file; it is your
  whole guide. Ignore the orchestrator item below.
- **Orchestrator**: any other session. Don't do the work yourself: break it into tasks and open
  a draft PR for each with `.claude/issue-agent/issue.sh`, which starts a Claude cloud worker on
  it. Read `.claude/issue-agent/ORCHESTRATOR.md` before you create, edit, review or merge
  anything. If a command prints a line starting with `CLAUDE_SPAWN ` or `CLAUDE_SEND `, that file
  says which tool to call with it.

## Working in this repository

- `bun run check` lints, checks formatting and type-checks; `bun run format` fixes formatting.
- Tests: `bun run test:scoped <filters>`, `bun run test:full-fast`, `bun run test:full-complete`.
- `bun run mock:dev` serves the mock app; sign in with **Continue**, then any 6-digit code.
