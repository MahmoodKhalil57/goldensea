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
#     and the agent passes those fields to its create_session tool (see CLAUDE.md);
#   - elsewhere, with the claude CLI signed in to claude.ai and a terminal: run `claude --cloud`;
#   - set CLAUDE_ISSUE_SPAWN=print to always print, =none to only create the issue.
# The worker claims the issue with claim.sh, so starting two workers for one issue is harmless.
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
  spawn) [ $# -eq 1 ] || die "usage: issue.sh spawn <issue-number>"; spawn "$1";;
  *) awk 'NR > 1 && /^#/ { sub(/^# ?/, ""); print; next } NR > 1 { exit }' "$0"; exit 2;;
esac
