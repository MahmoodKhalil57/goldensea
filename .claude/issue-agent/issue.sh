#!/usr/bin/env bash
# Claude task CLI: open a draft PR for a task and start a cloud worker session that builds it.
#
# The PR is the task. `new` pushes a branch with an empty start commit on the base, opens a draft
# PR whose Task section (between <!-- spec:start --> and <!-- spec:end -->) holds the spec, and
# starts a worker that implements it in timed legs (implement, test, evidence, deploy) and marks it
# ready for review. Issues are for what isn't ready to build: reports from outsiders (turn one
# into a PR with `adopt`), epics, and test runs (`--task test-*`, which report on an issue).
#
#   issue.sh new --model haiku|opus --title "..." --type TYPE --accept "criterion" [--accept ...]
#                --evidence KIND --evidence-of "what to show" [--evidence-of ...]
#                [--scope AREA] [--test-plan "..."] [--out-of-scope "..."]
#                [--body "..." | --body-file FILE | stdin]   context: what and why
#                [--base REF|none]   commit the task is about and the branch starts from
#                                    (default: your checked-out HEAD; none = latest main)
#                [--parent N]        list the PR in epic issue #N
#                [--blocked-by N]    repeatable; the worker starts only once #N (a PR or an
#                                    issue) is merged or closed
#   issue.sh adopt <issue> [any `new` option]
#                                    turn an issue (e.g. an outsider's, or one from a template)
#                                    into a draft PR that fixes it; title, context, model, type,
#                                    criteria and evidence come from the issue unless given
#   issue.sh new --task format [--base REF|none] [--body "notes"]     canned haiku PR
#   issue.sh new --task test-scoped|test-fast|test-full [--filters "..."] [--base REF|none]
#                [--blocked-by N] [--body "notes"]
#                                    canned haiku test run: an issue with a pass/fail report, no PR;
#                                    --filters is required for test-scoped
#   issue.sh epic --title "..." [--body "..."]   issue that lists its PRs; no worker
#   issue.sh spawn <pr|issue>        start a worker for a draft PR or a test-task issue
#   issue.sh spawn-ready             start workers for every open `claude` draft PR and test-task
#                                    issue that is unblocked, unassigned and not being worked on
#
# Reviewing a worker's PR (the worker that built it does the follow-up work):
#   issue.sh approve <pr> [--method squash|merge|rebase]
#                                    approve (or label `approved` where GitHub won't let you
#                                    approve your own PR), merge it if it is clean, then start
#                                    workers it unblocked; if it conflicts or is behind its
#                                    target, label it `automerge` and ask for an update instead
#   issue.sh update <pr> [--automerge] [--new-session]
#                                    ask the PR's worker to rebase onto the latest target, resolve
#                                    conflicts, rerun the checks and push; --automerge merges it
#                                    once that is done (via merge-ready)
#   issue.sh comment <pr> ["feedback"] [--new-session]   (or --body-file FILE)
#                                    ask the PR's worker to act on the feedback and on every
#                                    unresolved review thread (line comments under "Files
#                                    changed"), reply, and resolve the threads it fixed; with no
#                                    feedback, just the threads
#   issue.sh edit <pr> [--title "..."] [--note "what changed"] [--accept "..."]...
#                [--evidence-of "..."]... [--out-of-scope "..."] [--new-session]
#                                    add a dated Update to the PR's Task section (original kept)
#                                    and have its worker apply it
#   issue.sh merge-ready [--method ...]
#                                    merge every open `automerge` PR that is clean, has no
#                                    unanswered request and no unresolved review thread, then run
#                                    spawn-ready
#   issue.sh prune-previews          drop the Pages previews of closed PRs (and base previews no
#                                    open PR uses) and retire their deployments; no build, and no
#                                    commit when nothing is stale. approve and merge-ready run it
#                                    after merging
#
# TYPE is one of feat fix docs style refactor perf test build ci chore; it becomes a type:TYPE
# label and the type of the PR title and the worker's commits.
#
# KIND is the proof the worker attaches to its PR, before (base commit) and after (its branch):
#   screenshots  the same screens, same size, before and after (UI, layout, copy, RTL)
#   video        a recording of the flow before and after, when stills can't show it
#                (interaction, animation, several steps); also posted as a GIF
#   tests        readable tests, one or more per criterion, that fail before and pass after
#                (logic, hooks, APIs, data with nothing to look at)
#   output       command, API or log output before and after (scripts, config, CLI, docs)
# Each --evidence-of names one thing the reviewer should see, e.g. "supplier edit form, en and ar".
#
# Starting a worker (after new, adopt, spawn), chosen by where this runs:
#   - inside a Claude Code cloud session ($CLAUDE_CODE_REMOTE=true): print one line
#       CLAUDE_SPAWN {"prompt":...,"model":...,"title":...,"source_url":...,"source_revision":"main",
#                     "outcome_branch":"<the PR's branch>"}
#     and the agent passes those fields to its create_session tool (see ORCHESTRATOR.md);
#   - elsewhere, with the claude CLI signed in to claude.ai and a terminal: run `claude --cloud`;
#   - set CLAUDE_ISSUE_SPAWN=print to always print, =none to only open the PR or issue.
# The worker claims the PR (or issue) with claim.sh, so starting two workers for one is harmless.
#
# Requests (update, comment, spec) are PR comments marked <!-- claude-request:<kind> -->; the
# worker answers each with <!-- claude-done:<comment id> -->. To reach the worker, inside a cloud
# session the CLI prints one line
#   CLAUDE_SEND {"session_id":"session_...","message":...}
# and the agent passes both fields to its send_message tool (see ORCHESTRATOR.md). The worker is the
# session in the PR's latest Claude-Session commit trailer, or the one holding its claim. If it is
# gone, rerun the command with --new-session to start a fresh worker on the PR's branch instead.
set -euo pipefail
DIR=$(cd "$(dirname "$0")" && pwd)
R=${REPO:-$(git -C "$DIR" remote get-url origin | sed -E 's#^.*github\.com[:/]##; s#\.git$##')}

