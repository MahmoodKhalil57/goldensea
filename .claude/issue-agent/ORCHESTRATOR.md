# Orchestrating Claude workers

Read this when you are the orchestrator: the session that plans work, opens draft PRs for it and
reviews and merges them. Workers follow `.claude/issue-agent/PROMPT.md` instead.

Break work into tasks and hand each one to a Claude cloud worker. Don't do the work yourself. **The
PR is the task:** `issue.sh new` pushes a branch with an empty start commit, opens a **draft PR**
whose **Task** section holds the spec, and starts a worker that claims it (with a lock, so only one
worker ever works on a PR), builds it and marks it ready for review.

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
- The Task section is all the worker sees. `--body` gives the context (what and why), `--type`
  (`feat fix docs style refactor perf test build ci chore`) and at least one `--accept` criterion
  are required; `--scope`, `--test-plan` and `--out-of-scope` keep the worker on target. The PR is
  titled `<type>(<scope>): <title>` on a branch `claude/<type>-<slug>`, and labelled `claude`,
  `model:*`, `type:*` and `evidence:*`. The worker ticks the Task's criteria and never edits the
  Task otherwise. One PR per independent change; workers run in parallel and can't see each other.
- Every task asks for **evidence**, which the worker captures at the base commit (before) and on
  its branch (after) and puts in the PR: `--evidence <kind>` plus one `--evidence-of` per thing the
  reviewer should see (each becomes a checkbox in the Task). Pick the kind that makes the change
  easiest to verify:
  - `screenshots`: UI, layout, copy or RTL changes, e.g.
    `--evidence-of "Supplier edit form, en and ar"`.
  - `video`: interaction, animation or flows with several steps that stills can't show (posted as
    a GIF too).
  - `tests`: logic, hooks, APIs or data with nothing to look at: readable tests, at least one per
    acceptance criterion, that fail before and pass after.
  - `output`: scripts, config, CLI or docs: the same command's output before and after.

  Screenshots and videos go to the `claude/evidence` branch (`.claude/issue-agent/evidence.sh`,
  never merged), taken with `.claude/issue-agent/shoot.ts` from the deployed previews (below).

- The worker works in four timed **legs**: implement, test, deploy, gather evidence. It commits
  and pushes in small steps to the draft PR. At the end of each leg it posts a leg report on the
  PR: start and finish times, plus the commits, test results, preview links or evidence. A hidden
  `<!-- claude-leg:<leg>:<start>:<end> -->` marker lets you time the legs. A leg that finds a
  problem (failing tests, evidence that shows a bug) posts a `↩️` report and goes back to
  implement. The PR is marked ready for review at the end of the evidence leg; until then
  `approve` and `merge-ready` leave it alone.
- Once its tests pass, the worker **deploys** before gathering evidence, so screenshots and
  videos come from production builds on GitHub Pages, not the dev server it tested on:
  - its HEAD as a **live preview**, linked in the PR's Preview section:
    `https://mahmoodkhalil57.github.io/goldensea/previews/pr-<pr>/index.html` ("after"; open
    that exact link: the live app's service worker owns the rest of `/goldensea/`);
  - the base commit as `previews/base-<sha12>/` ("before"), built once per base commit and shared
    by every PR on it.

  `approve` and `merge-ready` run `issue.sh prune-previews` after merging; run it yourself after
  closing a PR without merging. It builds nothing, pushes nothing when nothing is stale, and the
  deploy it starts retires closed PRs' `preview-pr-<n>` deployments (every Pages run does that).
  If a Pages run fails it starts a fresh one; a preview that never goes live is reported as
  `⚠️ No preview`, never linked, and the evidence then comes from the dev server. Previews live in
  `previews/` on the `mock-build` branch; closed PRs' previews, and base previews no open PR uses,
  are dropped on the next publish. `mock-build` is deployed by a one-job workflow whose source is
  `.github/pages-deploy.yml` here; shippy's `publish.ts` copies it into each build (edit it here,
  never on `mock-build`). For a PR not made by a worker, run `.claude/issue-agent/preview.sh <pr>`
  from its head commit.

## Issues

Issues are for what isn't a task yet:

- **Reports from outsiders**, or anything filed from the issue templates. Triage it, then turn it
  into a draft PR that fixes it:

  ```bash
  .claude/issue-agent/issue.sh adopt 31                    # everything from the issue
  .claude/issue-agent/issue.sh adopt 31 --model opus --type fix --accept "..." \
    --evidence tests --evidence-of "..."                   # fill in what it lacks
  ```

  The Task section starts with the issue's text, the PR body says `Fixes #31`, and the issue gets
  a comment linking the PR and the `claude-adopted` label. Title, model, type, scope, criteria and
  evidence come from the issue (its labels or template sections) unless you pass them.

- **Epics**, which list their PRs (`--parent`; see below).
- **Test runs** (`--task test-*`), which report on an issue: no PR.

## Reviewing a PR

The worker that built it does the follow-up work and replies on the PR. Merging is always yours,
never the worker's:

