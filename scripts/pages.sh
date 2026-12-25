#!/usr/bin/env bash
# Baut das Spiel und legt es auf den Zweig gh-pages. Nur auf ausdrücklichen Wunsch ausführen, siehe CLAUDE.md.
# Optional: Zusatz für die Commit-Nachricht als erstes Argument.
set -euo pipefail
cd "$(dirname "$0")/.."
[ -z "$(git status --porcelain)" ] || { echo 'Erst alles committen.' >&2; exit 1; }
version=$(node -p "require('./package.json').version"); source=$(git rev-parse --short HEAD)
npm run build
dir=$(mktemp -d); trap 'git worktree remove --force "$dir" 2>/dev/null || true; git branch -D gh-pages-neu 2>/dev/null || true' EXIT
if git fetch -q origin gh-pages 2>/dev/null; then git worktree add -q -B gh-pages-neu "$dir" FETCH_HEAD; else git worktree add -q --orphan -b gh-pages-neu "$dir"; fi
find "$dir" -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf {} +
cp dist/index.html dist/game.js dist/LIZENZEN.txt "$dir/"; touch "$dir/.nojekyll"
git -C "$dir" add -A
git -C "$dir" commit -q --allow-empty -m "Version $version aus $source" ${1:+-m "$1"}
git -C "$dir" push -q origin HEAD:refs/heads/gh-pages
echo "Version $version liegt auf gh-pages."
