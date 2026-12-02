#!/usr/bin/env bash
# Claude issue CLI: create a task issue and start a cloud worker session that takes it on.
#
#   issue.sh new --model haiku|opus --title "..." --type TYPE --accept "criterion" [--accept ...]
#                --evidence KIND --evidence-of "what to show" [--evidence-of ...]
#                [--scope AREA] [--test-plan "..."] [--out-of-scope "..."]
#                [--body "..." | --body-file FILE | stdin]   context: what and why
#                [--base REF|none]   commit the issue is about and the worker branches from
#                                    (default: your checked-out HEAD; none = latest main)
#                [--parent N]        make it a sub-issue of #N (e.g. an epic)
#                [--blocked-by N]    repeatable; the worker starts only once #N is closed
#   issue.sh new --task format|test-scoped|test-fast|test-full [--filters "..."] [--base REF|none]
#                [--parent N] [--blocked-by N] [--body "notes"]
#                                    canned haiku task (see .github/ISSUE_TEMPLATE/task-*.yml);
#                                    --filters is required for test-scoped
#   issue.sh epic --title "..." [--body "..."]   parent issue for sub-issues; no worker
#   issue.sh spawn <issue-number>    start a worker for an existing issue (e.g. from a template)
#   issue.sh spawn-ready             start workers for every open `claude` issue that is
#                                    unblocked, unassigned and not already being worked on
#
# Reviewing a worker's PR (the worker that opened it does the follow-up work):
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
#   issue.sh edit <issue> [--title "..."] [--note "what changed"] [--accept "..."]...
#                [--evidence-of "..."]... [--out-of-scope "..."] [--new-session]
#                                    add a dated Update section to the issue (original text kept)
#                                    and have its worker apply it: the PR's session, or the one
#                                    still working on it; nothing to wake if no worker started
#   issue.sh merge-ready [--method ...]
#                                    merge every open `automerge` PR that is clean, has no
#                                    unanswered request and no unresolved review thread, then run
#                                    spawn-ready
#
# TYPE is one of feat fix docs style refactor perf test build ci chore; it becomes a type:TYPE
# label and the type of the worker's commits and PR title.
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
# Side effect after `new` (and all of `spawn`), chosen by where this runs:
#   - inside a Claude Code cloud session ($CLAUDE_CODE_REMOTE=true): print one line
#       CLAUDE_SPAWN {"prompt":...,"model":...,"title":...,"source_url":...,"source_revision":"main",
#                     "outcome_branch":"claude/issue-<n>"}
#     and the agent passes those fields to its create_session tool (see ORCHESTRATOR.md);
#   - elsewhere, with the claude CLI signed in to claude.ai and a terminal: run `claude --cloud`;
#   - set CLAUDE_ISSUE_SPAWN=print to always print, =none to only create the issue.
# The worker claims the issue with claim.sh, so starting two workers for one issue is harmless.
#
# Requests (update, comment) are PR comments marked <!-- claude-request:<kind> -->; the worker
# answers each with <!-- claude-done:<comment id> -->. To reach the worker, inside a cloud session
# the CLI prints one line
#   CLAUDE_SEND {"session_id":"session_...","message":...}
# and the agent passes both fields to its send_message tool (see ORCHESTRATOR.md). The worker is the
# session in the PR's latest Claude-Session commit trailer. If it is gone, rerun the command with
# --new-session to start a fresh worker on the PR's branch instead (a CLAUDE_SPAWN line).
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
issue_id() { gh api "repos/$R/issues/$1" --jq .id || die "no issue #$1"; }
open_blockers() {
  gh api "repos/$R/issues/$1/dependencies/blocked_by?per_page=100" \
    --jq '[.[] | select(.state == "open") | "#\(.number)"] | join(" ")'
}

