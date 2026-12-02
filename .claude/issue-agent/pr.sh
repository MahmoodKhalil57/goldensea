#!/usr/bin/env bash
# Categorise a worker's PR and route it for review. Usage: pr.sh <pr-number>
# (pr.sh <issue-number> <pr-number> for an older PR made from an issue: it copies that issue's labels.)
#
# Labels: claude and size:* from the lines changed (xs < 10, s < 50, m < 250, l < 1000, xl); the
# type:*, model:*, task:* and evidence:* labels were set when the PR was opened. Review: requests
# the logins listed in .github/claude-reviewers (one per line), else the PR's author; GitHub refuses
# a PR's own author as reviewer, so anyone who is the PR author is assigned instead and the PR gets
# needs-review.
set -euo pipefail
DIR=$(cd "$(dirname "$0")" && pwd)
R=${REPO:-$(git -C "$DIR" remote get-url origin | sed -E 's#^.*github\.com[:/]##; s#\.git$##')}
case $# in
  1) issue=$1 pr=$1 ;;
  2) issue=$1 pr=$2 ;;
  *) echo "usage: pr.sh <pr-number>" >&2; exit 2 ;;
esac

IFS=$'\t' read -r author labels < <(gh api "repos/$R/issues/$issue" --jq \
  '[.user.login, ([.labels[].name | select(test("^(type|model|task|evidence):"))] | join(" "))] | @tsv')
changed=$(gh api "repos/$R/pulls/$pr/files?per_page=100" --jq '[.[] | .additions + .deletions] | add // 0')
if [ "$changed" -lt 10 ]; then size=xs
elif [ "$changed" -lt 50 ]; then size=s
elif [ "$changed" -lt 250 ]; then size=m
elif [ "$changed" -lt 1000 ]; then size=l
else size=xl; fi

set -- -f 'labels[]=claude' -f "labels[]=size:$size"
for l in $labels; do set -- "$@" -f "labels[]=$l"; done

reviewers=$(sed 's/#.*//; s/[[:space:]]//g; /^$/d' "$DIR/../../.github/claude-reviewers" 2>/dev/null || true)
reviewers=${reviewers:-$author}
pr_author=$(gh api "repos/$R/pulls/$pr" --jq .user.login)
requested=() self=()
for r in $reviewers; do
  if [ "$r" = "$pr_author" ]; then self+=("$r"); else requested+=("$r"); fi
done
[ ${#requested[@]} -gt 0 ] || set -- "$@" -f 'labels[]=needs-review'
gh api "repos/$R/issues/$pr/labels" "$@" --silent
echo "labelled #$pr: claude size:$size $labels$([ ${#requested[@]} -gt 0 ] || echo ' needs-review')"

if [ ${#requested[@]} -gt 0 ]; then
  args=(); for r in "${requested[@]}"; do args+=(-f "reviewers[]=$r"); done
  gh api "repos/$R/pulls/$pr/requested_reviewers" "${args[@]}" --silent
  echo "review requested from ${requested[*]}"
fi
if [ ${#self[@]} -gt 0 ]; then
  args=(); for r in "${self[@]}"; do args+=(-f "assignees[]=$r"); done
  gh api "repos/$R/issues/$pr/assignees" "${args[@]}" --silent
  echo "assigned to ${self[*]} (the PR's own author can't be requested as reviewer)"
fi
