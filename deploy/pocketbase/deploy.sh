#!/usr/bin/env bash
#
# Aquilae — update the box from the main branch.
#
#   sudo aquilae-deploy site     static files only (fast, no restart)
#   sudo aquilae-deploy server   migrations + hooks, then restart PocketBase
#   sudo aquilae-deploy all      both
#
set -euo pipefail

MODE="${1:-site}"
REPO="${REPO:-unnnii/aqw}"
BRANCH="${BRANCH:-main}"

if [ "$(id -u)" -ne 0 ]; then
  echo "run as root" >&2
  exit 1
fi
case "$MODE" in
  site|server|all) ;;
  *) echo "usage: $0 [site|server|all]" >&2; exit 1 ;;
esac

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
curl -fsSL "https://github.com/${REPO}/archive/refs/heads/${BRANCH}.tar.gz" -o "$TMP/repo.tar.gz"
tar -xzf "$TMP/repo.tar.gz" -C "$TMP"
SRC="$(find "$TMP" -mindepth 1 -maxdepth 1 -type d | head -n 1)"

if [ "$MODE" = "site" ] || [ "$MODE" = "all" ]; then
  echo "==> static site"
  rsync -a --delete "$SRC/aquilae-redesign/" /srv/aquilae/pb_public/
  chmod -R a+rX /srv/aquilae/pb_public
fi

if [ "$MODE" = "server" ] || [ "$MODE" = "all" ]; then
  echo "==> migrations and hooks"
  rsync -a "$SRC/deploy/pocketbase/pb_migrations/" /srv/aquilae/pb_migrations/
  rsync -a "$SRC/deploy/pocketbase/pb_hooks/" /srv/aquilae/pb_hooks/
  chown -R aquilae:aquilae /srv/aquilae/pb_migrations /srv/aquilae/pb_hooks
  systemctl restart aquilae-pocketbase
  sleep 1
  curl -fsS http://127.0.0.1:8090/api/health >/dev/null && echo "PocketBase healthy"
fi

echo "==> done ($MODE)"
