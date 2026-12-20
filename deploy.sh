#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
SERVICE_NAME="${DEPLOY_SERVICE_NAME:-huzy-car-app.service}"
APP_PORT="${APP_PORT:-5470}"
GLOBAL_DEPLOY_LOCK="${GLOBAL_DEPLOY_LOCK:-/storage/ci/build.lock}"

export PATH="/storage/toolchains/current/bin:/usr/local/bin:/usr/bin:/bin"
export NEXT_TELEMETRY_DISABLED=1
export NODE_OPTIONS="${NODE_OPTIONS:---max-old-space-size=1024}"
export TZ=Asia/Seoul

if [ -e "$GLOBAL_DEPLOY_LOCK" ] || touch "$GLOBAL_DEPLOY_LOCK" 2>/dev/null; then
  exec 8>>"$GLOBAL_DEPLOY_LOCK"
  echo "[Deploy] Acquiring build lock ($GLOBAL_DEPLOY_LOCK)..."
  flock -w 1800 8 || { echo "[Deploy] Timed out waiting for build lock" >&2; exit 1; }
fi

if [ -f "$ROOT_DIR/.env" ]; then
  set -a
  # shellcheck disable=SC1091
  source "$ROOT_DIR/.env"
  set +a
fi

echo "[Deploy] Installing dependencies..."
nice -n 10 pnpm install --frozen-lockfile=false --config.dangerouslyAllowAllBuilds=true

echo "[Deploy] Generating Prisma Client..."
npm run db:generate

echo "[Deploy] Typechecking and running tests..."
npm run typecheck
npm run test:catalog
npm run test:withdrawal

echo "[Deploy] Building Next.js..."
rm -rf "$ROOT_DIR/.next"
NODE_OPTIONS="--max-old-space-size=1536" nice -n 10 npm run build

echo "[Deploy] Restarting $SERVICE_NAME..."
sudo -n systemctl restart "$SERVICE_NAME"

echo "[Deploy] Verifying health check on port $APP_PORT..."
for _ in $(seq 1 20); do
  if curl -fsS "http://127.0.0.1:$APP_PORT/" >/dev/null 2>&1; then
    echo "[Deploy] Health check passed! huzy-car is online."
    exit 0
  fi
  sleep 2
done

echo "[Deploy] Error: Health check failed on port $APP_PORT" >&2
exit 1