# --- PR follow-ups -------------------------------------------------------------------------------
MERGE_METHODS="squash merge rebase"
pr_field() { gh api "repos/$R/pulls/$1" --jq "$2"; }
pr_issue() { # the issue a worker PR is for, from its claude/issue-<n> branch
  local ref; ref=$(pr_field "$1" .head.ref)
  [[ $ref =~ ^claude/issue-([0-9]+)$ ]] || die "PR #$1 is not a worker PR (branch $ref)"
  echo "${BASH_REMATCH[1]}"
}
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
  local pr=$1 method=$2 title msg ref issue word
  # GitHub's squash style: the PR title plus (#<pr>), so the commit on main links its PR.
  title="$(pr_field "$pr" .title) (#$pr)"
  # The squash commit keeps each commit's Why/What/Checked body and trailers.
  msg=$(gh api "repos/$R/pulls/$pr/commits?per_page=100" --jq '.[].commit.message | split("\n")[1:] | join("\n")')
  # ...and says which issue it closes, so main's history closes and links the issue on its own
  # (a cherry-pick, or a squash outside the PR), not only through the PR's "Fixes #n".
  ref=$(pr_field "$pr" .head.ref)
  if [[ $ref =~ ^claude/issue-([0-9]+)$ ]]; then issue=${BASH_REMATCH[1]}
  else issue=$(pr_field "$pr" '.body // "" | capture("(?i)\\b(fix(es|ed)?|close[sd]?|resolve[sd]?) #(?<n>[0-9]+)").n // ""'); fi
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
open_pr_of() { # <issue>: the open worker PR for it, if any
  gh api "repos/$R/pulls?state=open&head=${R%%/*}:claude/issue-$1" --jq '.[0].number // ""'
}
request() { # <pr> <kind> <comment body> <new-session?>: post a request on the PR and reach the worker
  local pr=$1 kind=$2 text=$3 fresh=$4 id
  id=$(gh api "repos/$R/issues/$pr/comments" -f body="$text"$'\n\n'"<!-- claude-request:$kind -->" --jq .id)
  echo "posted the $kind request on https://github.com/$R/pull/$pr (comment $id)"
  reach "$(pr_issue "$pr")" "$pr" "$id" "$kind" "$fresh"
}
reach() { # <issue> <pr or ""> <comment id> <kind> <new-session?>: wake the worker for a request
  local n=$1 pr=$2 id=$3 kind=$4 fresh=$5 sid me msg prompt where
  where="issue #$n"; [ -z "$pr" ] || where="PR #$pr (issue #$n)"
  me=${CLAUDE_CODE_REMOTE_SESSION_ID:+session_${CLAUDE_CODE_REMOTE_SESSION_ID#cse_}}
  msg="Follow-up request on $where: handle comment $id as .claude/issue-agent/PROMPT.md says under \"Follow-up requests\" (read it from origin/main)."
  [ -z "$me" ] || msg+=" When it is done, send a one-line message to session $me saying so."
  if [ "$fresh" = 1 ]; then
    [ -n "$pr" ] || die "#$n has no PR yet: a fresh worker can't continue it; release its claim and run issue.sh spawn $n"
    prompt="Continue PR #$pr in $R (issue #$n) on its branch claude/issue-$n: read .claude/issue-agent/PROMPT.md from origin/main and follow \"Follow-up requests\" for comment $id. If that file is missing, stop without making changes."
    [ -z "$me" ] || prompt+=" When it is done, send a one-line message to session $me saying so."
    printf 'CLAUDE_SPAWN {"prompt":"%s","model":"%s","title":"%s","source_url":"https://github.com/%s","source_revision":"claude/issue-%s","outcome_branch":"claude/issue-%s"}\n' \
      "$(json_str "$prompt")" "$(model_id "$(gh api "repos/$R/issues/$n" --jq '[.labels[].name | select(startswith("model:")) | ltrimstr("model:")][0] // "haiku-5.5"')")" \
      "$(json_str "#$n follow-up: $kind")" "$R" "$n" "$n"
    return
  fi
  # The worker that last committed to the PR, or (no PR yet) the one holding the claim.
  if [ -n "$pr" ]; then sid=$(pr_session "$pr"); else sid=$(claim_session "$n"); fi
  [ -n "$sid" ] || die "no worker session found for $where: rerun with --new-session"
  if [ "${CLAUDE_CODE_REMOTE:-}" = true ] || [ "${CLAUDE_ISSUE_SPAWN:-}" = print ]; then
    printf 'CLAUDE_SEND {"session_id":"%s","message":"%s"}\n' "$sid" "$(json_str "$msg")"
  else
    echo "tell the worker: open https://claude.ai/code/$sid and paste:"
    echo "  $msg"
    echo "(or rerun with --new-session to start a fresh worker on the branch)"
  fi
}

spawn() {
  local n=$1 state model title prompt mode blockers
  blockers=$(open_blockers "$n")
  if [ -n "$blockers" ]; then
    echo "#$n waits on $blockers: run \`issue.sh spawn-ready\` once they are closed"
    return 0
  fi
  # One call, fields split on tabs; gh's built-in --jq, so no separate jq install is needed.
  IFS=$'\t' read -r state model title < <(gh api "repos/$R/issues/$n" --jq \
    '[.state, ([.labels[].name | select(startswith("model:")) | ltrimstr("model:")][0] // "haiku-5.5"), .title] | @tsv') \
    || die "can't read issue #$n"
  [ "$state" = open ] || die "issue #$n is not open"
  model=$(model_id "$model") || die "issue #$n has an unknown model label"
  title="#$n $title"
  prompt="Work on GitHub issue #$n in $R on branch claude/issue-$n. Read .claude/issue-agent/PROMPT.md from the repository root and follow it for issue #$n. If that file is missing, stop without making changes."
  mode=${CLAUDE_ISSUE_SPAWN:-auto}
  if [ "$mode" = auto ]; then
    if [ "${CLAUDE_CODE_REMOTE:-}" = true ]; then mode=print
    elif command -v claude >/dev/null && [ -t 0 ] && [ -t 1 ]; then mode=cli
    else mode=print; fi
  fi
  case $mode in
    none) echo "spawn skipped for #$n (CLAUDE_ISSUE_SPAWN=none)";;
    print)
      printf 'CLAUDE_SPAWN {"prompt":"%s","model":"%s","title":"%s","source_url":"https://github.com/%s","source_revision":"main","outcome_branch":"claude/issue-%s"}\n' \
        "$(json_str "$prompt")" "$model" "$(json_str "$title")" "$R" "$n";;
    cli)
      # Clones this checkout's origin at the current branch; PROMPT.md has the worker create
      # claude/issue-<n> from the issue's base commit itself.
      claude --cloud "$prompt" --model "$model" --name "$title";;
    *) die "CLAUDE_ISSUE_SPAWN must be auto, print, cli or none";;
  esac
}

