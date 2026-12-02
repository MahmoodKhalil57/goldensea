# Orchestrating Claude issue workers

Read this when you are the orchestrator: the session that plans work, opens issues and reviews
and merges the workers' PRs. Workers follow `.claude/issue-agent/PROMPT.md` instead.

Break work into GitHub issues and hand each one to a Claude cloud worker. Don't do the work
yourself, and don't worry about who picks an issue up: creating the issue with the CLI below
starts a worker that claims it (with a lock, so only one worker ever works on an issue) and opens
a PR that fixes it.

```bash
.claude/issue-agent/issue.sh new --model haiku --type docs --scope readme \
  --title "Add a Getting started section to the README" \
  --body "New contributors don't know how to run the demo." \
  --accept "README.md has a Getting started section with bun install and bun run mock:dev" \
  --accept "No other file changes" \
  --evidence output --evidence-of "The README's new section, before and after" \
  --test-plan "bun run check" --out-of-scope "Other README sections"
```

- `--model haiku` for small, well-defined changes (docs, copy, config, one-file fixes);
  `--model opus` for features, refactors and anything spanning several files.
- The issue is all the worker sees. `--body` gives the context (what and why), `--type` (`feat fix
  docs style refactor perf test build ci chore`) and at least one `--accept` criterion are
  required; `--scope`, `--test-plan` and `--out-of-scope` keep the worker on target. The worker
  ticks the criteria in its PR. One issue per independent change; workers run in parallel and
  can't see each other.
- Every issue asks for **evidence**, which the worker captures at the base commit (before) and
  on its branch (after) and puts in its PR: `--evidence <kind>` plus one `--evidence-of` per
  thing the reviewer should see (each becomes a checkbox in the issue). Pick the kind that makes
  the change easiest to verify:
  - `screenshots`: UI, layout, copy or RTL changes, e.g.
    `--evidence-of "Supplier edit form, en and ar"`.
  - `video`: interaction, animation or flows with several steps that stills can't show (posted as
    a GIF too).
  - `tests`: logic, hooks, APIs or data with nothing to look at: readable tests, at least one per
    acceptance criterion, that fail before and pass after.
  - `output`: scripts, config, CLI or docs: the same command's output before and after.

  Screenshots and videos go to the `claude/evidence` branch (`.claude/issue-agent/evidence.sh`,
  never merged), taken with `.claude/issue-agent/shoot.ts` against `bun run mock:dev`.

- The worker works in four timed **legs**: implement, test, gather evidence, deploy. It commits
  and pushes in small steps and opens its PR as a **draft** after the first push. At the end of
  each leg it posts a leg report on the PR: start and finish times, plus the commits, test
  results, evidence or preview link. A hidden `<!-- claude-leg:<leg>:<start>:<end> -->` marker
  lets you time the legs. A leg that finds a problem (failing tests, evidence that shows a bug)
  posts a `↩️` report and goes back to implement. Evidence (before at the base, after at HEAD)
  is captured only once the tests pass. The PR is marked ready for review at the end of the
  deploy leg; until then `approve` and `merge-ready` leave it alone.
- After its checks pass, the worker publishes a **live preview** of the PR's mock app on GitHub
  Pages and links it in the PR's Preview section:
  `https://mahmoodkhalil57.github.io/goldensea/previews/pr-<pr>/index.html` (open that exact
  link: the live app's service worker owns the rest of `/goldensea/`). Previews live in
  `previews/` on the `mock-build` branch; closed PRs' previews are dropped on the next one.
  `mock-build` is deployed by a one-job workflow whose source is `.github/pages-deploy.yml` here;
  shippy's `publish.ts` copies it into each build (edit it here, never on `mock-build`). For a
  PR not made by a worker, run `.claude/issue-agent/preview.sh <pr>` from its head commit.
- **Review a worker's PR** with these commands. The worker that opened it does the follow-up
  work and replies on the PR. Merging is always yours, never the worker's:

  ```bash
  .claude/issue-agent/issue.sh approve 11        # approve and squash-merge it if clean, then spawn-ready;
                                                 # if it conflicts: label automerge and ask for an update
  .claude/issue-agent/issue.sh update 11 --automerge   # rebase onto the latest target, resolve conflicts
  .claude/issue-agent/issue.sh comment 11 "Show certifications in the suppliers list too"
  .claude/issue-agent/issue.sh comment 11        # just the unresolved review threads (line comments)
  .claude/issue-agent/issue.sh merge-ready       # merge automerge PRs that are clean and answered
  .claude/issue-agent/issue.sh edit 18 --note "Also show it in the supplier list" \
    --accept "The suppliers list has a Minimum order column"      # update the issue; its worker updates the PR
  ```

  The squash commit on `main` is titled `<PR title> (#<pr>)`, keeps every commit's Why/What/Checked
  body and trailers, and ends with `Closes #<issue>` (`Fixes #<issue>` for `type:fix`), so the
  commit itself links and closes the issue, like the PR's `Fixes #<issue>` does.
  Review threads (line comments under "Files changed") are the merge gate: the worker replies in
  each, resolves the ones it fixed, and leaves questions open for the reviewer; `approve` and
  `merge-ready` won't merge while any is unresolved. (Turn on "Require conversation resolution
  before merging" for `main` so GitHub's merge button agrees.) `update` and `comment` post a
  request comment on the PR. `edit` appends a dated Update section to the issue (the original
  text stays) and asks the issue's worker to apply it: the session behind its PR, or the one
  still working on it; with no worker yet, the next one simply reads the updated issue. **If the CLI prints a line starting
  with `CLAUDE_SEND `**, call the `send_message` tool (claude-code-remote) with its `session_id`
  and `message`, exactly as given. That wakes the same session that worked on the PR, and it
  messages you back when done; then run `issue.sh merge-ready` for `automerge` PRs. If that
  session is gone (`send_message` fails), rerun the command with `--new-session` and start the
  printed `CLAUDE_SPAWN` worker on the PR's branch.

- For a larger piece of work, create an epic and make each issue a sub-issue of it; order them
  with `--blocked-by` (a worker starts only once its blockers are closed):

  ```bash
  .claude/issue-agent/issue.sh epic --title "Supplier late replies" --body "..."   # prints its number, e.g. 12
  .claude/issue-agent/issue.sh new --parent 12 ... --title "Keep totals on late replies"            # 13
  .claude/issue-agent/issue.sh new --parent 12 --blocked-by 13 ... --title "Show late replies in the inbox"
  ```

  After merging a PR that closes a blocker, run `.claude/issue-agent/issue.sh spawn-ready` to start
  the workers it was holding back.

- `--base <commit|branch|tag>` is the commit the issue is about **and** the one the worker
  branches from. It defaults to your checked-out `HEAD` (which must be pushed); pass it when you
  are checked out on unrelated code. `--base none` leaves it out, and the worker uses the latest
  `main`. A base on a branch other than `main` makes the worker's PR target that branch.
- The worker always works on branch `claude/issue-<number>`. Its commits read
  `<type>(<scope>): <summary> (#<number>)` with `Why:`, `What:` and `Checked:` lines and `Refs`,
  `Base` and `Claude-Session` trailers (a `commit-msg` hook enforces this), and its PR fills in
  `.github/pull_request_template.md`, including a review guide for the reviewer. `pr.sh` labels
  the PR (`claude`, `type:*`, `model:*`, `task:*`, `size:xs…xl`) and requests review from
  `.github/claude-reviewers` or the issue's author; when that is the PR's own author, it assigns
  them and adds `needs-review`.
- The CLI labels the issue `claude`, `model:<model>-5.5` and `type:<type>`, then starts the
  worker.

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
