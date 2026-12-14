#!/usr/bin/env bash
# Builds the app and publishes dist to the gh-pages branch of the origin remote.
set -euo pipefail
cd "$(dirname "$0")/.."
npm run build
remote=$(git remote get-url origin); name=$(git config user.name); mail=$(git config user.email)
tmp=$(mktemp -d); cp -r dist/. "$tmp"; touch "$tmp/.nojekyll"
cd "$tmp"; git init -q -b gh-pages; git config user.name "$name"; git config user.email "$mail"
git add -A; git commit -q -m "Publish site"; git push -q -f "$remote" gh-pages
rm -rf "$tmp"; echo "Published"