```bash
.claude/issue-agent/issue.sh approve 11        # approve and squash-merge it if clean, then spawn-ready;
                                               # if it conflicts: label automerge and ask for an update
.claude/issue-agent/issue.sh update 11 --automerge   # rebase onto the latest target, resolve conflicts
.claude/issue-agent/issue.sh comment 11 "Show certifications in the suppliers list too"
.claude/issue-agent/issue.sh comment 11        # just the unresolved review threads (line comments)
.claude/issue-agent/issue.sh merge-ready       # merge automerge PRs that are clean and answered
.claude/issue-agent/issue.sh prune-previews    # drop closed PRs' previews and retire their deployments
.claude/issue-agent/issue.sh edit 11 --note "Also show it in the supplier list" \
  --accept "The suppliers list has a Minimum order column"      # change the Task; the worker follows
```

- The squash commit on `main` is titled `<PR title> (#<pr>)` and keeps every commit's
  Why/What/Checked body and trailers (not the empty start commit's). For an adopted issue it ends
  with `Closes #<issue>` (`Fixes #<issue>` for `type:fix`), so the commit itself links and closes
  the issue, like the PR's `Fixes #<issue>` does.
- Review threads (line comments under "Files changed") are the merge gate: the worker replies in
  each, resolves the ones it fixed, and leaves questions open for the reviewer; `approve` and
  `merge-ready` won't merge while any is unresolved. (Turn on "Require conversation resolution
  before merging" for `main` so GitHub's merge button agrees.)
- `update`, `comment` and `edit` post a request comment on the PR. `edit` adds a dated Update to
  the Task section (the original text stays; `--title` also retitles the PR) and, if a worker has
  started, asks it to apply it, mid-legs or after.
- **If the CLI prints a line starting with `CLAUDE_SEND `**, call the `send_message` tool
  (claude-code-remote) with its `session_id` and `message`, exactly as given. That wakes the same
  session that built the PR, and it messages you back when done; then run `issue.sh merge-ready`
  for `automerge` PRs. If that session is gone (`send_message` fails), rerun the command with
  `--new-session` and start the printed `CLAUDE_SPAWN` worker on the PR's branch.

## Larger work

Create an epic issue and list each PR in it with `--parent`; order them with `--blocked-by` (a
worker starts only once its blockers are merged or closed):

```bash
.claude/issue-agent/issue.sh epic --title "Supplier late replies" --body "..."   # prints its number, e.g. 12
.claude/issue-agent/issue.sh new --parent 12 ... --title "Keep totals on late replies"            # PR 13
.claude/issue-agent/issue.sh new --parent 12 --blocked-by 13 ... --title "Show late replies in the inbox"
```

The epic's body gets a `### PRs` checklist where GitHub shows each PR's state. A blocked PR is
still opened as a draft, so it can be read and edited; after merging a blocker, run
`.claude/issue-agent/issue.sh spawn-ready` to start the workers it was holding back.

## Base commit and branches

- `--base <commit|branch|tag>` is the commit the task is about **and** the one the PR's branch
  starts from. It defaults to your checked-out `HEAD` (which must be pushed); pass it when you are
  checked out on unrelated code. `--base none` uses the latest `main`. A base on a branch other
  than `main` makes the PR target that branch.
- Worker commits read `<type>(<scope>): <summary> (#<pr>)` with `Why:`, `What:` and `Checked:`
  lines and `Refs`, `Base` and `Claude-Session` trailers (a `commit-msg` hook enforces this). The
  PR body follows `.github/pull_request_template.md`, including a review guide for the reviewer.
  `pr.sh` adds a `size:xs…xl` label and requests review from `.github/claude-reviewers`, or
  assigns the PR's author and adds `needs-review`.
- Older PRs on `claude/issue-<n>` branches (from before PRs were the task) still work with
  `approve`, `update`, `comment` and `merge-ready`; their spec is issue `#<n>`.

## Canned haiku jobs

They need no title or body (`--body` adds optional notes):

```bash
.claude/issue-agent/issue.sh new --task format                           # bun run format, as a PR
.claude/issue-agent/issue.sh new --task test-scoped --filters "src/orders" # check + test:scoped <filters>
.claude/issue-agent/issue.sh new --task test-fast                        # check + test:full-fast
.claude/issue-agent/issue.sh new --task test-full                        # check + test:full-complete
```

The test tasks open an issue, not a PR: the worker posts a pass/fail report on it and assigns it
to you (its author). They run at `--base`, so push first or pass `--base`.

## Starting workers

**If the CLI prints a line starting with `CLAUDE_SPAWN `** (it does inside a Claude Code cloud
session, where a script can't start sessions), start the worker yourself: call the
`create_session` tool (claude-code-remote) with the `prompt`, `model`, `title`, `source_url`,
`source_revision` and `outcome_branch` fields of the JSON on that line, exactly as given and
nothing more. Then carry on; you don't need to watch the worker. `issue.sh spawn <pr>` prints the
same line for an existing draft PR (or test issue), e.g. after a worker gave up and released it.

Worker instructions live in `.claude/issue-agent/PROMPT.md`; the lock is
`.claude/issue-agent/claim.sh`.