die() { echo "issue.sh: $*" >&2; exit 2; }
model_id() { case $1 in opus|opus-5.5) echo claude-opus-5-5;; haiku|haiku-5.5) echo claude-haiku-5-5;; *) return 1;; esac; }
# Resolve a ref to a commit that is on GitHub, so issue readers and workers can open it.
resolve_base() {
  local sha
  # A branch name means that branch as it is on GitHub now, not a possibly stale local copy.
  { [ "$1" != HEAD ] && sha=$(gh api "repos/$R/branches/$1" --jq .commit.sha 2>/dev/null); } \
    || sha=$(git -C "$DIR" rev-parse --verify -q "$1^{commit}") \
    || sha=$(gh api "repos/$R/commits/$1" --jq .sha 2>/dev/null) \
    || die "--base $1: no such commit, branch or tag"
  gh api "repos/$R/commits/$sha" --silent 2>/dev/null \
    || die "commit ${sha:0:12} is not on GitHub: push it, or pass --base <pushed ref> (or --base none)"
  echo "$sha"
}
json_str() { local s=${1//\\/\\\\}; s=${s//\"/\\\"}; s=${s//$'\t'/\\t}; printf '%s' "$s"; }
label_of() { case $1 in opus|opus-5.5) echo model:opus-5.5;; haiku|haiku-5.5) echo model:haiku-5.5;; esac; }

TYPES="feat fix docs style refactor perf test build ci chore"
# Blockers are <!-- claude-blocked-by:N --> markers in the body; N (a PR or an issue) blocks
# until it is closed, which for a PR includes merged.
open_blockers() {
  local b out=
  for b in $(gh api "repos/$R/issues/$1" --jq '.body // "" | [scan("claude-blocked-by:([0-9]+)")[0]] | join(" ")'); do
    [ "$(gh api "repos/$R/issues/$b" --jq .state 2>/dev/null)" = closed ] || out+=" #$b"
  done
  echo "${out# }"
}
slug() { # a branch-friendly slug of a title
  tr '[:upper:]' '[:lower:]' <<<"$1" | sed -E 's/[^a-z0-9]+/-/g; s/^-+//; s/-+$//' | cut -c1-40 | sed -E 's/-+$//'
}

