#!/usr/bin/env bash
# Publish a live preview of a PR's mock app on GitHub Pages and link it from the PR.
#
#   preview.sh <pr-number> [--force]
#   preview.sh --base           the checked-out commit as previews/base-<sha12>/, for "before"
#                               evidence: built once per commit and shared by every PR on it
#   preview.sh --prune          no build: drop the previews of closed PRs and base previews no
#                               open PR uses, in one commit (or none, when nothing is stale).
#                               The deploy that commit starts also retires closed PRs'
#                               preview-pr-<n> deployments (the workflow does that on every run)
#
# Run from the repository checked out at the PR's head commit, with dependencies installed. It
# builds the mock app (`bun run mock:build`) with PREVIEW_BASE=/<repo>/previews/pr-<n>/, puts the
# build in previews/pr-<n>/ on the mock-build branch (the one Pages serves; shippy's publish.ts
# keeps previews/ when it publishes main), drops the previews of closed PRs, waits until Pages
# serves the new build (pushing a fresh deploy if GitHub's run fails), and writes the link into the
# PR body's Preview section. Prints the link; exits non-zero, leaving the PR alone, if it never goes live.
# A PR that only changes *.md, .github/ or .claude/ files gets no preview, unless --force.
# --base skips the build if that commit's preview is already live, and touches no PR; base
# previews no open PR is based on are dropped like closed PRs' previews.
# It also writes main's .github/pages-deploy.yml to mock-build as .github/workflows/pages.yml
# (PAGES_WORKFLOW_REF=<ref> reads another ref), so the deploy workflow follows main.
#
# The link ends in index.html on purpose: the live app's service worker owns /<repo>/ and answers
# other paths under it with the live app. Once the preview has loaded, its own service worker
# handles reloads and deep links under pr-<n>/.
set -euo pipefail
DIR=$(cd "$(dirname "$0")" && pwd)
ORIGIN=$(git remote get-url origin 2>/dev/null || git -C "$DIR" remote get-url origin) # the checkout it runs in; works from a copy
R=${REPO:-$(sed -E 's#^.*github\.com[:/]##; s#\.git$##' <<<"$ORIGIN")}
BRANCH=${PAGES_BRANCH:-mock-build}
die() { echo "preview.sh: $*" >&2; exit 1; }
root=$(git rev-parse --show-toplevel)
cd "$root"

g() { GIT_INDEX_FILE="$work/index" git -C "$work/repo" "$@"; }
# Remove stale previews from the index of commit $1 (read into it already), keeping previews/$2.
prune_index() {
  local parent=$1 keep=$2 old bases
  for old in $(git -C "$work/repo" ls-tree --name-only "$parent" previews/ | sed -n 's#^previews/pr-\([0-9]*\)$#\1#p'); do
    [ "previews/pr-$old" != "previews/$keep" ] && [ "$(gh api "repos/$R/pulls/$old" --jq .state 2>/dev/null)" = closed ] \
      && g rm -r -q --cached "previews/pr-$old" && echo "removed the preview of closed PR #$old"
  done
  # Base previews stay while an open PR is based on their commit: the parent of the PR's first
  # commit (the start commit's parent is the base), plus any claude-base marker in its body.
  # If GitHub can't be asked, keep them all.
  bases=$(open_bases) || bases=all
  for old in $(git -C "$work/repo" ls-tree --name-only "$parent" previews/ | sed -n 's#^previews/base-\([0-9a-f]*\)$#\1#p'); do
    [ "$bases" = all ] || [ "previews/base-$old" = "previews/$keep" ] || [[ " $bases " == *" $old "* ]] \
      || { g rm -r -q --cached "previews/base-$old" && echo "removed the unused base preview $old"; }
  done
  return 0
}
open_bases() { # the 12-character base commits of open PRs, space-separated
  local p out=
  for p in $(gh api "repos/$R/pulls?state=open&per_page=100" --jq '.[].number'); do
    out+=" $(gh api "repos/$R/pulls/$p/commits?per_page=1" --jq '.[0].parents[0].sha[0:12]')" || return 1
    out+=" $(gh api "repos/$R/pulls/$p" --jq '[.body // "" | scan("claude-base:([0-9a-f]{12})")[0]] | join(" ")')" || return 1
  done
  echo "$out"
}
# The deploy workflow comes from main (see the header): its blob, written into each commit.
workflow_blob() {
  local ref=${PAGES_WORKFLOW_REF:-origin/main} wf
  [ "$ref" != origin/main ] || git -C "$root" fetch -q origin main 2>/dev/null || true
  wf=$(git -C "$root" show "$ref:.github/pages-deploy.yml" 2>/dev/null) || return 0
  printf '%s\n' "$wf" | git -C "$work/repo" hash-object -w --stdin
}

