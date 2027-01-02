#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────
# Universal Magazine — production install on a clean Ubuntu/Debian VPS.
#
# Usage (run as root from the project directory on the server):
#
#   bash scripts/vps-install.sh                # install with IP only
#   DOMAIN=shop.example.com bash scripts/vps-install.sh   # with a domain
#
# What it does:
#   1. Installs Node.js 22, pnpm, PostgreSQL, nginx
#   2. Creates a Postgres database and applies db/schema.sql (empty store —
#      configure it via the web setup wizard on first visit)
#   3. Generates .env.production with secure secrets
#   4. Builds the app and registers a systemd service (auto-restart, boot)
#   5. Configures nginx as a reverse proxy on port 80
#   6. Enables the UFW firewall (SSH, 80, 443 only)
#
# Safe to re-run: every step is idempotent.
# ─────────────────────────────────────────────────────────────────────
set -euo pipefail

say() { printf '\n\033[1;36m── %s\033[0m\n' "$1"; }
ok()  { printf '\033[1;32m✓ %s\033[0m\n' "$1"; }
err() { printf '\033[1;31m✗ %s\033[0m\n' "$1" >&2; }

[[ "$(id -u)" = "0" ]] || { err "Run as root: sudo bash scripts/vps-install.sh"; exit 1; }

APP_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$APP_DIR"
[[ -f package.json ]] || { err "package.json not found — run from the project directory"; exit 1; }

SERVER_IP="$(hostname -I 2>/dev/null | awk '{print $1}')"
if [[ -n "${DOMAIN:-}" ]]; then
  PUBLIC_URL="https://${DOMAIN}"
else
  PUBLIC_URL="http://${SERVER_IP}"
fi
DB_NAME="magazine"
DB_USER="magazine"

# ── 0. Swap (weak VPS survival) ──────────────────────────────────────
# `pnpm build` on this app can need 1.5-2GB+ of memory. A 1-2GB-RAM VPS with
# no swap gets OOM-killed mid-build with a bare "Killed" message and no other
# clue. A modest swapfile prevents that at the cost of a bit of disk I/O.
say "Checking swap"
TOTAL_MEM_MB="$(awk '/MemTotal/ {print int($2/1024)}' /proc/meminfo)"
if [[ "$(swapon --show=NAME --noheadings | wc -l)" -eq 0 ]] && [[ "${TOTAL_MEM_MB:-0}" -lt 4000 ]]; then
  SWAP_FILE=/swapfile
  if [[ ! -f "$SWAP_FILE" ]]; then
    fallocate -l 2G "$SWAP_FILE" 2>/dev/null || dd if=/dev/zero of="$SWAP_FILE" bs=1M count=2048 status=none
    chmod 600 "$SWAP_FILE"
    mkswap "$SWAP_FILE" >/dev/null
  fi
  swapon "$SWAP_FILE"
  grep -q "$SWAP_FILE" /etc/fstab || echo "$SWAP_FILE none swap sw 0 0" >> /etc/fstab
  ok "Added 2G swapfile ($SWAP_FILE) — RAM was ${TOTAL_MEM_MB}MB"
else
  ok "Swap already present or enough RAM (${TOTAL_MEM_MB}MB) — skipping"
fi

command -v timedatectl >/dev/null 2>&1 && timedatectl set-timezone Europe/Kyiv >/dev/null 2>&1 || true

# ── 1. System packages ──────────────────────────────────────────────
say "Installing system packages (Node.js 22, PostgreSQL, nginx)"
export DEBIAN_FRONTEND=noninteractive
# A fresh server is often busy with its own updates: wait up to 5 minutes.
for i in $(seq 1 30); do
  if APT_OUT="$(LC_ALL=C apt-get update -qq 2>&1)"; then break; fi
  if [[ "$APT_OUT" != *"lock"* ]] || [[ "$i" -eq 30 ]]; then echo "$APT_OUT" >&2; exit 1; fi
  sleep 10