# --- PR follow-ups -------------------------------------------------------------------------------
MERGE_METHODS="squash merge rebase"
pr_field() { gh api "repos/$R/pulls/$1" --jq "$2"; }
pr_session() { # the last worker session that committed to the PR
  gh api "repos/$R/pulls/$1/commits?per_page=100" --jq '.[].commit.message' \
    | sed -n 's#^Claude-Session: https://claude.ai/code/\(session_[A-Za-z0-9]*\).*#\1#p' | tail -1
}
# Wait for GitHub to compute mergeability, then print mergeable_state (clean, dirty, behind, ...).
pr_state() {
  local st
  for _ in 1 2 3 4 5 6; do
    st=$(pr_field "$1" .mergeable_state)
    [ "$st" != unknown ] && { echo "$st"; return; }
    sleep 3
  done
  echo unknown
}
threads() { # <pr> [jq filter]: review threads [{resolved, outdated, path, line, comment_ids}]
  # Claude cloud sessions: the proxy's REST endpoint (GraphQL is blocked there). Elsewhere: GraphQL.
  local f=${2:-.}
  gh api "repos/$R/pulls/$1/ccr/review_threads" --jq "$f" 2>/dev/null && return
  gh api graphql -F owner="${R%%/*}" -F name="${R#*/}" -F n="$1" -f query='
    query($owner: String!, $name: String!, $n: Int!) { repository(owner: $owner, name: $name) {
      pullRequest(number: $n) { reviewThreads(first: 100) { nodes {
        isResolved isOutdated path line comments(first: 100) { nodes { databaseId } } } } } } }' \
    --jq "[.data.repository.pullRequest.reviewThreads.nodes[]
           | {resolved: .isResolved, outdated: .isOutdated, path, line,
              comment_ids: [.comments.nodes[].databaseId]}] | $f"
}
open_threads() { threads "$1" '[.[] | select(.resolved | not)] | length'; } # count
pending_requests() { # request comment ids with no done reply
  gh api "repos/$R/issues/$1/comments?per_page=100" --jq '
    [.[] | .body] as $b
    | [.[] | select(.body | test("<!-- claude-request:")) | .id
       | select(. as $id | $b | map(test("<!-- claude-done:\($id) -->")) | any | not)] | join(" ")'
}
merge_pr() { # <pr> <method>
  local pr=$1 method=$2 title msg issue word
  # GitHub's squash style: the PR title plus (#<pr>), so the commit on main links its PR.
  title="$(pr_field "$pr" .title) (#$pr)"
  # The squash commit keeps each commit's Why/What/Checked body and trailers (not the empty
  # start commit's).
  msg=$(gh api "repos/$R/pulls/$pr/commits?per_page=100" --jq '.[].commit.message
    | select(startswith("chore(claude): start ") | not) | split("\n")[1:] | join("\n")')
  # ...and says which issue it closes (an adopted issue's "Fixes #n" in the PR body), so main's
  # history closes and links the issue on its own, not only through the PR.
  issue=$(pr_field "$pr" '.body // "" | capture("(?i)\\b(fix(es|ed)?|close[sd]?|resolve[sd]?) #(?<n>[0-9]+)").n // ""')
  if [ -n "$issue" ]; then
    word=Closes
    [ -z "$(pr_field "$pr" '[.labels[].name | select(. == "type:fix")][0] // ""')" ] || word=Fixes
    msg+=$'\n\n'"$word #$issue"
  fi
  gh api -X PUT "repos/$R/pulls/$pr/merge" -f merge_method="$method" -f commit_title="$title" \
    -f commit_message="$msg" --jq '"merged #'"$pr"' as \(.sha[0:12])"' || return 1
  gh api -X DELETE "repos/$R/issues/$pr/labels/automerge" --silent 2>/dev/null || true
}
claim_session() { # <issue>: the session holding the issue's claim (lowest unreleased claim)
  gh api "repos/$R/issues/$1/comments?per_page=100" --jq '
    [.[] | .body] as $b
    | ([$b[] | capture("claude-release:(?<s>[^ ]+) -->").s]) as $rel
    | [.[] | select(.body | test("claude-claim:"))
           | {id, s: (.body | capture("claude-claim:(?<s>[^ ]+) -->").s)}
           | select(.s as $s | $rel | index($s) | not)]
    | min_by(.id) | .s // "" | sub("^cse_"; "session_")'
}
request() { # <pr> <kind> <comment body> <new-session?>: post a request on the PR and reach the worker
  local pr=$1 kind=$2 text=$3 fresh=$4 id
  id=$(gh api "repos/$R/issues/$pr/comments" -f body="$text"$'\n\n'"<!-- claude-request:$kind -->" --jq .id)
  echo "posted the $kind request on https://github.com/$R/pull/$pr (comment $id)"
  reach "$pr" "$id" "$kind" "$fresh"
}
reach() { # <pr> <comment id> <kind> <new-session?>: wake the PR's worker for a request
  local pr=$1 id=$2 kind=$3 fresh=$4 sid me msg prompt ref
  me=${CLAUDE_CODE_REMOTE_SESSION_ID:+session_${CLAUDE_CODE_REMOTE_SESSION_ID#cse_}}
  msg="Follow-up request on PR #$pr: handle comment $id as .claude/issue-agent/PROMPT.md says under \"Follow-up requests\" (read it from origin/main)."
  [ -z "$me" ] || msg+=" When it is done, send a one-line message to session $me saying so."
  if [ "$fresh" = 1 ]; then
    ref=$(pr_field "$pr" .head.ref)
    prompt="Continue PR #$pr in $R on its branch $ref: read .claude/issue-agent/PROMPT.md from origin/main and follow \"Follow-up requests\" for comment $id. If that file is missing, stop without making changes."
    [ -z "$me" ] || prompt+=" When it is done, send a one-line message to session $me saying so."
    printf 'CLAUDE_SPAWN {"prompt":"%s","model":"%s","title":"%s","source_url":"https://github.com/%s","source_revision":"%s","outcome_branch":"%s"}\n' \
      "$(json_str "$prompt")" "$(model_id "$(gh api "repos/$R/issues/$pr" --jq '[.labels[].name | select(startswith("model:")) | ltrimstr("model:")][0] // "haiku-5.5"')")" \
      "$(json_str "#$pr follow-up: $kind")" "$R" "$ref" "$ref"
    return
  fi
  # The worker that last committed to the PR, or the one holding its claim.
  sid=$(pr_session "$pr"); [ -n "$sid" ] || sid=$(claim_session "$pr")
  [ -n "$sid" ] || die "no worker session found for PR #$pr: rerun with --new-session"
  if [ "${CLAUDE_CODE_REMOTE:-}" = true ] || [ "${CLAUDE_ISSUE_SPAWN:-}" = print ]; then
    printf 'CLAUDE_SEND {"session_id":"%s","message":"%s"}\n' "$sid" "$(json_str "$msg")"
  else
    echo "tell the worker: open https://claude.ai/code/$sid and paste:"
    echo "  $msg"
    echo "(or rerun with --new-session to start a fresh worker on the branch)"
  fi
}

spawn() { # <pr or test-task issue>
  local n=$1 state model title prompt mode blockers kind ref branch=
  blockers=$(open_blockers "$n")
  if [ -n "$blockers" ]; then
    echo "#$n waits on $blockers: run \`issue.sh spawn-ready\` once they are merged or closed"
    return 0
  fi
  # One call, fields split on tabs; gh's built-in --jq, so no separate jq install is needed.
  IFS=$'\t' read -r state model title kind < <(gh api "repos/$R/issues/$n" --jq \
    '[.state, ([.labels[].name | select(startswith("model:")) | ltrimstr("model:")][0] // "haiku-5.5"), .title,
      (if .pull_request then "pr" elif ([.labels[].name | select(startswith("task:test-"))] | length) > 0 then "test" else "issue" end)] | @tsv') \
    || die "can't read #$n"
  [ "$state" = open ] || die "#$n is not open"
  model=$(model_id "$model") || die "#$n has an unknown model label"
  case $kind in
    pr)
      ref=$(pr_field "$n" .head.ref); branch=$ref
      prompt="Work on draft PR #$n in $R on its branch $ref. Read .claude/issue-agent/PROMPT.md from the repository root and follow it for PR #$n. If that file is missing, stop without making changes.";;
    test)
      branch="claude/test-$n"
      prompt="Run test-task issue #$n in $R. Read .claude/issue-agent/PROMPT.md from the repository root and follow its Test tasks section for issue #$n. If that file is missing, stop without making changes.";;
    *) die "#$n is an issue, not a draft PR: turn it into one with \`issue.sh adopt $n\`";;
  esac
  title="#$n $title"
  mode=${CLAUDE_ISSUE_SPAWN:-auto}
  if [ "$mode" = auto ]; then
    if [ "${CLAUDE_CODE_REMOTE:-}" = true ]; then mode=print
    elif command -v claude >/dev/null && [ -t 0 ] && [ -t 1 ]; then mode=cli
    else mode=print; fi
  fi
  case $mode in
    none) echo "spawn skipped for #$n (CLAUDE_ISSUE_SPAWN=none)";;
    print)
      # source_revision main: the worker reads main's PROMPT.md, then checks out the PR's branch.
      printf 'CLAUDE_SPAWN {"prompt":"%s","model":"%s","title":"%s","source_url":"https://github.com/%s","source_revision":"main","outcome_branch":"%s"}\n' \
        "$(json_str "$prompt")" "$model" "$(json_str "$title")" "$R" "$branch";;
    cli) claude --cloud "$prompt" --model "$model" --name "$title";;
    *) die "CLAUDE_ISSUE_SPAWN must be auto, print, cli or none";;
  esac
}