if [ "${1:-}" = --prune ]; then
  work=$(mktemp -d); trap 'rm -rf "$work"' EXIT
  git init -q "$work/repo"; git -C "$work/repo" remote add origin "$ORIGIN"
  wf_blob=$(workflow_blob)
  # Closed PRs whose preview deployment is still listed: the workflow retires them on its next run.
  stale=$(gh api "repos/$R/deployments?per_page=100" --jq '[.[] | .environment | select(startswith("preview-pr-")) | ltrimstr("preview-pr-")] | unique | .[]' 2>/dev/null \
    | while read -r p; do [ "$(gh api "repos/$R/pulls/$p" --jq .state 2>/dev/null)" = closed ] && echo "#$p" || true; done | paste -sd" " -)
  for try in 1 2 3 4 5; do
    git -C "$work/repo" fetch -q --depth 1 origin "$BRANCH" || die "can't fetch $BRANCH"
    parent=$(git -C "$work/repo" rev-parse FETCH_HEAD)
    g read-tree "$parent"
    removed=$(prune_index "$parent" "")
    [ -z "$removed" ] || echo "$removed"
    [ -z "$wf_blob" ] || g update-index --add --cacheinfo "100644,$wf_blob,.github/workflows/pages.yml"
    tree=$(g write-tree)
    if [ "$tree" = "$(git -C "$work/repo" rev-parse "$parent^{tree}")" ] && [ -z "$stale" ]; then
      echo "nothing to prune: every preview on $BRANCH has an open PR, and no closed PR has a deployment"; exit 0
    fi
    [ -z "$stale" ] || echo "retiring the deployments of closed PRs $stale in the deploy this starts"
    commit=$(git -C "$work/repo" -c user.name="${GIT_AUTHOR_NAME:-Claude}" \
      -c user.email="${GIT_AUTHOR_EMAIL:-noreply@anthropic.com}" \
      commit-tree "$tree" -p "$parent" -m "prune previews" -m "${removed:-No preview folders to drop.}")
    git -C "$work/repo" push -q origin "$commit:refs/heads/$BRANCH" && { echo "pushed ${commit:0:12} to $BRANCH"; exit 0; }
    [ "$try" = 5 ] && die "could not push to $BRANCH"
    sleep $((try * 3))
  done
fi
head=$(git rev-parse HEAD)
owner=${R%%/*} name=${R#*/}
if [ "${1:-}" = --base ]; then
  n= force=--force dir="base-${head:0:12}"
else
  [[ ${1:-} =~ ^[0-9]+$ ]] || { echo "usage: preview.sh <pr-number> [--force] | --base | --prune" >&2; exit 2; }
  n=$1 force=${2:-} dir="pr-$1"
fi
prefix="/$name/previews/$dir/"
url="https://$(tr '[:upper:]' '[:lower:]' <<<"$owner").github.io${prefix}index.html"
if [ -z "$n" ] && curl -fsL "${url%index.html}preview.json?t=$RANDOM" 2>/dev/null | grep -q "$head"; then
  echo "$url"; exit 0 # this commit's base preview is already live
fi
[ -z "$n" ] || [ "$(gh api "repos/$R/pulls/$n" --jq .head.sha)" = "$head" ] \
  || echo "preview.sh: note: HEAD ${head:0:12} is not PR #$n's head commit; previewing HEAD" >&2
git diff --quiet HEAD || die "commit your changes first: the preview is built from HEAD"

if [ -n "$n" ] && [ "$force" != --force ]; then
  app=$(gh api "repos/$R/pulls/$n/files?per_page=100" --jq '.[].filename' \
    | grep -Ev '\.md$|^\.github/|^\.claude/' || true)
  [ -n "$app" ] || { echo "PR #$n changes no app files: no preview (pass --force to build one)"; exit 0; }
fi

work=$(mktemp -d)
cleanup() {
  rm -rf "$work"
  [ -z "${patched:-}" ] || git -C "$root" checkout -q -- vite.config.ts
}
trap cleanup EXIT

# Build. A commit from before PREVIEW_BASE support gets it patched in for this build only.
patched=
if ! grep -q PREVIEW_BASE vite.config.ts; then
  patched=1
  sed -i -E 's#^([[:space:]]*)base: "([^"]*)",#\1base: process.env.PREVIEW_BASE || "\2",#' vite.config.ts
  grep -q PREVIEW_BASE vite.config.ts || die "vite.config.ts has no base: \"...\" line to point at the preview"
fi
echo "building the mock app for $prefix (about 2 minutes)…"
PREVIEW_BASE=$prefix bun run mock:build >"$work/build.log" 2>&1 || { tail -40 "$work/build.log" >&2; die "mock:build failed"; }
grep -q "$prefix" mock/index.html || die "the build ignored PREVIEW_BASE"
printf '{"pr":%s,"sha":"%s"}\n' "${n:-null}" "$head" >mock/preview.json
# The same guard as shippy's publish.ts: never publish an OpenAI key.
! grep -rlE 'name="openai-api-key"[[:space:]]+content="[^"]+"|\bsk-[A-Za-z0-9_-]{20,}' mock \
  --include='*.html' --include='*.js' --include='*.mjs' --include='*.json' --include='*.css' \
  --include='*.txt' --include='*.map' || die "refusing to publish: an OpenAI key is in the files above"

