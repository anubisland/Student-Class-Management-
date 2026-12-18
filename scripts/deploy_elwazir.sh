#!/usr/bin/env bash
# Deploy the static web app to https://classes.elwazir.org (self-hosted Caddy).
set -euo pipefail
cd "$(dirname "$0")/.."

SLUG=classes
HOST=admin@ssh.elwazir.org
DEST=/mnt/ZFS/elwazir-apps/www/$SLUG
SSH='ssh -o ProxyCommand="cloudflared access ssh --hostname %h"'

OUT=$(mktemp -d)
trap 'rm -rf "$OUT"' EXIT
chmod 755 "$OUT"  # mktemp is 700; Caddy must be able to read the deployed dir

# Plain static site: no build step. Ship only runtime files.
cp index.html script.js i18n.js sw.js manifest.json favicon.png favicon.ico "$OUT/"
cp -R icons "$OUT/icons"

[ -f "$OUT/index.html" ] || { echo "index.html missing, refusing to deploy" >&2; exit 1; }

eval "$SSH" "$HOST" "mkdir -p '$DEST'"
rsync -az --delete --exclude='.*' -e "$SSH" "$OUT/" "$HOST:$DEST/"
echo "Deployed to https://$SLUG.elwazir.org/"
