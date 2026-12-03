#!/usr/bin/env bash
# Upload PR evidence to the claude/evidence branch and print Markdown that embeds it.
#
#   evidence.sh <pr-number> <file>...    e.g. evidence.sh 10 before/edit.png after/edit.png
#
# Files land in issue-<n>/<parent-dir>-<name> on the claude/evidence branch, which holds only
# evidence and is never merged (EVIDENCE_BRANCH=... picks another; it is created if missing).
# Images print as ![..](url), anything else as a link. A .webm or .mp4 is also converted to a .gif
# when ffmpeg is installed, since GitHub shows GIFs inline in a PR but not videos from a branch.
set -euo pipefail
DIR=$(cd "$(dirname "$0")" && pwd)
R=${REPO:-$( { git remote get-url origin 2>/dev/null || git -C "$DIR" remote get-url origin; } | sed -E 's#^.*github\.com[:/]##; s#\.git$##')}
BRANCH=${EVIDENCE_BRANCH:-claude/evidence}
[ $# -ge 2 ] || { echo "usage: evidence.sh <pr-number> <file>..." >&2; exit 2; }
n=$1; shift

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
git -C "$work" init -q
git -C "$work" remote add origin "$(git remote get-url origin 2>/dev/null || git -C "$DIR" remote get-url origin)"
if git -C "$work" fetch -q --depth 1 origin "$BRANCH" 2>/dev/null; then
  git -C "$work" checkout -q -B "$BRANCH" FETCH_HEAD
else
  git -C "$work" checkout -q --orphan "$BRANCH" # first upload to this branch
fi
mkdir -p "$work/issue-$n"

links=()
add() { # <local file> <name in the folder>
  cp "$1" "$work/issue-$n/$2"
  case $2 in
    *.png | *.jpg | *.jpeg | *.gif | *.webp | *.svg)
      links+=("![$2](https://github.com/$R/raw/$BRANCH/issue-$n/$2)") ;;
    *) links+=("[$2](https://github.com/$R/blob/$BRANCH/issue-$n/$2)") ;;
  esac
}

for f in "$@"; do
  [ -f "$f" ] || { echo "evidence.sh: no file $f" >&2; exit 2; }
  # before/edit.png -> before-edit.png, so before and after shots of one screen don't collide;
  # before/before-edit.png stays before-edit.png.
  parent=$(basename "$(dirname "$f")")
  name=$(basename "$f")
  [ "$parent" = . ] || [[ $name == "$parent-"* ]] || name="$parent-$name"
  add "$f" "$name"
  case $f in
    *.webm | *.mp4)
      if command -v ffmpeg >/dev/null; then
        ffmpeg -loglevel error -y -i "$f" -vf "fps=8,scale=960:-1:flags=lanczos" "$work/tmp.gif"
        add "$work/tmp.gif" "${name%.*}.gif"
        rm -f "$work/tmp.gif"
      fi ;;
  esac
done

git -C "$work" add "issue-$n"
# Evidence commits are bookkeeping, not PR work: skip the issue's commit-msg hook.
git -C "$work" -c core.hooksPath=/dev/null -c user.name="${GIT_AUTHOR_NAME:-Claude}" \
  -c user.email="${GIT_AUTHOR_EMAIL:-noreply@anthropic.com}" \
  commit -q -m "chore(evidence): attach evidence for #$n" -m "Files: $*"
for try in 1 2 3 4; do
  git -C "$work" push -q origin "HEAD:refs/heads/$BRANCH" && break
  [ "$try" = 4 ] && { echo "evidence.sh: could not push to $BRANCH (try EVIDENCE_BRANCH=claude/evidence-$n)" >&2; exit 1; }
  sleep $((try * 2)) # another worker pushed first, or the network blipped: replay on top
  git -C "$work" fetch -q --depth 1 origin "$BRANCH" && git -C "$work" rebase -q FETCH_HEAD || true
done
printf '%s\n' "${links[@]}"
