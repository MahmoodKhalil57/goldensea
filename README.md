Hello

## Delegating work to Claude

Issues created with `.claude/issue-agent/issue.sh`, or with the "Claude task" issue templates,
are picked up by Claude cloud workers. Each worker claims one issue, does the work on a
`claude/issue-<number>` branch, and opens a pull request. Small, well-defined changes run on
haiku; features and multi-file refactors run on opus. See [CLAUDE.md](CLAUDE.md) for details.
