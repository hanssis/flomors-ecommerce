#!/usr/bin/env bash
# Build and (re)start the Payload CMS from GitHub. Installed by cms-setup.sh
# as /usr/local/bin/cms-deploy; run as root after every push:
#
#   cms-deploy
#
# Builds into a fresh release folder; the running CMS is only switched over
# once the build and the database migration succeed.
set -euo pipefail

BASE=/srv/cms
ENV_FILE="$BASE/cms.env"
NODE_DIR=/opt/node22
REPO_URL="${REPO_URL:-https://github.com/hanssis/flomors-ecommerce.git}"
BRANCH="${BRANCH:-$(cat "$BASE/branch" 2>/dev/null || echo main)}"
RELEASES="$BASE/releases"

[ "$(id -u)" = 0 ] || { echo "Run as root"; exit 1; }
[ -f "$ENV_FILE" ] || { echo "Missing $ENV_FILE — run cms-setup.sh first"; exit 1; }
echo "$BRANCH" > "$BASE/branch"

as_medusa() { sudo -u medusa -H env PATH="$NODE_DIR/bin:/usr/bin:/bin" NPM_CONFIG_CACHE="$BASE/.npm" NEXT_TELEMETRY_DISABLED=1 "$@"; }

mkdir -p "$RELEASES"; chown medusa:medusa "$RELEASES"
NEW="$RELEASES/$(date +%Y%m%d-%H%M%S)"
echo "==> Fetching $BRANCH"
as_medusa git clone --quiet --depth 1 --branch "$BRANCH" "$REPO_URL" "$NEW/src"
REV=$(as_medusa git -C "$NEW/src" rev-parse --short HEAD)

echo "==> Installing and building $REV (3-6 minutes)"
cd "$NEW/src/cms"
as_medusa npm ci --no-audit --no-fund
as_medusa bash -c "set -a; . '$ENV_FILE'; set +a; npm run build"

echo "==> Migrating database"
as_medusa bash -c "set -a; . '$ENV_FILE'; set +a; npx payload migrate"

echo "==> Switching to $REV"
ln -sfn "$NEW/src/cms" "$BASE/current"
systemctl restart cms

for _ in $(seq 1 30); do
  sleep 2
  if curl -fsS -o /dev/null http://127.0.0.1:3100/api/sites; then
    echo "==> Healthy ($REV)"
    ls -1dt "$RELEASES"/*/ | tail -n +3 | xargs -r rm -rf
    rm -rf "$BASE/.npm/_cacache" 2>/dev/null || true
    exit 0
  fi
done
echo "!! CMS did not become healthy. Logs: journalctl -u cms -n 100"
PREV=$(ls -1dt "$RELEASES"/*/ | sed -n 2p)
if [ -n "$PREV" ] && [ -d "${PREV}src/cms" ]; then
  echo "!! Rolling back to $PREV"
  ln -sfn "${PREV}src/cms" "$BASE/current"
  systemctl restart cms
fi
exit 1
