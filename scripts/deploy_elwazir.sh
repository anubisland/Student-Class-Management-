#!/usr/bin/env bash
# Deploy the static web app to https://classes.elwazir.org (self-hosted Caddy).
set -euo pipefail
cd "$(dirname "$0")/.."

SLUG=classes
HOST=ssh.elwazir.org
DEST=/mnt/ZFS/elwazir-apps/www/$SLUG

OUT=$(mktemp -d)
trap 'rm -rf "$OUT"' EXIT

# Static site; the only build step is compiling Tailwind. Ship only runtime files.
npm ci --silent
npm run build
cp index.html privacy.html tailwind.css sanitize.js script.js i18n.js sw.js manifest.json favicon.png favicon.ico "$OUT/"
cp -R icons "$OUT/icons"

# Cloudflare caches JS/CSS at the edge; version their URLs per commit so a deploy is picked up at once.
REV=$(git rev-parse --short HEAD)
for f in tailwind.css sanitize.js script.js i18n.js; do
  sed -i.bak -e "s#\"$f\"#\"$f?v=$REV\"#" "$OUT/index.html"
done
rm -f "$OUT/index.html.bak"
grep -q "script.js?v=$REV" "$OUT/index.html" || { echo "asset versioning failed, refusing to deploy" >&2; exit 1; }

[ -f "$OUT/index.html" ] || { echo "index.html missing, refusing to deploy" >&2; exit 1; }

# mktemp is 0700 and macOS rsync has no --chmod: make everything world-readable for Caddy.
chmod -R u=rwX,go=rX "$OUT"
# Refuse symlinks: they could point outside the staged tree once on the server.
links=$(find "$OUT" -type l)
[ -z "$links" ] || { echo "symlinks in staged output; refusing to deploy:" >&2; echo "$links" >&2; exit 1; }

ssh "$HOST" "mkdir -p '$DEST'"
rsync -az --safe-links --delete-excluded --delete --exclude='.*' -e ssh "$OUT/" "$HOST:$DEST/"
echo "Deployed to https://$SLUG.elwazir.org/"