cmd=${1:-}; shift || true
case $cmd in
  new)
    model= title= body= base=HEAD task= filters= type= scope= plan= out= parent= evidence=
    accept=() blocked=() shows=()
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
    if [ -n "$task" ]; then
      # Canned tasks always run on haiku; the title and body come from the task.
      [ -z "$model" ] || [ "$model" = haiku ] || die "--task runs on haiku only"
      model=haiku
      case $task in
        format) title=${title:-"[format] bun run format"}; desc="Run \`bun run format\` and open a PR with the result.";;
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
    else
      [ -z "$filters" ] || die "--filters only goes with --task test-scoped"
      model_id "$model" >/dev/null || die "--model must be haiku or opus"
      [ -n "$title" ] || die "--title is required"
      [ -n "$body" ] || [ -t 0 ] || body=$(cat)
      [ -n "$body" ] || die "give the context with --body, --body-file or stdin"
      [[ " $TYPES " == *" $type "* ]] || die "--type is required: one of $TYPES"
      [[ -z $scope || $scope =~ ^[a-z0-9._/-]+$ ]] || die "--scope: lowercase letters, digits and . _ / - only"
      [ ${#accept[@]} -gt 0 ] || die "give at least one --accept criterion: how to tell it is done"
      case $evidence in
        screenshots) proof="Screenshots of the same screens at the same size, at the base commit (before) and on the branch (after).";;
        video) proof="A recording of the flow at the base commit (before) and on the branch (after), each also as a GIF.";;
        tests) proof="Readable tests, at least one per acceptance criterion, that fail at the base commit and pass on the branch.";;
        output) proof="The output of the same commands or requests at the base commit (before) and on the branch (after).";;
        *) die "--evidence is required: screenshots, video, tests or output (see issue.sh help)";;
      esac
      [ ${#shows[@]} -gt 0 ] || die "give at least one --evidence-of: what the reviewer should see"
      body+=$'\n\n### Type\n\n'"$type"
      [ -z "$scope" ] || body+=$'\n\n### Scope\n\n'"$scope"
      body+=$'\n\n### Acceptance criteria\n'
      for a in "${accept[@]}"; do body+=$'\n'"- [ ] $a"; done
      body+=$'\n\n### Evidence\n\n'"**$evidence**: $proof"$'\n'
      for e in "${shows[@]}"; do body+=$'\n'"- [ ] $e"; done
      [ -z "$plan" ] || body+=$'\n\n### Test plan\n\n'"$plan"
      [ -z "$out" ] || body+=$'\n\n### Out of scope\n\n'"$out"
    fi
    for b in ${parent:+"$parent"} "${blocked[@]}"; do
      [[ $b =~ ^[0-9]+$ ]] || die "--parent and --blocked-by take issue numbers"
    done
    if [ "$base" != none ]; then
      sha=$(resolve_base "$base")
      if [ "$base" = HEAD ]; then
        base=$(git -C "$DIR" rev-parse --abbrev-ref HEAD)
        git -C "$DIR" diff --quiet HEAD 2>/dev/null \
          || echo "issue.sh: note: uncommitted changes are not part of base commit ${sha:0:12}" >&2
      fi
      body+=$'\n\n---\n'"Base commit: [\`${sha:0:12}\`](https://github.com/$R/commit/$sha) (\`$base\`)"$'\n'"<!-- claude-base:$sha -->"
      # A base on a pushed branch other than main: the worker's PR targets that branch.
      if [ "$base" != main ] && gh api "repos/$R/branches/$base" --silent 2>/dev/null; then
        body+=$'\n'"<!-- claude-base-branch:$base -->"
      fi
    fi
    n=$(gh api "repos/$R/issues" -f title="$title" -f body="$body" \
          -f 'labels[]=claude' -f "labels[]=$(label_of "$model")" \
          -f "labels[]=type:$type" ${task:+-f "labels[]=task:$task"} \
          ${evidence:+-f "labels[]=evidence:$evidence"} --jq .number)
    echo "created https://github.com/$R/issues/$n"
    if [ -n "$parent" ]; then
      gh api "repos/$R/issues/$parent/sub_issues" -F sub_issue_id="$(issue_id "$n")" --silent \
        && echo "  sub-issue of #$parent" || echo "issue.sh: could not make #$n a sub-issue of #$parent" >&2
    fi
    for b in "${blocked[@]}"; do
      gh api "repos/$R/issues/$n/dependencies/blocked_by" -F issue_id="$(issue_id "$b")" --silent \
        && echo "  blocked by #$b" || echo "issue.sh: could not mark #$n blocked by #$b" >&2
    done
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
    n=$(gh api "repos/$R/issues" -f title="$title" -f body="${body:-Tracks its sub-issues.}" \
          -f 'labels[]=epic' --jq .number)
    echo "created epic https://github.com/$R/issues/$n (add sub-issues with --parent $n)";;
  spawn-ready)
    # Open `claude` issues nobody is on: not claude-working, unassigned (test reports and
    # "nothing to do" results assign the author), and not blocked.
    for n in $(gh api "repos/$R/issues?labels=claude&state=open&assignee=none&per_page=100" \
                 --jq '.[] | select(.pull_request | not)
                       | select([.labels[].name] | index("claude-working") | not) | .number'); do
      spawn "$n"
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
        [0-9]*) [ -z "$n" ] && [[ $1 =~ ^[0-9]+$ ]] || die "one issue number"; n=$1; shift;;
        *) die "unknown option $1";;
      esac
    done
    [ -n "$n" ] || die "usage: issue.sh edit <issue> [--title ...] [--note ...] [--accept ...] [--evidence-of ...]"
    [ -n "$title$note$scope_out" ] || [ ${#adds[@]} -gt 0 ] || [ ${#shows[@]} -gt 0 ] || die "nothing to change"
    [ "$(gh api "repos/$R/issues/$n" --jq .state)" = open ] || die "issue #$n is not open"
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
    body=$(gh api "repos/$R/issues/$n" --jq '.body // ""')
    # Keep the base-commit footer last.
    foot=$'\n---\nBase commit:'
    if [[ $body == *"$foot"* ]]; then body="${body%%"$foot"*}"$'\n\n'"$update"$'\n'"$foot${body#*"$foot"}"
    else body+=$'\n\n'"$update"; fi
    gh api -X PATCH "repos/$R/issues/$n" -f body="$body" ${title:+-f title="$title"} --silent
    echo "updated https://github.com/$R/issues/$n"
    pr=$(open_pr_of "$n")
    working=$(gh api "repos/$R/issues/$n" --jq '[.labels[].name] | index("claude-working") != null')
    if [ -z "$pr" ] && [ "$working" != true ]; then
      echo "no worker on #$n yet: the one that picks it up reads the updated issue"; exit 0
    fi
    id=$(gh api "repos/$R/issues/$n/comments" -f body="✏️ **Issue updated**: apply the latest Update section${pr:+ to PR #$pr}."$'\n\n'"<!-- claude-request:issue -->" --jq .id)
    echo "posted the issue request on #$n (comment $id)"
    reach "$n" "$pr" "$id" issue "$fresh";;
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
        pending=$(pending_requests "$pr") ipending=$(pending_requests "$(pr_issue "$pr" 2>/dev/null || echo "$pr")")
        pending=$(echo $pending $ipending)
        open=$(open_threads "$pr")
        st=$(pr_state "$pr")
        if [ -z "$pending" ] && [ "$open" = 0 ] && { [ "$st" = clean ] || [ "$st" = unstable ]; }; then
          merge_pr "$pr" "$method" && "$0" spawn-ready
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
          pending=$(echo $(pending_requests "$p") $(pending_requests "$(pr_issue "$p" 2>/dev/null || echo "$p")"))
          open=$(open_threads "$p"); st=$(pr_state "$p")
          if [ "$st" = draft ]; then echo "#$p is still a draft: its worker hasn't finished its legs"
          elif [ -n "$pending" ]; then echo "#$p waits on its worker (requests $pending)"
          elif [ "$open" != 0 ]; then echo "#$p has $open unresolved review thread(s): run \`issue.sh comment $p\`"
          elif [ "$st" != clean ] && [ "$st" != unstable ]; then echo "#$p is $st: run \`issue.sh update $p\`"
          else merge_pr "$p" "$method" && merged=1; fi
        done
        [ -z "$merged" ] || "$0" spawn-ready;;
    esac;;
  spawn) [ $# -eq 1 ] || die "usage: issue.sh spawn <issue-number>"; spawn "$1";;
  *) awk 'NR > 1 && /^#/ { sub(/^# ?/, ""); print; next } NR > 1 { exit }' "$0"; exit 2;;
esac
