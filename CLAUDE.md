# Golden Sea

## Delegating work to cloud agents

Break work into GitHub issues and hand each one to a Claude cloud worker. Don't do the work
yourself, and don't worry about who picks an issue up: creating the issue with the CLI below
starts a worker that claims it (with a lock, so only one worker ever works on an issue) and opens
a PR that fixes it.

```bash
.claude/issue-agent/issue.sh new --model haiku --title "Add a Getting started section to the README" --body-file task.md
```

- `--model haiku` for small, well-defined changes (docs, copy, config, one-file fixes);
  `--model opus` for features, refactors and anything spanning several files.
- The issue body is all the worker sees: say what to change, why, and how to tell it is done.
  One issue per independent change; workers run in parallel and can't see each other.
- `--base <commit|branch|tag>` is the commit the issue is about **and** the one the worker
  branches from. It defaults to your checked-out `HEAD` (which must be pushed); pass it when you
  are checked out on unrelated code. `--base none` leaves it out, and the worker uses the latest
  `main`. A base on a branch other than `main` makes the worker's PR target that branch.
- The worker always works on branch `claude/issue-<number>`, and every commit message carries
  `(#<number>)`.
- The CLI labels the issue `claude` and `model:<model>-5.5`, then starts the worker.

Canned haiku jobs need no title or body (`--body` adds optional notes):

```bash
.claude/issue-agent/issue.sh new --task format                           # bun run format, then a PR
.claude/issue-agent/issue.sh new --task test-scoped --filters "src/orders" # check + test:scoped <filters>
.claude/issue-agent/issue.sh new --task test-fast                        # check + test:full-fast
.claude/issue-agent/issue.sh new --task test-full                        # check + test:full-complete
```

The test tasks open no PR: the worker posts a pass/fail report on the issue and assigns it to
you (the issue's author). They run at `--base`, so push first or pass `--base`.

**If the CLI prints a line starting with `CLAUDE_SPAWN `** (it does inside a Claude Code cloud
session, where a script can't start sessions), start the worker yourself: call the
`create_session` tool (claude-code-remote) with the `prompt`, `model`, `title`, `source_url`,
`source_revision` and `outcome_branch` fields of the JSON on that line, exactly as given and nothing more. Then carry on;
you don't need to watch the worker. `issue.sh spawn <number>` prints the same line for an existing
issue, e.g. one opened from a GitHub issue template.

Worker instructions live in `.claude/issue-agent/PROMPT.md`; the lock is
`.claude/issue-agent/claim.sh`.