# Commit the build as previews/pr-<n>/ on top of the branch as it is on GitHub, and push.
git init -q "$work/repo"
git -C "$work/repo" remote add origin "$ORIGIN"
build=$(GIT_INDEX_FILE="$work/build.index" git -C "$work/repo" --work-tree="$root/mock" add -A -f . \
  && GIT_INDEX_FILE="$work/build.index" git -C "$work/repo" write-tree)
wf_blob=$(workflow_blob)
# "preview of #<n>" lets the deploy workflow record a PR's deployment.
if [ -n "$n" ]; then msg="preview of #$n at ${head:0:12}"; else msg="base preview at ${head:0:12}"; fi
for try in 1 2 3 4 5; do
  git -C "$work/repo" fetch -q --depth 1 origin "$BRANCH" || die "can't fetch $BRANCH"
  parent=$(git -C "$work/repo" rev-parse FETCH_HEAD)
  g read-tree "$parent"
  g rm -r -q --cached --ignore-unmatch "previews/$dir"
  prune_index "$parent" "$dir"
  g read-tree --prefix="previews/$dir/" "$build"
  [ -z "$wf_blob" ] || g update-index --add --cacheinfo "100644,$wf_blob,.github/workflows/pages.yml"
  commit=$(git -C "$work/repo" -c user.name="${GIT_AUTHOR_NAME:-Claude}" \
    -c user.email="${GIT_AUTHOR_EMAIL:-noreply@anthropic.com}" \
    commit-tree "$(g write-tree)" -p "$parent" -m "$msg")
  git -C "$work/repo" push -q origin "$commit:refs/heads/$BRANCH" && break
  [ "$try" = 5 ] && die "could not push to $BRANCH"
  sleep $((try * 3)) # someone published at the same time: redo on top of theirs
done

echo "pushed; waiting for GitHub Pages to serve it…"
# The deploy run sometimes fails on GitHub's side ("Fetching artifact metadata failed"), and a
# re-run can't recover (it finds the first attempt's artifact too). So when the run for our commit
# fails, push an empty commit with the same message to start a fresh run, up to twice.
live= redeploys=0
for _ in $(seq 72); do
  if curl -fsL "${url%index.html}preview.json?t=$RANDOM" 2>/dev/null | grep -q "$head"; then live=1; break; fi
  run=$(gh api "repos/$R/actions/runs?branch=$BRANCH&head_sha=$commit&per_page=1" \
    --jq '.workflow_runs[0] | "\(.status) \(.conclusion)"' 2>/dev/null || true)
  if [[ $run == "completed failure" || $run == "completed cancelled" ]]; then
    [ "$redeploys" -lt 2 ] || die "the Pages deploy failed 3 times; see the $BRANCH runs under Actions"
    redeploys=$((redeploys + 1))
    echo "the Pages deploy failed; starting a fresh one ($redeploys/2)…"
    git -C "$work/repo" fetch -q --depth 1 origin "$BRANCH" || die "can't fetch $BRANCH"
    tip=$(git -C "$work/repo" rev-parse FETCH_HEAD)
    commit=$(git -C "$work/repo" -c user.name="${GIT_AUTHOR_NAME:-Claude}" \
      -c user.email="${GIT_AUTHOR_EMAIL:-noreply@anthropic.com}" \
      commit-tree "$tip^{tree}" -p "$tip" -m "$msg" -m "Redeploy: the Pages run failed.")
    git -C "$work/repo" push -q origin "$commit:refs/heads/$BRANCH" || die "could not push a redeploy to $BRANCH"
  fi
  sleep 10
done
# Never link a preview that isn't live: the PR would point at a 404.
[ -n "$live" ] || die "Pages hasn't served the preview after 12 minutes; the PR's Preview section is unchanged"
[ -n "$n" ] || { echo "$url"; exit 0; } # a base preview: no PR to update

# Fill the PR's Preview section (between the markers from .github/pull_request_template.md).
block="<!-- preview:start -->
🔍 **[Open the live preview]($url)**: the mock app at \`${head:0:12}\`. Sign in with **Continue**, then any 6-digit code.
<!-- preview:end -->"
body=$(gh api "repos/$R/pulls/$n" --jq '.body // ""')
if [[ $body == *"<!-- preview:start -->"*"<!-- preview:end -->"* ]]; then
  body="${body%%<!-- preview:start -->*}$block${body#*<!-- preview:end -->}"
elif [[ $body == *"## Review guide"* ]]; then
  body="${body%%## Review guide*}## Preview

$block

## Review guide${body#*## Review guide}"
else
  body="$body

## Preview

$block"
fi
gh api -X PATCH "repos/$R/pulls/$n" -f body="$body" --silent || die "could not update PR #$n's body; the preview is at $url"
echo "$url"
