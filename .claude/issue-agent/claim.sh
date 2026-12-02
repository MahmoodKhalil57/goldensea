#!/usr/bin/env bash
# Claim lock for the Claude issue agent (see PROMPT.md next to this file).
# Usage: claim.sh <issue-number>   exit 0 = this session owns the issue, 1 = skip it
# Repo comes from $REPO (owner/name) or this checkout's origin remote.
set -u
R=${REPO:-$(git -C "$(dirname "$0")" remote get-url origin | sed -E 's#^.*github\.com[:/]##; s#\.git$##')}
OWNER=${R%%/*}; N=$1
ME=${CLAUDE_CODE_REMOTE_SESSION_ID:-local-$$}
URL="https://claude.ai/code/${ME/cse_/session_}"

# 1. Cheap pre-check: closed, already labeled claude-working, or PR already open -> skip.
pre=$(gh api "repos/$R/issues/$N" --jq '"\(.state) \([.labels[].name] | index("claude-working") != null)"')
[ "$pre" = "open false" ] || { echo "skip #$N: $pre"; exit 1; }
[ "$(gh api "repos/$R/pulls?state=open&head=$OWNER:claude/issue-$N" --jq length)" = 0 ] \
  || { echo "skip #$N: PR already open"; exit 1; }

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
  # Every commit in this clone carries the issue id: append " (#N)" to a subject line that lacks it.
  hook="$(git rev-parse --git-path hooks)/commit-msg"
  if [ ! -e "$hook" ]; then
    mkdir -p "$(dirname "$hook")"
    printf '%s\n' '#!/bin/sh' \
      "head -n1 \"\$1\" | grep -q '#$N\\b' || sed -i '1s/[[:space:]]*\$/ (#$N)/' \"\$1\"" > "$hook"
    chmod +x "$hook"
  else
    echo "note: $hook already exists; put (#$N) in commit messages yourself"
  fi
  echo "claimed #$N"; exit 0
fi
# Lost the race: withdraw our claim so the thread stays clean.
gh api "repos/$R/issues/$N/comments?per_page=100" \
  --jq ".[] | select(.body | contains(\"claude-claim:$ME -->\")) | .id" |
  while read -r id; do gh api -X DELETE "repos/$R/issues/comments/$id"; done
echo "skip #$N: claimed by $winner"; exit 1