done
PACKAGES="sudo openssl curl ca-certificates gnupg ufw nginx postgresql postgresql-contrib unattended-upgrades"
if ! apt-get -o DPkg::Lock::Timeout=300 install -y -qq $PACKAGES >/dev/null; then
  # Without IPv6 on the server the default nginx site does not start and leaves
  # its package half installed.
  sed -i '/listen \[::\]/d' /etc/nginx/sites-available/default 2>/dev/null || true
  dpkg --configure -a >/dev/null
  apt-get -o DPkg::Lock::Timeout=300 install -y -qq $PACKAGES >/dev/null
fi
dpkg-reconfigure -f noninteractive unattended-upgrades >/dev/null 2>&1 || true

if ! command -v node >/dev/null || [[ "$(node -v | cut -c2-3)" -lt 20 ]]; then
  curl -fsSL --proto '=https' --tlsv1.2 -o /tmp/nodesource-setup.sh https://deb.nodesource.com/setup_22.x
  bash /tmp/nodesource-setup.sh >/dev/null
  rm -f /tmp/nodesource-setup.sh
  apt-get -o DPkg::Lock::Timeout=300 install -y -qq nodejs >/dev/null
fi
ok "Node $(node -v)"

command -v pnpm >/dev/null || { corepack enable && corepack prepare pnpm@latest --activate; }
ok "pnpm $(pnpm -v)"

# ── 2. PostgreSQL ───────────────────────────────────────────────────
say "Configuring PostgreSQL"
systemctl enable --now postgresql >/dev/null 2>&1

DB_PASS_FILE="/root/.magazine_db_pass"
if [[ ! -f "$DB_PASS_FILE" ]]; then
  openssl rand -hex 24 > "$DB_PASS_FILE"
  chmod 600 "$DB_PASS_FILE"
fi
DB_PASS="$(cat "$DB_PASS_FILE")"

sudo -u postgres psql -tc "SELECT 1 FROM pg_roles WHERE rolname='${DB_USER}'" | grep -q 1 \
  || sudo -u postgres psql -c "CREATE ROLE ${DB_USER} LOGIN PASSWORD '${DB_PASS}'" >/dev/null
sudo -u postgres psql -c "ALTER ROLE ${DB_USER} PASSWORD '${DB_PASS}'" >/dev/null

# Records which db/migrate.sql is applied, like scripts/db-setup.mjs; without it
# the admin keeps offering a migration that is already there.
apply_migrations() {
  # Without the hundred "already exists, skipping" notices of a repeated run.
  sudo -u postgres env PGOPTIONS='-c client_min_messages=warning' \
    psql -d "$DB_NAME" -q -v ON_ERROR_STOP=1 -f db/migrate.sql >/dev/null || return 1
  local hash
  hash="$(sed 's/\r$//' db/migrate.sql | sha256sum | cut -d' ' -f1)"
  sudo -u postgres psql -d "$DB_NAME" -q -v ON_ERROR_STOP=1 -c "
    INSERT INTO public.schema_migrations (id, migrate_sql_sha256, applied_at) VALUES (1, '${hash}', now())
    ON CONFLICT (id) DO UPDATE SET migrate_sql_sha256 = EXCLUDED.migrate_sql_sha256, applied_at = now();" >/dev/null
}

if ! sudo -u postgres psql -tc "SELECT 1 FROM pg_database WHERE datname='${DB_NAME}'" | grep -q 1; then
  sudo -u postgres createdb -O "$DB_USER" "$DB_NAME"
  ok "Database ${DB_NAME} created"
  say "Applying database schema (db/schema.sql)"
  sudo -u postgres psql -d "$DB_NAME" -q -f db/schema.sql >/dev/null
  apply_migrations
  sudo -u postgres psql -d "$DB_NAME" -q -c "
    GRANT ALL ON ALL TABLES IN SCHEMA public TO ${DB_USER};
    GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO ${DB_USER};
    ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO ${DB_USER};
    ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO ${DB_USER};" >/dev/null
  ok "Schema applied — the store is configured via the web setup wizard on first visit"
else
  ok "Database ${DB_NAME} already exists — keeping data"
  apply_migrations || echo "  ! db/migrate.sql did not apply — run it in admin → Updates" >&2
fi

