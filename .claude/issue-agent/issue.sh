#!/usr/bin/env bash
# Claude issue CLI: create a task issue and start a cloud worker session that takes it on.
#
#   issue.sh new --model haiku|opus --title "..." [--body "..." | --body-file FILE | stdin]
#   issue.sh spawn <issue-number>     (start a worker for an existing issue, e.g. one made in the web UI)
#
# Side effect after `new` (and all of `spawn`), chosen by where this runs:
#   - inside a Claude Code cloud session ($CLAUDE_CODE_REMOTE=true): print one line
#       CLAUDE_SPAWN {"prompt":...,"model":...,"title":...,"source_url":...,"source_revision":"main"}
#     and the agent passes those fields to its create_session tool (see CLAUDE.md);
#   - elsewhere, with the claude CLI signed in to claude.ai and a terminal: run `claude --cloud`;
#   - set CLAUDE_ISSUE_SPAWN=print to always print, =none to only create the issue.
# The worker claims the issue with claim.sh, so starting two workers for one issue is harmless.
set -euo pipefail
DIR=$(cd "$(dirname "$0")" && pwd)
R=${REPO:-$(git -C "$DIR" remote get-url origin | sed -E 's#^.*github\.com[:/]##; s#\.git$##')}

die() { echo "issue.sh: $*" >&2; exit 2; }
model_id() { case $1 in opus|opus-5.5) echo claude-opus-5-5;; haiku|haiku-5.5) echo claude-haiku-5-5;; *) return 1;; esac; }
label_of() { case $1 in opus|opus-5.5) echo model:opus-5.5;; haiku|haiku-5.5) echo model:haiku-5.5;; esac; }

spawn() {
  local n=$1 issue model title prompt mode
  issue=$(gh api "repos/$R/issues/$n")
  [ "$(jq -r .state <<<"$issue")" = open ] || die "issue #$n is not open"
  model=$(jq -r '[.labels[].name | select(startswith("model:")) | ltrimstr("model:")][0] // "haiku-5.5"' <<<"$issue")
  model=$(model_id "$model") || die "issue #$n has an unknown model label"
  title="#$n $(jq -r .title <<<"$issue")"
  prompt="Work on GitHub issue #$n in $R. Read .claude/issue-agent/PROMPT.md from the repository root and follow it for issue #$n. If that file is missing, stop without making changes."
  mode=${CLAUDE_ISSUE_SPAWN:-auto}
  if [ "$mode" = auto ]; then
    if [ "${CLAUDE_CODE_REMOTE:-}" = true ]; then mode=print
    elif command -v claude >/dev/null && [ -t 0 ] && [ -t 1 ]; then mode=cli
    else mode=print; fi
  fi
  case $mode in
    none) echo "spawn skipped for #$n (CLAUDE_ISSUE_SPAWN=none)";;
    print)
      echo "CLAUDE_SPAWN $(jq -cn --arg p "$prompt" --arg m "$model" --arg t "$title" \
        --arg u "https://github.com/$R" '{prompt:$p, model:$m, title:$t, source_url:$u, source_revision:"main"}')";;
    cli)
      # Clones this checkout's origin at the current branch; the worker branches from main itself.
      claude --cloud "$prompt" --model "$model" --name "$title";;
    *) die "CLAUDE_ISSUE_SPAWN must be auto, print, cli or none";;
  esac
}

cmd=${1:-}; shift || true
case $cmd in
  new)
    model= title= body=
    while [ $# -gt 0 ]; do
      case $1 in
        --model) model=$2; shift 2;;
        --title) title=$2; shift 2;;
        --body) body=$2; shift 2;;
        --body-file) body=$(cat "$2"); shift 2;;
        *) die "unknown option $1";;
      esac
    done
    model_id "$model" >/dev/null || die "--model must be haiku or opus"
    [ -n "$title" ] || die "--title is required"
    [ -n "$body" ] || [ -t 0 ] || body=$(cat)
    [ -n "$body" ] || die "give the task with --body, --body-file or stdin"
    n=$(gh api "repos/$R/issues" -f title="$title" -f body="$body" \
          -f 'labels[]=claude' -f "labels[]=$(label_of "$model")" --jq .number)
    echo "created https://github.com/$R/issues/$n"
    spawn "$n";;
  spawn) [ $# -eq 1 ] || die "usage: issue.sh spawn <issue-number>"; spawn "$1";;
  *) sed -n '2,13p' "$0" | sed 's/^# \{0,1\}//'; exit 2;;
esac
