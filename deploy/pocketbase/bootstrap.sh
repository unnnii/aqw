#!/usr/bin/env bash
#
# Aquilae — one-shot Debian 13 setup for the PocketBase box.
#
#   sudo DOMAIN=aquilae.example.com bash bootstrap.sh
#
# Optional environment:
#   PB_VERSION        PocketBase release (default 0.40.6)
#   PB_ADMIN_EMAIL    superuser email (default admin@$DOMAIN)
#   PB_ADMIN_PASSWORD superuser password (a random one is generated and printed)
#   REPO / BRANCH     source repo (default unnnii/aqw, main)
#
# Safe to re-run: the user, swap, firewall and superuser steps are idempotent,
# the binary is only downloaded when missing, and migrations run once.
#
set -euo pipefail

DOMAIN="${DOMAIN:-${1:-}}"
PB_VERSION="${PB_VERSION:-0.40.6}"
REPO="${REPO:-unnnii/aqw}"
BRANCH="${BRANCH:-main}"
TLS_MODE="${TLS_MODE:-auto}"

# No domain yet? Serve the box on its own LAN address over plain HTTP and let
# Tailscale Serve provide real HTTPS on the tailnet name.
if [ -z "$DOMAIN" ]; then
  DOMAIN="$(hostname -I | awk '{print $1}')"
  TLS_MODE="lan"
fi
case "$TLS_MODE" in
  auto|internal|off|lan) ;;
  *) echo "TLS_MODE must be auto, internal, off or lan" >&2; exit 1 ;;
esac
if [ "$(id -u)" -ne 0 ]; then
  echo "bootstrap.sh must run as root." >&2
  exit 1
fi

say() { printf '\n==> %s\n' "$*"; }

say "System packages"
export DEBIAN_FRONTEND=noninteractive
apt-get update -y
apt-get install -y --no-install-recommends \
  curl unzip ca-certificates ufw sqlite3 restic rsync openssl jq \
  debian-keyring debian-archive-keyring apt-transport-https gnupg

say "Clock and swap behaviour"
timedatectl set-timezone Asia/Kolkata
printf 'vm.swappiness=10\n' > /etc/sysctl.d/99-aquilae.conf
sysctl --system >/dev/null

if [ "$(swapon --show --noheadings | wc -l)" -eq 0 ]; then
  fallocate -l 2G /swapfile 2>/dev/null || dd if=/dev/zero of=/swapfile bs=1M count=2048 status=none
  chmod 600 /swapfile
  mkswap /swapfile >/dev/null
  swapon /swapfile
  grep -q '^/swapfile' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
  echo "2 GB swap enabled"
fi

say "Journal size cap"
mkdir -p /etc/systemd/journald.conf.d
printf '[Journal]\nSystemMaxUse=200M\n' > /etc/systemd/journald.conf.d/aquilae.conf
systemctl restart systemd-journald

say "Service user and directories"
if ! id aquilae >/dev/null 2>&1; then
  adduser --disabled-password --gecos "" aquilae
fi
install -d -o aquilae -g aquilae -m 0755 /srv/aquilae
install -d -o aquilae -g aquilae -m 0700 /srv/aquilae/pb_data
install -d -o aquilae -g aquilae -m 0755 /srv/aquilae/pb_migrations /srv/aquilae/pb_hooks /srv/aquilae/pb_public

say "Firewall"
ufw allow OpenSSH >/dev/null
ufw allow 80/tcp >/dev/null
ufw allow 443/tcp >/dev/null
ufw --force enable >/dev/null
ufw status | sed -n '1,8p'

say "Caddy repository"
if ! command -v caddy >/dev/null 2>&1; then
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' \
    | gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' \
    > /etc/apt/sources.list.d/caddy-stable.list
  apt-get update -y
  apt-get install -y caddy
fi
install -d -m 0755 -o caddy -g caddy /var/log/caddy