cmd=${1:-}; shift || true
case $cmd in
  new | adopt)
    model= title= body= base=HEAD task= filters= type= scope= plan= out= parent= evidence= from=
    accept=() blocked=() shows=()
    if [ "$cmd" = adopt ]; then
      [[ ${1:-} =~ ^[0-9]+$ ]] || die "usage: issue.sh adopt <issue> [new options]"; from=$1; shift
    fi
    while [ $# -gt 0 ]; do
      case $1 in
        --model) model=$2; shift 2;;
        --title) title=$2; shift 2;;
        --body) body=$2; shift 2;;
        --body-file) body=$(cat "$2"); shift 2;;
        --base) base=$2; shift 2;;
        --task) task=$2; shift 2;;
        --filters) filters=$2; shift 2;;
        --type) type=$2; shift 2;;
        --scope) scope=$2; shift 2;;
        --accept) accept+=("$2"); shift 2;;
        --evidence) evidence=$2; shift 2;;
        --evidence-of) shows+=("$2"); shift 2;;
        --test-plan) plan=$2; shift 2;;
        --out-of-scope) out=$2; shift 2;;
        --parent) parent=$2; shift 2;;
        --blocked-by) blocked+=("$2"); shift 2;;
        *) die "unknown option $1";;
      esac
    done
    has() { [[ $body == *"### $1"* ]]; } # the context already has this section (an adopted issue)
    if [ -n "$from" ]; then
      [ -z "$task" ] || die "adopt takes no --task"
      IFS=$'\t' read -r istate ititle imodel itype < <(gh api "repos/$R/issues/$from" --jq \
        '[.state, .title, ([.labels[].name | select(startswith("model:")) | ltrimstr("model:")][0] // ""),
          ([.labels[].name | select(startswith("type:")) | ltrimstr("type:")][0] // "")] | @tsv') || die "no issue #$from"
      [ "$istate" = open ] || die "issue #$from is not open"
      [ -z "$(gh api "repos/$R/issues/$from" --jq '.pull_request // empty | .url')" ] || die "#$from is already a PR"
      title=${title:-${ititle#\[claude\] }}
      model=${model:-${imodel%-5.5}}
      ibody=$(gh api "repos/$R/issues/$from" --jq '.body // ""')
      # A template issue states its type in a "### Type" section.
      [ -n "$type" ] || type=${itype:-$(sed -n '/^### Type$/,/^### /{/^[a-z]\+$/p}' <<<"$ibody" | head -1)}
      [ -n "$scope" ] || scope=$(sed -n '/^### Scope$/,/^### /{/^[a-z0-9._\/-]\+$/p}' <<<"$ibody" | head -1)
      [ -n "$evidence" ] || evidence=$(sed -n '/^### Evidence$/,/^### /{/^\(screenshots\|video\|tests\|output\)/p}' <<<"$ibody" | head -1 | cut -d' ' -f1)
      # Its body is the context; a template's own Base commit section is replaced by our footer.
      ibody=$(sed '/^### Base commit$/,$d' <<<"$ibody")
      body="${body:+$body$'\n\n'}$ibody"
    fi
    if [ -n "$task" ]; then
      # Canned tasks always run on haiku; the title and body come from the task.
      [ -z "$model" ] || [ "$model" = haiku ] || die "--task runs on haiku only"
      model=haiku
      case $task in
        format) title=${title:-"apply bun run format"}; desc="Run \`bun run format\` and commit the result.";;
        test-scoped)
          [[ $filters =~ ^[A-Za-z0-9_./*:@\ -]+$ ]] || die "--filters is required: letters, digits, spaces and . / _ - * : @"
          title=${title:-"[test-scoped] $filters"}
          desc="Run \`bun run check\` and \`bun run test:scoped $filters\`, report here and assign this issue to its author. No PR.";;
        test-fast) title=${title:-"[test-fast] bun run check + test:full-fast"}; desc="Run \`bun run check\` and \`bun run test:full-fast\`, report here and assign this issue to its author. No PR.";;
        test-full) title=${title:-"[test-full] bun run check + test:full-complete"}; desc="Run \`bun run check\` and \`bun run test:full-complete\`, report here and assign this issue to its author. No PR.";;
        *) die "--task must be format, test-scoped, test-fast or test-full";;
      esac
      notes=$body; body=$desc
      [ -z "$type" ] || die "--type is set by --task"
      [ -z "$evidence" ] && [ ${#shows[@]} -eq 0 ] || die "--evidence is set by --task"
      case $task in format) type=style;; *) type=test;; esac
      [ "$task" != test-scoped ] || body+=$'\n\n### Filters\n\n'"$filters"
      [ -z "$notes" ] || body+=$'\n\n### Notes\n\n'"$notes"
      [ "$task" = format ] || [ -z "$parent" ] || die "--parent goes with PRs, not test runs"
    else
      [ -z "$filters" ] || die "--filters only goes with --task test-scoped"
      model_id "$model" >/dev/null || die "--model must be haiku or opus"
      [ -n "$title" ] || die "--title is required"
      [ -n "$body" ] || [ -t 0 ] || body=$(cat)
      [ -n "$body" ] || die "give the context with --body, --body-file or stdin"
      [[ " $TYPES " == *" $type "* ]] || die "--type is required: one of $TYPES"
      [[ -z $scope || $scope =~ ^[a-z0-9._/-]+$ ]] || die "--scope: lowercase letters, digits and . _ / - only"
      [ ${#accept[@]} -gt 0 ] || has "Acceptance criteria" || die "give at least one --accept criterion: how to tell it is done"
      case $evidence in
        screenshots) proof="Screenshots of the same screens at the same size, at the base commit (before) and on the branch (after).";;
        video) proof="A recording of the flow at the base commit (before) and on the branch (after), each also as a GIF.";;
        tests) proof="Readable tests, at least one per acceptance criterion, that fail at the base commit and pass on the branch.";;
        output) proof="The output of the same commands or requests at the base commit (before) and on the branch (after).";;
        *) die "--evidence is required: screenshots, video, tests or output (see issue.sh help)";;
      esac
      [ ${#shows[@]} -gt 0 ] || has "What to show" || has "Evidence" || die "give at least one --evidence-of: what the reviewer should see"
      has "Type" || body+=$'\n\n### Type\n\n'"$type"
      [ -z "$scope" ] || has "Scope" || body+=$'\n\n### Scope\n\n'"$scope"
      if [ ${#accept[@]} -gt 0 ]; then
        body+=$'\n\n### Acceptance criteria\n'
        for a in "${accept[@]}"; do body+=$'\n'"- [ ] $a"; done
      fi
      if ! has "Evidence"; then
        body+=$'\n\n### Evidence\n\n'"**$evidence**: $proof"$'\n'
        for e in "${shows[@]}"; do body+=$'\n'"- [ ] $e"; done
      elif [ ${#shows[@]} -gt 0 ]; then
        body+=$'\n\n### Also show\n'
        for e in "${shows[@]}"; do body+=$'\n'"- [ ] $e"; done
      fi
      [ -z "$plan" ] || body+=$'\n\n### Test plan\n\n'"$plan"
      [ -z "$out" ] || body+=$'\n\n### Out of scope\n\n'"$out"
    fi
    for b in ${parent:+"$parent"} "${blocked[@]}"; do
      [[ $b =~ ^[0-9]+$ ]] || die "--parent and --blocked-by take PR or issue numbers"
    done
    for b in "${blocked[@]}"; do body+=$'\n\n'"Blocked by #$b"$'\n'"<!-- claude-blocked-by:$b -->"; done
    [ -z "$parent" ] || body+=$'\n\n'"Part of #$parent"
    target=main
    [ "$base" != none ] || base=main
    sha=$(resolve_base "$base")
    if [ "$base" = HEAD ]; then
      base=$(git -C "$DIR" rev-parse --abbrev-ref HEAD)
      git -C "$DIR" diff --quiet HEAD 2>/dev/null \
        || echo "issue.sh: note: uncommitted changes are not part of base commit ${sha:0:12}" >&2
    fi
    body+=$'\n\n---\n'"Base commit: [\`${sha:0:12}\`](https://github.com/$R/commit/$sha) (\`$base\`)"$'\n'"<!-- claude-base:$sha -->"
    # A base on a pushed branch other than main: the PR targets that branch.
    if [ "$base" != main ] && gh api "repos/$R/branches/$base" --silent 2>/dev/null; then
      body+=$'\n'"<!-- claude-base-branch:$base -->"; target=$base
    fi
    labels=(-f 'labels[]=claude' -f "labels[]=$(label_of "$model")" -f "labels[]=type:$type")
    [ -z "$task" ] || labels+=(-f "labels[]=task:$task")
    [ -z "$evidence" ] || labels+=(-f "labels[]=evidence:$evidence")

    if [[ $task == test-* ]]; then # a test run reports on an issue: no branch, no PR
      n=$(gh api "repos/$R/issues" -f title="$title" -f body="$body" "${labels[@]}" --jq .number)
      echo "created https://github.com/$R/issues/$n"
      spawn "$n"; exit
    fi

    # The PR: a branch with an empty start commit on the base, and a draft PR whose Task section
    # is the spec, inside the PR template.
    branch="claude/$type-$(slug "$title")"
    i=1; b0=$branch
    while gh api "repos/$R/branches/$branch" --silent 2>/dev/null; do i=$((i + 1)); branch="$b0-$i"; done
    git -C "$DIR" cat-file -e "$sha^{commit}" 2>/dev/null || git -C "$DIR" fetch -q origin "$sha" \
      || die "can't fetch base commit ${sha:0:12}"
    start=$(git -C "$DIR" -c user.name="${GIT_AUTHOR_NAME:-Claude}" -c user.email="${GIT_AUTHOR_EMAIL:-noreply@anthropic.com}" \
      commit-tree "$sha^{tree}" -p "$sha" -m "chore(claude): start $title" \
      -m "Empty commit that lets issue.sh open the draft PR before any work exists; the squash merge drops it.")
    for try in 1 2 3 4; do
      git -C "$DIR" push -q origin "$start:refs/heads/$branch" && break
      [ "$try" = 4 ] && die "could not push $branch"
      sleep $((try * 2))
    done
    tpl=$(cat "$DIR/../../.github/pull_request_template.md" 2>/dev/null || git -C "$DIR" show "origin/main:.github/pull_request_template.md")
    [[ $tpl == *"<!-- spec:start -->"*"<!-- spec:end -->"* ]] || die ".github/pull_request_template.md has no spec markers"
    spec="<!-- spec:start -->"$'\n'"## Task"$'\n\n'"$body"$'\n'"<!-- spec:end -->"
    prbody="${tpl%%<!-- spec:start -->*}$spec${tpl#*<!-- spec:end -->}"
    fixes="<!-- Fixes #<issue>, when this PR comes from an issue. -->"
    if [ -n "$from" ]; then prbody=${prbody/"$fixes"/"Fixes #$from"}
    else prbody=${prbody/"$fixes"$'\n\n'/}; fi
    prtitle="$type${scope:+($scope)}: $title"
    n=$(gh api "repos/$R/pulls" -f title="$prtitle" -f head="$branch" -f base="$target" \
          -f body="$prbody" -F draft=true --jq .number) || die "could not open the PR (branch $branch is pushed)"
    gh api "repos/$R/issues/$n/labels" "${labels[@]}" --silent
    echo "opened draft PR https://github.com/$R/pull/$n ($branch)"
    if [ -n "$from" ]; then
      gh api "repos/$R/issues/$from/comments" -f body="🛠️ Draft PR #$n will fix this." --silent
      gh api "repos/$R/issues/$from/labels" -f 'labels[]=claude-adopted' --silent
    fi
    if [ -n "$parent" ]; then # list it in the epic, where GitHub shows each PR's state
      ebody=$(gh api "repos/$R/issues/$parent" --jq '.body // ""')
      [[ $ebody == *"### PRs"* ]] || ebody+=$'\n\n### PRs\n'
      gh api -X PATCH "repos/$R/issues/$parent" -f body="$ebody"$'\n'"- [ ] #$n" --silent \
        && echo "  listed in epic #$parent" || echo "issue.sh: could not list #$n in #$parent" >&2
    fi
    spawn "$n";;
  epic)
    title= body=
    while [ $# -gt 0 ]; do
      case $1 in
        --title) title=$2; shift 2;;
        --body) body=$2; shift 2;;
        --body-file) body=$(cat "$2"); shift 2;;
        *) die "unknown option $1";;
      esac
    done
    [ -n "$title" ] || die "--title is required"
    n=$(gh api "repos/$R/issues" -f title="$title" -f body="${body:-Tracks its PRs.}" \
          -f 'labels[]=epic' --jq .number)
    echo "created epic https://github.com/$R/issues/$n (add PRs with --parent $n)";;
  spawn-ready)
    # Open `claude` draft PRs and test-task issues nobody is on: not claude-working, unassigned
    # (test reports and "nothing to do" results assign the author), and not blocked. Other
    # issues wait for `issue.sh adopt`.
    gh api "repos/$R/issues?labels=claude&state=open&assignee=none&per_page=100" --jq '.[]
      | select([.labels[].name] | (index("claude-working") or index("claude-adopted")) | not)
      | [.number, (if .pull_request then "pr" elif ([.labels[].name | select(startswith("task:test-"))] | length) > 0 then "test" else "issue" end)] | @tsv' \
    | while IFS=$'\t' read -r n kind; do
        if [ "$kind" = issue ]; then echo "#$n is an issue: turn it into a PR with \`issue.sh adopt $n\`"
        elif [ "$kind" = pr ] && [ "$(pr_field "$n" .draft)" != true ]; then continue
        else spawn "$n"; fi
      done;;
  edit)
    n= title= note= scope_out= fresh=
    adds=() shows=()
    while [ $# -gt 0 ]; do
      case $1 in
        --title) title=$2; shift 2;;
        --note) note=$2; shift 2;;
        --accept) adds+=("$2"); shift 2;;
        --evidence-of) shows+=("$2"); shift 2;;
        --out-of-scope) scope_out=$2; shift 2;;
        --new-session) fresh=1; shift;;
        [0-9]*) [ -z "$n" ] && [[ $1 =~ ^[0-9]+$ ]] || die "one PR number"; n=$1; shift;;
        *) die "unknown option $1";;
      esac
    done
    [ -n "$n" ] || die "usage: issue.sh edit <pr> [--title ...] [--note ...] [--accept ...] [--evidence-of ...]"
    [ -n "$title$note$scope_out" ] || [ ${#adds[@]} -gt 0 ] || [ ${#shows[@]} -gt 0 ] || die "nothing to change"
    [ "$(pr_field "$n" .state 2>/dev/null)" = open ] || die "#$n is not an open PR (edit an issue on GitHub, or adopt it first)"
    update="### Update $(date -u +%Y-%m-%d)"
    [ -z "$title" ] || update+=$'\n\n'"Retitled: $title"
    [ -z "$note" ] || update+=$'\n\n'"$note"
    if [ ${#adds[@]} -gt 0 ]; then
      update+=$'\n\n'"Added acceptance criteria:"$'\n'
      for a in "${adds[@]}"; do update+=$'\n'"- [ ] $a"; done
    fi
    if [ ${#shows[@]} -gt 0 ]; then
      update+=$'\n\n'"Added evidence:"$'\n'
      for e in "${shows[@]}"; do update+=$'\n'"- [ ] $e"; done
    fi
    [ -z "$scope_out" ] || update+=$'\n\n'"Also out of scope: $scope_out"
    body=$(pr_field "$n" '.body // ""')
    [[ $body == *"<!-- spec:end -->"* ]] || die "PR #$n has no Task section (<!-- spec:start/end -->)"
    # Inside the Task section, before its base-commit footer.
    foot=$'\n---\nBase commit:'; spec=${body%%<!-- spec:end -->*}
    if [[ $spec == *"$foot"* ]]; then body="${spec%%"$foot"*}"$'\n\n'"$update"$'\n'"$foot${spec#*"$foot"}<!-- spec:end -->${body#*<!-- spec:end -->}"
    else body="$spec$update"$'\n'"<!-- spec:end -->${body#*<!-- spec:end -->}"; fi
    if [ -n "$title" ]; then # keep the PR title's type(scope): prefix
      old=$(pr_field "$n" .title); prefix=${old%%: *}
      gh api -X PATCH "repos/$R/pulls/$n" -f body="$body" -f title="$prefix: $title" --silent
    else gh api -X PATCH "repos/$R/pulls/$n" -f body="$body" --silent; fi
    echo "updated the Task section of https://github.com/$R/pull/$n"
    if [ "$(pr_field "$n" '[.labels[].name] | index("claude-working") != null')" != true ] && [ -z "$(pr_session "$n")" ]; then
      echo "no worker on #$n yet: the one that picks it up reads the updated Task section"; exit 0
    fi
    request "$n" spec "✏️ **Task updated**: apply the latest Update in the Task section." "$fresh";;
  approve | update | comment | merge-ready)
    method=squash pr= auto= fresh= text=
    while [ $# -gt 0 ]; do
      case $1 in
        --method) method=$2; shift 2;;
        --automerge) auto=1; shift;;
        --new-session) fresh=1; shift;;
        --body-file) text=$(cat "$2"); shift 2;;
        [0-9]*)
          if [ -z "$pr" ] && [[ $1 =~ ^[0-9]+$ ]]; then pr=$1
          elif [ "$cmd" = comment ] && [ -n "$pr" ] && [ -z "$text" ]; then text=$1
          else die "one PR number"; fi
          shift;;
        -*) die "unknown option $1";;
        *) [ "$cmd" = comment ] && [ -z "$text" ] || die "unexpected $1"; text=$1; shift;;
      esac
    done
    [[ " $MERGE_METHODS " == *" $method "* ]] || die "--method is squash, merge or rebase"
    [ "$cmd" = merge-ready ] || [ -n "$pr" ] || die "usage: issue.sh $cmd <pr>"
    [ -z "$pr" ] || [ "$(pr_field "$pr" .state)" = open ] || die "PR #$pr is not open"
    case $cmd in
      approve)
        me=$(gh api user --jq .login)
        if [ "$(pr_field "$pr" .user.login)" = "$me" ]; then
          echo "GitHub won't let $me approve their own PR: labelling it approved instead"
        else
          gh api "repos/$R/pulls/$pr/reviews" -f event=APPROVE -f body="Approved with issue.sh approve." --silent \
            && echo "approved PR #$pr"
        fi
        gh api "repos/$R/issues/$pr/labels" -f 'labels[]=approved' --silent
        gh api -X DELETE "repos/$R/issues/$pr/labels/needs-review" --silent 2>/dev/null || true
        pending=$(pending_requests "$pr")
        open=$(open_threads "$pr")
        st=$(pr_state "$pr")
        if [ -z "$pending" ] && [ "$open" = 0 ] && { [ "$st" = clean ] || [ "$st" = unstable ]; }; then
          merge_pr "$pr" "$method" && { "$0" prune-previews || true; "$0" spawn-ready; }
        else
          gh api "repos/$R/issues/$pr/labels" -f 'labels[]=automerge' --silent
          if [ "$st" = draft ]; then
            echo "PR #$pr is still a draft (its worker is mid-leg): labelled automerge; run \`issue.sh merge-ready\` once it is marked ready for review"
          elif [ -n "$pending" ]; then
            echo "PR #$pr has unanswered requests ($pending): labelled automerge; run \`issue.sh merge-ready\` once the worker is done"
          elif [ "$open" != 0 ]; then
            echo "PR #$pr has $open unresolved review thread(s): asking its worker to address them; it merges with \`issue.sh merge-ready\` after"
            request "$pr" comment "💬 **Review feedback**: address the $open unresolved review thread(s). It merges once they are resolved (\`automerge\`)." "$fresh"
          else
            echo "PR #$pr is $st: asking its worker to update the branch; it merges with \`issue.sh merge-ready\` after"
            base=$(pr_field "$pr" .base.ref)
            request "$pr" update "🔁 **Update the branch**: rebase it onto the latest \`$base\`, resolve any conflicts, rerun the checks and push. It merges once this is answered (\`automerge\`)." "$fresh"
          fi
        fi;;
      update)
        [ -z "$auto" ] || gh api "repos/$R/issues/$pr/labels" -f 'labels[]=automerge' -f 'labels[]=approved' --silent
        base=$(pr_field "$pr" .base.ref)
        request "$pr" update "🔁 **Update the branch**: rebase it onto the latest \`$base\`, resolve any conflicts, rerun the checks and push.${auto:+ It merges once this is answered (\`automerge\`).}" "$fresh";;
      comment)
        open=$(open_threads "$pr")
        [ -n "$text" ] || [ "$open" != 0 ] \
          || die "PR #$pr has no unresolved review threads: give the feedback (issue.sh comment <pr> \"...\")"
        body="💬 **Review feedback**"
        [ -z "$text" ] || body+=$'\n\n'"$text"
        [ "$open" = 0 ] || body+=$'\n\n'"Also address the $open unresolved review thread(s) under Files changed."
        request "$pr" comment "$body" "$fresh";;
      merge-ready)
        merged=
        for p in $(gh api "repos/$R/issues?labels=automerge&state=open&per_page=100" \
                     --jq '.[] | select(.pull_request) | .number'); do
          pending=$(pending_requests "$p")
          open=$(open_threads "$p"); st=$(pr_state "$p")
          if [ "$st" = draft ]; then echo "#$p is still a draft: its worker hasn't finished its legs"
          elif [ -n "$pending" ]; then echo "#$p waits on its worker (requests $pending)"
          elif [ "$open" != 0 ]; then echo "#$p has $open unresolved review thread(s): run \`issue.sh comment $p\`"
          elif [ "$st" != clean ] && [ "$st" != unstable ]; then echo "#$p is $st: run \`issue.sh update $p\`"
          else merge_pr "$p" "$method" && merged=1; fi
        done
        [ -z "$merged" ] || { "$0" prune-previews || true; "$0" spawn-ready; };;
    esac;;
  spawn) [ $# -eq 1 ] || die "usage: issue.sh spawn <pr|issue>"; spawn "$1";;
  prune-previews) (cd "$DIR" && bash ./preview.sh --prune);;
  *) awk 'NR > 1 && /^#/ { sub(/^# ?/, ""); print; next } NR > 1 { exit }' "$0"; exit 2;;
esac