# The app applies later migrations itself (admin → Updates) and only the owner
# of a table may alter it.
sudo -u postgres psql -d "$DB_NAME" -q -v ON_ERROR_STOP=1 -c "
  DO \$\$
  DECLARE t record;
  BEGIN
    FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
      EXECUTE format('ALTER TABLE public.%I OWNER TO ${DB_USER}', t.tablename);
    END LOOP;
  END \$\$;" >/dev/null

# ── 3. Environment ──────────────────────────────────────────────────
say "Writing .env.production"
if [[ ! -f .env.production ]]; then
  AUTH_SECRET="$(openssl rand -base64 32)"
  # The app's own scheduler calls /api/cron/* with this secret; without it no
  # background job (delivery sync, backups, …) runs.
  DELIVERY_CRON_SECRET="$(openssl rand -base64 32)"
  cat > .env.production <<ENV
DATABASE_URL=postgresql://${DB_USER}:${DB_PASS}@127.0.0.1:5432/${DB_NAME}
BETTER_AUTH_SECRET=${AUTH_SECRET}
BETTER_AUTH_URL=${PUBLIC_URL}
NEXT_PUBLIC_SITE_URL=${PUBLIC_URL}
CRON_SECRET=${DELIVERY_CRON_SECRET}
NODE_ENV=production
ENV
  chmod 600 .env.production
  ok ".env.production created"
else
  ok ".env.production already exists — keeping it"
  # A domain given on a later run used to be ignored.
  if [[ -n "${DOMAIN:-}" ]]; then
    sed -i -E "s#^(BETTER_AUTH_URL|NEXT_PUBLIC_SITE_URL)=.*#\\1=https://${DOMAIN}#" .env.production
  fi
  PUBLIC_URL="$(grep '^BETTER_AUTH_URL=' .env.production | cut -d= -f2- || true)"
fi
# Nightly backups are written by the app itself, encrypted (docs/db-backup.md).
grep -q '^BACKUP_DIR=' .env.production || echo "BACKUP_DIR=/var/backups/magazine" >> .env.production
if ! grep -q '^BACKUP_ENCRYPTION_KEY=' .env.production; then
  BACKUP_KEY="$(openssl rand -base64 32)"
  printf 'BACKUP_ENCRYPTION_KEY=%s\nBACKUP_ENCRYPTION_KEY_ID=%s\n' "$BACKUP_KEY" "$(date -u +%Y-%m)" >> .env.production
  echo "BACKUP_ENCRYPTION_KEY — printed once, keep it in a password manager AND offline:"
  echo "  ${BACKUP_KEY}"
  echo "Without this key the backups cannot be restored — see docs/db-backup.md."
fi
install -d -m 700 /var/backups/magazine

# ── 4. Build ────────────────────────────────────────────────────────
say "Installing dependencies and building (this takes a few minutes)"
pnpm install --frozen-lockfile 2>/dev/null || pnpm install
set -a; . ./.env.production; set +a
pnpm build
ok "Build finished"

# ── 5. systemd service ──────────────────────────────────────────────
say "Registering systemd service"
cat > /etc/systemd/system/magazine.service <<UNIT
[Unit]
Description=Universal Magazine (Next.js)
After=network.target postgresql.service

[Service]
Type=simple
WorkingDirectory=${APP_DIR}
EnvironmentFile=${APP_DIR}/.env.production
# Photos are cut in many threads; without this each keeps its own memory, a third more in all.
Environment=MALLOC_ARENA_MAX=2
ExecStart=$(command -v pnpm) start
Restart=always
RestartSec=5
User=root

