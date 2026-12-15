#!/usr/bin/env bash
# Publishes a built site to the gh-pages branch.
#
#   production -> branch root            (https://<user>.github.io/)
#   staging    -> /staging/ folder       (https://<user>.github.io/staging/)
#
# Each environment only touches its own part of the branch, so deploying one
# never changes the other.
#
# Usage:   scripts/publish-to-pages-branch.sh <production|staging> <dist-dir>
# Needs:   GITHUB_TOKEN and GITHUB_REPOSITORY  (or PAGES_REMOTE_URL for local tests)
# Optional: DEPLOY_MESSAGE (commit message), PAGES_BRANCH (default gh-pages)
set -euo pipefail

ENVIRONMENT="${1:?usage: $0 <production|staging> <dist-dir>}"
DIST="${2:?usage: $0 <production|staging> <dist-dir>}"
BRANCH="${PAGES_BRANCH:-gh-pages}"
WORKDIR=".pages-worktree"
MESSAGE="${DEPLOY_MESSAGE:-deploy ${ENVIRONMENT}}"

[ -d "$DIST" ] || { echo "dist directory not found: $DIST" >&2; exit 1; }
[ -f "$DIST/index.html" ] || { echo "$DIST/index.html missing; refusing to publish an empty build" >&2; exit 1; }

REMOTE="${PAGES_REMOTE_URL:-https://x-access-token:${GITHUB_TOKEN:?GITHUB_TOKEN is not set}@github.com/${GITHUB_REPOSITORY:?GITHUB_REPOSITORY is not set}.git}"

rm -rf "$WORKDIR"
if git ls-remote --exit-code --heads "$REMOTE" "$BRANCH" >/dev/null 2>&1; then
  git clone --quiet --depth 1 --branch "$BRANCH" "$REMOTE" "$WORKDIR"
else
  echo "Branch $BRANCH does not exist yet; creating it."
  mkdir "$WORKDIR"
  git -C "$WORKDIR" init --quiet -b "$BRANCH"
  git -C "$WORKDIR" remote add origin "$REMOTE"
fi

git -C "$WORKDIR" config user.name "github-actions[bot]"
git -C "$WORKDIR" config user.email "41898282+github-actions[bot]@users.noreply.github.com"

case "$ENVIRONMENT" in
  production)
    # Replace everything except git data, the staging copy and a custom-domain file.
    find "$WORKDIR" -mindepth 1 -maxdepth 1 ! -name .git ! -name staging ! -name CNAME -exec rm -rf {} +
    cp -a "$DIST"/. "$WORKDIR"/
    ;;
  staging)
    rm -rf "$WORKDIR/staging"
    mkdir -p "$WORKDIR/staging"
    cp -a "$DIST"/. "$WORKDIR/staging"/
    ;;
  *)
    echo "Unknown environment: $ENVIRONMENT (use production or staging)" >&2
    exit 1
    ;;
esac

# Stops GitHub from running Jekyll over the site.
touch "$WORKDIR/.nojekyll"

git -C "$WORKDIR" add -A
if git -C "$WORKDIR" diff --cached --quiet; then
  echo "Nothing changed on $BRANCH; the site is already up to date."
  exit 0
fi

git -C "$WORKDIR" commit --quiet -m "$MESSAGE"

for attempt in 1 2 3; do
  if git -C "$WORKDIR" push --quiet origin "HEAD:$BRANCH"; then
    echo "Published $ENVIRONMENT to $BRANCH ($(git -C "$WORKDIR" rev-parse --short HEAD))."
    exit 0
  fi
  echo "Push rejected (attempt $attempt); fetching and retrying."
  git -C "$WORKDIR" pull --quiet --rebase origin "$BRANCH" || true
done

echo "Could not push to $BRANCH after 3 attempts." >&2
exit 1