say "Fetching ${REPO}@${BRANCH}"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
curl -fsSL "https://github.com/${REPO}/archive/refs/heads/${BRANCH}.tar.gz" -o "$TMP/repo.tar.gz"
tar -xzf "$TMP/repo.tar.gz" -C "$TMP"
SRC="$(find "$TMP" -mindepth 1 -maxdepth 1 -type d | head -n 1)"
if [ ! -d "$SRC/aquilae-redesign" ] || [ ! -d "$SRC/deploy/pocketbase" ]; then
  echo "Unexpected archive layout under $SRC" >&2
  exit 1
fi

say "PocketBase ${PB_VERSION}"
cd /srv/aquilae
if [ ! -x /srv/aquilae/pocketbase ]; then
  curl -fsSL -o "$TMP/pocketbase.zip" \
    "https://github.com/pocketbase/pocketbase/releases/download/v${PB_VERSION}/pocketbase_${PB_VERSION}_linux_amd64.zip"
  unzip -o "$TMP/pocketbase.zip" pocketbase -d /srv/aquilae >/dev/null
  chmod 0755 /srv/aquilae/pocketbase
fi
/srv/aquilae/pocketbase --version

say "Static site"
rsync -a --delete "$SRC/aquilae-redesign/" /srv/aquilae/pb_public/
chmod -R a+rX /srv/aquilae/pb_public

say "Schema migrations and hooks"
rsync -a "$SRC/deploy/pocketbase/pb_migrations/" /srv/aquilae/pb_migrations/
rsync -a "$SRC/deploy/pocketbase/pb_hooks/" /srv/aquilae/pb_hooks/
install -m 0644 "$SRC/deploy/pocketbase/aquilae-pocketbase.service" /etc/systemd/system/aquilae-pocketbase.service
install -m 0755 "$SRC/deploy/pocketbase/deploy.sh" /usr/local/bin/aquilae-deploy
chown -R aquilae:aquilae /srv/aquilae/pb_migrations /srv/aquilae/pb_hooks

say "Caddy site config for ${DOMAIN} (${TLS_MODE})"
GLOBAL_OPTS=""
case "$TLS_MODE" in
  auto)
    SITE_ADDR="${DOMAIN}"
    SITE_URL="https://${DOMAIN}"
    TLS_LINE=""
    ;;
  internal)
    SITE_ADDR="https://${DOMAIN}"
    SITE_URL="https://${DOMAIN}"
    TLS_LINE=$'\ttls internal'
    ;;
  off)
    SITE_ADDR="http://${DOMAIN}"
    SITE_URL="http://${DOMAIN}"
    TLS_LINE=""
    ;;
  lan)
    # Plain HTTP on the LAN address, plus a loopback listener that Tailscale
    # Serve fronts with a real certificate. No SNI games, no browser warnings.
    SITE_ADDR="http://${DOMAIN}, http://127.0.0.1:8080"
    SITE_URL="http://${DOMAIN}"
    TLS_LINE=""
    GLOBAL_OPTS=$'{\n\tadmin off\n\tauto_https off\n}\n'
    ;;