[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload
systemctl enable magazine >/dev/null 2>&1
# restart, not start: a repeated install must pick up the new build.
systemctl restart magazine
ok "Service magazine started"
printf "Waiting for health"
READY=0
for i in $(seq 1 60); do
  if curl -sf http://127.0.0.1:3000/api/health >/dev/null 2>&1; then
    printf '\n'; ok "App is healthy"; READY=1; break
  fi
  printf '.'
  sleep 2
done
if [[ "$READY" != "1" ]]; then
  printf '\n'; err "App did not become healthy. journalctl -u magazine -n 80"
  journalctl -u magazine -n 40 --no-pager || true
  exit 1
fi

# ── 5b. Daily DB backup ─────────────────────────────────────────────
# Done by the app's scheduler (admin → Cron). Older installs had a systemd
# timer for a script that no longer exists.
if [[ -f /etc/systemd/system/magazine-backup.timer ]]; then
  systemctl disable --now magazine-backup.timer >/dev/null 2>&1 || true
  rm -f /etc/systemd/system/magazine-backup.timer /etc/systemd/system/magazine-backup.service
  systemctl daemon-reload
fi
ok "Daily encrypted backup runs inside the app (/var/backups/magazine)"

# ── 6. nginx ────────────────────────────────────────────────────────
say "Configuring nginx"
NGINX_SITE=/etc/nginx/sites-available/magazine
# certbot writes the HTTPS part into this file: writing it anew would take the
# store off HTTPS.
if grep -qs 'managed by Certbot' "$NGINX_SITE" && { [[ -z "${DOMAIN:-}" ]] || grep -qF "server_name ${DOMAIN};" "$NGINX_SITE"; }; then
  ok "nginx already serves HTTPS (certbot) — keeping its configuration"
else
cat > "$NGINX_SITE" <<NGINX
# If a TLS-terminating proxy (Cloudflare, another nginx, etc.) sits in front
# of this server, keep ITS X-Forwarded-Proto (https) instead of overwriting
# it with our local scheme (http). Auth cookies depend on the correct proto.
map \$http_x_forwarded_proto \$fwd_proto {
    default \$http_x_forwarded_proto;
    ""      \$scheme;
}

server {
    listen 80 default_server;
    server_name ${DOMAIN:-_};
    client_max_body_size 25m;

    # Compress text responses — meaningfully cuts bandwidth/CPU-per-byte on a
    # constrained VPS uplink. gzip_comp_level 5 is a good CPU/ratio tradeoff
    # for weak CPUs (6+ barely improves ratio but costs much more CPU).
    gzip on;
    gzip_comp_level 5;
    gzip_min_length 512;
    gzip_proxied any;
    gzip_types text/plain text/css text/xml application/json application/javascript application/xml+rss image/svg+xml;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$fwd_proto;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_read_timeout 120s;
    }
}
NGINX
fi
ln -sf /etc/nginx/sites-available/magazine /etc/nginx/sites-enabled/magazine
rm -f /etc/nginx/sites-enabled/default
nginx -t 2>/dev/null || { nginx -t; exit 1; }
systemctl enable nginx >/dev/null 2>&1 || true
if ! systemctl reload-or-restart nginx; then
  err "nginx did not start. Another program may be using port 80:"
  ss -ltnp 'sport = :80' >&2 || true
  exit 1
fi
ok "nginx proxies :80 → :3000"

# ── 7. Firewall ─────────────────────────────────────────────────────
say "Enabling firewall (SSH, 80, 443)"
# Every port SSH listens on: with only 22 open a server with another SSH port
# would lock its owner out.
SSH_PORTS="$({
  echo 22
  sshd -T 2>/dev/null | awk '$1 == "port" {print $2}'
  systemctl show ssh.socket -p Listen 2>/dev/null | grep -oE ':[0-9]+ ' | tr -d ': '
  if [[ -n "${SSH_CONNECTION:-}" ]]; then echo "${SSH_CONNECTION##* }"; fi
} | grep -xE '[0-9]+' | sort -un)"
for port in $SSH_PORTS; do ufw allow "${port}/tcp" >/dev/null; done
ufw allow 80/tcp >/dev/null; ufw allow 443/tcp >/dev/null
ufw --force enable >/dev/null
ok "UFW active, SSH ports: $(echo $SSH_PORTS)"

# ── Done ────────────────────────────────────────────────────────────
say "Installation complete!"
echo "  Store:        ${PUBLIC_URL}"  # NOSONAR shell:S5332 — HTTP only until certbot / domain
echo "  Admin panel:  ${PUBLIC_URL}/admin"  # NOSONAR shell:S5332
echo ""
echo "  Service:      systemctl status magazine"
echo "  Logs:         journalctl -u magazine -f"
echo "  DB password:  ${DB_PASS_FILE}"
if [[ -n "${DOMAIN:-}" ]]; then
  echo ""
  echo "  HTTPS: apt install certbot python3-certbot-nginx && certbot --nginx -d ${DOMAIN}"
fi
