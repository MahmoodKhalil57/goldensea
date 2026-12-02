#!/usr/bin/env bash
# Claim lock for the Claude issue agent (see PROMPT.md next to this file).
# Usage: claim.sh <issue-number>   exit 0 = this session owns the issue, 1 = skip it
#        claim.sh --hook-only <issue-number>   only install the commit rules (follow-up sessions
#                                              on an issue's existing PR; no lock)
# Repo comes from $REPO (owner/name) or this checkout's origin remote.
set -u
R=${REPO:-$(git -C "$(dirname "$0")" remote get-url origin | sed -E 's#^.*github\.com[:/]##; s#\.git$##')}
HOOK_ONLY=; [ "${1:-}" != --hook-only ] || { HOOK_ONLY=1; shift; }
OWNER=${R%%/*}; N=$1
ME=${CLAUDE_CODE_REMOTE_SESSION_ID:-local-$$}
URL="https://claude.ai/code/${ME/cse_/session_}"

install_hook() {
  # Commit rules for this clone: the hook reads the issue's details from claude-issue.env.
  local base hook
  base=$(gh api "repos/$R/issues/$N" --jq '.body // "" | capture("claude-base:(?<s>[0-9a-f]{40})").s // ""')
  printf 'ISSUE=%s\nBASE=%s\nSESSION_URL=%s\n' "$N" "${base:0:12}" "$URL" \
    >"$(git rev-parse --git-path claude-issue.env)"
  hook="$(git rev-parse --git-path hooks)/commit-msg"
  mkdir -p "$(dirname "$hook")"
  [ ! -e "$hook" ] || cmp -s "$hook" "$(dirname "$0")/commit-msg" \
    || echo "note: replacing existing $hook with the issue agent's commit-msg hook"
  cp "$(dirname "$0")/commit-msg" "$hook" && chmod +x "$hook"
}
[ -z "$HOOK_ONLY" ] || { install_hook && echo "commit rules installed for #$N"; exit; }

# 1. Cheap pre-check: closed, already labeled claude-working, or PR already open -> skip.
pre=$(gh api "repos/$R/issues/$N" --jq '"\(.state) \([.labels[].name] | index("claude-working") != null)"')
[ "$pre" = "open false" ] || { echo "skip #$N: $pre"; exit 1; }
[ "$(gh api "repos/$R/pulls?state=open&head=$OWNER:claude/issue-$N" --jq length)" = 0 ] \
  || { echo "skip #$N: PR already open"; exit 1; }
blockers=$(gh api "repos/$R/issues/$N/dependencies/blocked_by?per_page=100" \
  --jq '[.[] | select(.state == "open") | "#\(.number)"] | join(" ")')
[ -z "$blockers" ] || { echo "skip #$N: blocked by $blockers"; exit 1; }

# 2. Post the claim, wait so concurrent claims become visible, then lowest comment id wins.
gh api "repos/$R/issues/$N/comments" -f body="🔒 Claimed by Claude session: $URL
<!-- claude-claim:$ME -->" --jq .id >/dev/null || exit 1
sleep 8
winner=$(gh api "repos/$R/issues/$N/comments?per_page=100" --jq '
  [.[] | .body] as $b
  | ([$b[] | capture("claude-release:(?<s>[^ ]+) -->").s]) as $rel
  | [.[] | select(.body | test("claude-claim:"))
         | {id, s: (.body | capture("claude-claim:(?<s>[^ ]+) -->").s)}
         | select(.s as $s | $rel | index($s) | not)]
  | min_by(.id) | .s // ""')

if [ "$winner" = "$ME" ]; then
  gh api "repos/$R/issues/$N/labels" -f 'labels[]=claude-working' >/dev/null
  install_hook
  echo "claimed #$N"; exit 0
fi
# Lost the race: withdraw our claim so the thread stays clean.
gh api "repos/$R/issues/$N/comments?per_page=100" \
  --jq ".[] | select(.body | contains(\"claude-claim:$ME -->\")) | .id" |
  while read -r id; do gh api -X DELETE "repos/$R/issues/comments/$id"; done
echo "skip #$N: claimed by $winner"; exit 1