esac
cat > /etc/caddy/Caddyfile <<EOF
${GLOBAL_OPTS}
${SITE_ADDR} {
${TLS_LINE}
	encode gzip zstd

	handle /api/* {
		reverse_proxy 127.0.0.1:8090
	}

	handle /_/* {
		reverse_proxy 127.0.0.1:8090
	}

	handle {
		root * /srv/aquilae/pb_public
		try_files {path} {path}/ /404.html
		file_server
	}

	header {
		X-Content-Type-Options nosniff
		Referrer-Policy strict-origin-when-cross-origin
		X-Frame-Options SAMEORIGIN
		-Server
	}

	log
}
EOF
caddy validate --config /etc/caddy/Caddyfile >/dev/null

TAILSCALE_URL=""
if command -v tailscale >/dev/null 2>&1 && tailscale status >/dev/null 2>&1; then
  say "Tailscale HTTPS on the tailnet name"
  TS_NAME="$(tailscale status --json | jq -r '.Self.DNSName' | sed 's/\.$//')"
  tailscale serve reset >/dev/null 2>&1 || true
  if tailscale serve --bg --https=443 http://127.0.0.1:8080 >/dev/null 2>&1; then
    TAILSCALE_URL="https://${TS_NAME}"
    echo "  ${TAILSCALE_URL}"
  else
    echo "  tailscale serve failed; LAN HTTP still works" >&2
  fi
fi

say "Superuser"
ADMIN_EMAIL="${PB_ADMIN_EMAIL:-}"
if [ -z "$ADMIN_EMAIL" ]; then
  if printf '%s' "$DOMAIN" | grep -Eq '^[0-9]+(\.[0-9]+){3}$'; then
    ADMIN_EMAIL="admin@aquilae.local"
  else
    ADMIN_EMAIL="admin@${DOMAIN}"
  fi
fi
GENERATED_PASSWORD=0
if [ -z "${PB_ADMIN_PASSWORD:-}" ]; then
  PB_ADMIN_PASSWORD="$(openssl rand -base64 18 | tr -d '\n')"
  GENERATED_PASSWORD=1
fi
chown -R aquilae:aquilae /srv/aquilae
sudo -u aquilae env HOME=/home/aquilae /srv/aquilae/pocketbase superuser upsert \
  "$ADMIN_EMAIL" "$PB_ADMIN_PASSWORD" > "$TMP/superuser.log" 2>&1 || {
    cat "$TMP/superuser.log" >&2
    echo "superuser upsert failed; is a PocketBase instance already running?" >&2
    exit 1
  }
chmod 700 /srv/aquilae/pb_data

if [ "$GENERATED_PASSWORD" -eq 1 ]; then
  umask 077
  {
    echo "PocketBase superuser"
    echo "url:      ${SITE_URL}/_/"
    echo "email:    ${ADMIN_EMAIL}"
    echo "password: ${PB_ADMIN_PASSWORD}"
    echo
    echo "Move this into a password manager and delete this file."
  } > /root/aquilae-admin-credentials.txt
fi

say "Starting services"
systemctl daemon-reload
systemctl enable --now aquilae-pocketbase
systemctl enable caddy
systemctl restart caddy

say "Health check"
ok=0
for _ in 1 2 3 4 5 6 7 8 9 10; do
  if curl -fsS http://127.0.0.1:8090/api/health >/dev/null 2>&1; then
    ok=1
    break
  fi
  sleep 1
done
if [ "$ok" -ne 1 ]; then
  echo "PocketBase did not come up. Recent logs:" >&2
  journalctl -u aquilae-pocketbase -n 40 --no-pager >&2
  exit 1
fi
curl -fsS http://127.0.0.1:8090/api/health; echo

cat <<EOF

==> Done

  Site        ${SITE_URL}/
  Dashboard   ${SITE_URL}/_/
  Entries API ${SITE_URL}/api/entries

  Superuser   ${ADMIN_EMAIL}
EOF
if [ -n "$TAILSCALE_URL" ]; then
  cat <<EOF
  Tailscale   ${TAILSCALE_URL}/   (valid cert, tailnet only)
              ${TAILSCALE_URL}/_/
EOF
fi
if [ "$GENERATED_PASSWORD" -eq 1 ]; then
  echo "  Password    ${PB_ADMIN_PASSWORD}"
  echo "              also saved to /root/aquilae-admin-credentials.txt (0600)"
else
  echo "  Password    the one you passed in PB_ADMIN_PASSWORD"
fi
cat <<EOF

  Update the site later with:  sudo aquilae-deploy site
  Ship server changes with:    sudo aquilae-deploy server
EOF
if [ "$TLS_MODE" = "auto" ]; then
  echo
  echo "  The certificate only issues after DNS for ${DOMAIN} points here."
elif [ "$TLS_MODE" = "internal" ]; then
  echo
  echo "  Caddy signed its own certificate. Browsers will warn until you trust"
  echo "  /var/lib/caddy/.local/share/caddy/pki/authorities/local/root.crt"
elif [ "$TLS_MODE" = "lan" ]; then
  echo
  echo "  LAN traffic is plain HTTP. Swap TLS_MODE=auto DOMAIN=<real name> once"
  echo "  a domain resolves here and Caddy will handle public certificates."
fi
