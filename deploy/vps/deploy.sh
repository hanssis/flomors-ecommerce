#!/usr/bin/env bash
# Build and (re)start the Medusa backend from GitHub. Installed by setup.sh
# as /usr/local/bin/medusa-deploy; run it as root after every push:
#
#   medusa-deploy            # deploy the configured branch
#   BRANCH=main medusa-deploy
#
# Keeps the previous build until the new one is ready, so a failed build
# leaves the running server untouched.
set -euo pipefail

BASE=/srv/medusa
ENV_FILE="$BASE/medusa.env"
NODE_DIR=/opt/node22
REPO_URL="${REPO_URL:-https://github.com/hanssis/flomors-ecommerce.git}"
BRANCH="${BRANCH:-$(cat "$BASE/branch" 2>/dev/null || echo medusa-backend)}"
APP="$BASE/app"
RELEASES="$BASE/releases"

[ "$(id -u)" = 0 ] || { echo "Run as root"; exit 1; }
[ -f "$ENV_FILE" ] || { echo "Missing $ENV_FILE — run setup.sh first"; exit 1; }
echo "$BRANCH" > "$BASE/branch"

as_medusa() { sudo -u medusa -H env PATH="$NODE_DIR/bin:/usr/bin:/bin" NPM_CONFIG_CACHE="$BASE/.npm" "$@"; }

echo "==> Fetching $BRANCH"
if [ -d "$APP/.git" ]; then
  as_medusa git -C "$APP" fetch --depth 1 origin "$BRANCH"
  as_medusa git -C "$APP" reset --hard "origin/$BRANCH"
else
  as_medusa git clone --depth 1 --branch "$BRANCH" "$REPO_URL" "$APP"
fi
REV=$(as_medusa git -C "$APP" rev-parse --short HEAD)

echo "==> Installing and building $REV"
cd "$APP/backend"
as_medusa npm ci --no-audit --no-fund
# The Admin bakes MEDUSA_BACKEND_URL in at build time, so load the env first.
as_medusa bash -c "set -a; . '$ENV_FILE'; set +a; npx medusa build"

echo "==> Preparing release"
mkdir -p "$RELEASES"; chown medusa:medusa "$RELEASES"
NEW="$RELEASES/$(date +%Y%m%d-%H%M%S)-$REV"
as_medusa cp -a "$APP/backend/.medusa/server" "$NEW"
cd "$NEW"
as_medusa npm ci --omit=dev --no-audit --no-fund

echo "==> Migrating database"
as_medusa bash -c "set -a; . '$ENV_FILE'; set +a; npx medusa db:migrate"

echo "==> Switching to $NEW"
ln -sfn "$NEW" "$BASE/current"
systemctl restart medusa

for _ in $(seq 1 30); do
  sleep 2
  if curl -fsS http://127.0.0.1:9000/health >/dev/null 2>&1; then
    echo "==> Healthy ($REV)"
    # Keep the last 3 releases.
    ls -1dt "$RELEASES"/*/ | tail -n +4 | xargs -r rm -rf
    rm -rf "$BASE/.npm/_cacache" 2>/dev/null || true
    exit 0
  fi
done
echo "!! Medusa did not become healthy. Logs: journalctl -u medusa -n 100"
PREV=$(ls -1dt "$RELEASES"/*/ | sed -n 2p)
if [ -n "$PREV" ]; then
  echo "!! Rolling back to $PREV"
  ln -sfn "${PREV%/}" "$BASE/current"
  systemctl restart medusa
fi
exit 1
