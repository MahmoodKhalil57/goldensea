#!/usr/bin/env bash
# Edit a worker PR's body without touching its Task section (<!-- spec:start --> … <!-- spec:end -->).
#
#   body.sh <pr> get > notes.md        print the part after the Task section (the sections to fill)
#   body.sh <pr> set notes.md          replace that part with the file; the Task section is kept as is
#   body.sh <pr> tick "<text>"...      tick the Task's checkbox whose line contains each text
#
# The Task holds headings such as "### Evidence" and "### Out of scope" that the template below it
# repeats as "## Evidence" and "## Out of scope and follow-ups", so editing the body by heading
# can swallow the Task. This script splits at the <!-- spec:end --> marker instead, and refuses to
# write a body whose Task section would lose its markers.
set -euo pipefail
R=${REPO:-$( { git remote get-url origin 2>/dev/null || git -C "$(dirname "$0")" remote get-url origin; } | sed -E 's#^.*github\.com[:/]##; s#\.git$##')}
die() { echo "body.sh: $*" >&2; exit 2; }
[[ ${1:-} =~ ^[0-9]+$ ]] && [ $# -ge 2 ] || die "usage: body.sh <pr> get | set FILE | tick TEXT..."
pr=$1 cmd=$2; shift 2
work=$(mktemp -d); trap 'rm -rf "$work"' EXIT
gh api "repos/$R/pulls/$pr" --jq '.body // ""' >"$work/body"
end='<!-- spec:end -->'
grep -qF '<!-- spec:start -->' "$work/body" && grep -qF "$end" "$work/body" \
  || die "PR #$pr's body has no intact Task section (<!-- spec:start --> … $end); ask the orchestrator to restore it"
# Task: everything up to and including the end marker. Rest: everything after it.
awk -v m="$end" '{ print } index($0, m) { exit }' "$work/body" >"$work/task"
awk -v m="$end" 'f { print } index($0, m) { f = 1 }' "$work/body" >"$work/rest"

write() { # <task file> <rest file>
  grep -qF '<!-- spec:start -->' "$1" && grep -qF "$end" "$1" || die "refusing to write: the Task section lost its markers"
  ! grep -qF -e '<!-- spec:start -->' -e "$end" "$2" || die "the new text must not contain the Task markers"
  gh api -X PATCH "repos/$R/pulls/$pr" -f body="$(cat "$1" "$2")" --silent
}

case $cmd in
  get) cat "$work/rest" ;;
  set)
    [ $# -eq 1 ] && [ -f "$1" ] || die "usage: body.sh <pr> set FILE"
    { echo; cat "$1"; } >"$work/new"
    write "$work/task" "$work/new"
    echo "updated PR #$pr below its Task section" ;;
  tick)
    [ $# -ge 1 ] || die "usage: body.sh <pr> tick TEXT..."
    for text in "$@"; do
      n=$(grep -cF -- "$text" "$work/task" || true)
      [ "$n" = 1 ] || die "\"$text\" matches $n lines of the Task section; give text from exactly one checkbox"
      TEXT=$text awk 'index($0, ENVIRON["TEXT"]) && /^[[:space:]]*- \[ \]/ { sub(/- \[ \]/, "- [x]") } { print }' \
        "$work/task" >"$work/task.new" && mv "$work/task.new" "$work/task"
    done
    write "$work/task" "$work/rest"
    echo "ticked $# item(s) in PR #$pr's Task section" ;;
  *) die "unknown command $cmd: get, set or tick" ;;
esac
