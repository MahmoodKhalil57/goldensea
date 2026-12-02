#!/usr/bin/env bash
# Claim lock for Claude workers (see PROMPT.md next to this file). <number> is a draft PR, or a
# test-task issue (PRs and issues share GitHub's numbering and comments API).
# Usage: claim.sh <number>   exit 0 = this session owns it, 1 = skip it
#        claim.sh --hook-only <number>   only install the commit rules (follow-up sessions on an
#                                        existing PR; no lock)
# Repo comes from $REPO (owner/name) or this checkout's origin remote.
set -u
R=${REPO:-$(git -C "$(dirname "$0")" remote get-url origin | sed -E 's#^.*github\.com[:/]##; s#\.git$##')}
HOOK_ONLY=; [ "${1:-}" != --hook-only ] || { HOOK_ONLY=1; shift; }
N=$1
ME=${CLAUDE_CODE_REMOTE_SESSION_ID:-local-$$}
URL="https://claude.ai/code/${ME/cse_/session_}"

install_hook() {
  # Commit rules for this clone: the hook reads the task's details from claude-issue.env.
  # Commits reference the PR itself; an older PR on a claude/issue-<n> branch keeps its issue.
  local base hook ref=$N src=$N head
  head=$(gh api "repos/$R/pulls/$N" --jq .head.ref 2>/dev/null || true)
  [[ $head =~ ^claude/issue-([0-9]+)$ ]] && { ref=${BASH_REMATCH[1]}; src=$ref; }
  base=$(gh api "repos/$R/issues/$src" --jq '.body // "" | capture("claude-base:(?<s>[0-9a-f]{40})").s // ""')
  printf 'ISSUE=%s\nBASE=%s\nSESSION_URL=%s\n' "$ref" "${base:0:12}" "$URL" \
    >"$(git rev-parse --git-path claude-issue.env)"
  hook="$(git rev-parse --git-path hooks)/commit-msg"
  mkdir -p "$(dirname "$hook")"
  [ ! -e "$hook" ] || cmp -s "$hook" "$(dirname "$0")/commit-msg" \
    || echo "note: replacing existing $hook with the issue agent's commit-msg hook"
  cp "$(dirname "$0")/commit-msg" "$hook" && chmod +x "$hook"
}
[ -z "$HOOK_ONLY" ] || { install_hook && echo "commit rules installed for #$N"; exit; }

# 1. Cheap pre-check: closed, or already labeled claude-working -> skip.
pre=$(gh api "repos/$R/issues/$N" --jq '"\(.state) \([.labels[].name] | index("claude-working") != null)"')
[ "$pre" = "open false" ] || { echo "skip #$N: $pre"; exit 1; }
# Blocked by <!-- claude-blocked-by:B --> markers until each B (PR or issue) is merged or closed.
blockers=
for b in $(gh api "repos/$R/issues/$N" --jq '.body // "" | [scan("claude-blocked-by:([0-9]+)")[0]] | join(" ")'); do
  [ "$(gh api "repos/$R/issues/$b" --jq .state)" = closed ] || blockers+=" #$b"
done
[ -z "$blockers" ] || { echo "skip #$N: blocked by$blockers"; exit 1; }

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
