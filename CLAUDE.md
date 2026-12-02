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
- The issue records the commit it was written against: your checked-out `HEAD` by default (it must
  be pushed). If the issue is about other code than what you have checked out, pass
  `--base <commit|branch|tag>`, or `--base none` to leave it out.
- The CLI labels the issue `claude` and `model:<model>-5.5`, then starts the worker.

**If the CLI prints a line starting with `CLAUDE_SPAWN `** (it does inside a Claude Code cloud
session, where a script can't start sessions), start the worker yourself: call the
`create_session` tool (claude-code-remote) with the `prompt`, `model`, `title`, `source_url` and
`source_revision` fields of the JSON on that line, exactly as given and nothing more. Then carry on;
you don't need to watch the worker. `issue.sh spawn <number>` prints the same line for an existing
issue, e.g. one opened from a GitHub issue template.

Worker instructions live in `.claude/issue-agent/PROMPT.md`; the lock is
`.claude/issue-agent/claim.sh`.
