#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
SERVICE_NAME="${DEPLOY_SERVICE_NAME:-huzy-car-app.service}"
APP_PORT="${APP_PORT:-5470}"
GLOBAL_DEPLOY_LOCK="${GLOBAL_DEPLOY_LOCK:-/storage/ci/build.lock}"
ENV_FILE="${ENV_FILE:-$ROOT_DIR/.env}"
MODE="full"

case "${1:-}" in
  ""|--full)
    MODE="full"
    ;;
  --verify-only)
    MODE="verify"
    ;;
  --build-only)
    MODE="build"
    ;;
  --restart-only)
    MODE="restart"
    ;;
  *)
    echo "Usage: $0 [--full|--verify-only|--build-only|--restart-only]" >&2
    exit 2
    ;;
esac

export PATH="/storage/toolchains/current/bin:/usr/local/bin:/usr/bin:/bin"
export NEXT_TELEMETRY_DISABLED=1
export NODE_OPTIONS="${NODE_OPTIONS:---max-old-space-size=1024}"
export TZ=Asia/Seoul
export COREPACK_ENABLE_DOWNLOAD_PROMPT=0

if [ -e "$GLOBAL_DEPLOY_LOCK" ] || touch "$GLOBAL_DEPLOY_LOCK" 2>/dev/null; then
  exec 8>>"$GLOBAL_DEPLOY_LOCK"
  echo "[Deploy] Acquiring build lock ($GLOBAL_DEPLOY_LOCK)..."
  flock -w 1800 8 || { echo "[Deploy] Timed out waiting for build lock" >&2; exit 1; }
fi

run_verify() {
  local dummy_db_url="mysql://ci_verify:ci_verify@127.0.0.1:13399/huzy_car_test"

  echo "[Deploy] Installing dependencies (frozen lockfile, scripts disabled)..."
  nice -n 10 pnpm install --frozen-lockfile --ignore-scripts

  echo "[Deploy] Auditing production dependencies..."
  pnpm audit --prod --audit-level=high

  echo "[Deploy] Generating Prisma Client..."
  DATABASE_URL="$dummy_db_url" npm run db:generate

  echo "[Deploy] Typechecking and linting..."
  npm run typecheck
  npm run lint

  echo "[Deploy] Running unit and regression test suites..."
  NODE_ENV=test DOTENV_CONFIG_PATH=/dev/null DATABASE_URL="$dummy_db_url" npm run test:unit
  NODE_ENV=test DOTENV_CONFIG_PATH=/dev/null DATABASE_URL="$dummy_db_url" npm run test:catalog
  NODE_ENV=test DOTENV_CONFIG_PATH=/dev/null DATABASE_URL="$dummy_db_url" npm run test:withdrawal

  if [ -n "${TEST_DATABASE_URL:-}" ]; then
    echo "[Deploy] Running full DB integration tests against isolated TEST_DATABASE_URL..."
    NODE_ENV=test DOTENV_CONFIG_PATH=/dev/null DATABASE_URL="$TEST_DATABASE_URL" npm test
  fi
}

run_build() {
  if [ -f "$ENV_FILE" ]; then
    set -a
    # shellcheck disable=SC1090
    source "$ENV_FILE"
    set +a
  fi

  echo "[Deploy] Building Next.js..."
  rm -rf "$ROOT_DIR/.next"
  NODE_OPTIONS="--max-old-space-size=1536" nice -n 10 npm run build
}

run_restart_and_health() {
  echo "[Deploy] Restarting $SERVICE_NAME..."
  sudo -n systemctl restart "$SERVICE_NAME"

  echo "[Deploy] Verifying health check on port $APP_PORT..."
  for _ in $(seq 1 20); do
    if curl -fsS "http://127.0.0.1:$APP_PORT/" >/dev/null 2>&1; then
      echo "[Deploy] Health check passed! huzy-car is online."
      return 0
    fi
    sleep 2
  done

  echo "[Deploy] Error: Health check failed on port $APP_PORT" >&2
  return 1
}

case "$MODE" in
  verify)
    run_verify
    ;;
  build)
    run_build
    ;;
  restart)
    run_restart_and_health
    ;;
  full)
    run_verify
    run_build
    run_restart_and_health
    ;;
esac
