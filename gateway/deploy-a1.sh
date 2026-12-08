#!/usr/bin/env bash
# Deploy a live-build artifact to A1 and (re)start the tailnet-only service.
#
#   gh run list --workflow live.yml --branch "$(git rev-parse --abbrev-ref HEAD)"
#   gateway/deploy-a1.sh <run-id>
#
# Idempotent. The gateway token is generated once and never printed. The public
# Pages deployment is not touched.
set -euo pipefail

RUN_ID=${1:?usage: gateway/deploy-a1.sh <actions-run-id>}
REPO_ROOT=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
DEST=${PERSONAL_UI_LIVE_DIR:-$HOME/personal-ui-live}
CONFIG_DIR=${PERSONAL_UI_CONFIG_DIR:-$HOME/.config/personal-ui}
TOKEN_FILE=$CONFIG_DIR/gateway-token
ENV_FILE=$CONFIG_DIR/gateway.env
UNIT_DIR=$HOME/.config/systemd/user
HOST=${PERSONAL_UI_HOST:-100.71.21.59}
PORT=${PERSONAL_UI_PORT:-8092}

TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT

echo "downloading personal-ui-live from run $RUN_ID"
gh run download "$RUN_ID" --name personal-ui-live --dir "$TMP"
test -f "$TMP/index.html" || { echo "artifact has no index.html" >&2; exit 1; }

install -d -m 755 "$DEST/static" "$DEST/gateway"
rsync -a --delete "$TMP/" "$DEST/static/"
install -m 644 \
  "$REPO_ROOT/gateway/server.py" \
  "$REPO_ROOT/gateway/attention.py" \
  "$REPO_ROOT/gateway/README.md" \
  "$DEST/gateway/"

install -d -m 700 "$CONFIG_DIR"
if [ ! -s "$TOKEN_FILE" ]; then
  (umask 077 && openssl rand -hex 32 >"$TOKEN_FILE")
fi
chmod 600 "$TOKEN_FILE"

if [ ! -f "$ENV_FILE" ]; then
  cat >"$ENV_FILE" <<EOF
PERSONAL_UI_HOST=$HOST
PERSONAL_UI_PORT=$PORT
PERSONAL_UI_TOKEN_FILE=$TOKEN_FILE
PERSONAL_UI_STATIC_DIR=$DEST/static
PERSONAL_UI_BOT=Engineering
PERSONAL_UI_ALLOWED_ORIGIN=http://$HOST:$PORT
PERSONAL_UI_WORKTREE_SINCE=7d
PERSONAL_UI_CACHE_TTL=30
PERSONAL_UI_PR_CACHE_TTL=120
PERSONAL_UI_SOURCE_TIMEOUT=25
PERSONAL_UI_GH_TIMEOUT=10
PERSONAL_UI_STALE_WORKER_HOURS=6
PERSONAL_UI_AGENT_WAIT_HOURS=6
PATH=$HOME/.config/orca/cli/bin:/usr/local/bin:/usr/bin:/bin
HOME=$HOME
EOF
fi
chmod 600 "$ENV_FILE"

install -d -m 755 "$UNIT_DIR"
install -m 644 "$REPO_ROOT/gateway/personal-ui-live.service" "$UNIT_DIR/personal-ui-live.service"
systemctl --user daemon-reload
systemctl --user enable personal-ui-live.service
systemctl --user restart personal-ui-live.service

sleep 1
systemctl --user is-active personal-ui-live.service
echo "live: http://$HOST:$PORT/personal-ui/"
echo "token file: $TOKEN_FILE (never printed)"
