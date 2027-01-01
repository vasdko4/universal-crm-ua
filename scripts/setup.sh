#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────
# Universal Magazine — one-command local setup.
#
#   bash scripts/setup.sh
#
# What it does (default — clean install configured via the web wizard):
#   1. Creates .env.local (mode 0600, with generated BETTER_AUTH_SECRET,
#      CRON_SECRET and BACKUP_ENCRYPTION_KEY) if missing
#   2. Installs npm dependencies with pnpm
#   3. Starts a local Postgres via Docker (docker compose)
#   4. Applies db/schema.sql (empty store — the setup wizard opens on first
#      visit). If a local db/dump.sql snapshot exists (created with
#      `pnpm db:dump`, gitignored), it is restored instead.
#
# Flags:
#   --schema   (default) Apply ONLY the empty schema, configure via the wizard.
#   --seed     Apply schema + the built-in demo seed (fake products/orders).
# ─────────────────────────────────────────────────────────────────────
set -euo pipefail

cd "$(dirname "$0")/.."

say() { printf '\n\033[1;36m%s\033[0m\n' "$1"; }
ok()  { printf '\033[1;32m✓ %s\033[0m\n' "$1"; }
err() { printf '\033[1;31m✗ %s\033[0m\n' "$1" >&2; }

# ── 1. Prerequisites ────────────────────────────────────────────────
command -v node >/dev/null || { err "Node.js is required (v20+)."; exit 1; }

if ! command -v pnpm >/dev/null; then
  say "pnpm not found — enabling via corepack"
  corepack enable && corepack prepare pnpm@latest --activate
fi

# ── 2. Environment file ─────────────────────────────────────────────
if [[ ! -f .env.local ]]; then
  say "Creating .env.local"
  cp .env.example .env.local
  # .env.local holds secrets (BETTER_AUTH_SECRET, CRON_SECRET, DATABASE_URL):
  # owner-only from the moment it is created.
  chmod 600 .env.local
  if command -v openssl >/dev/null; then
    SECRET="$(openssl rand -base64 32)"
    CRON_SECRET_VAL="$(openssl rand -base64 32)"
    # By key: a "first match" address (0,/…/) exists only in GNU sed, on macOS
    # both placeholders stayed in place.
    sed -i.bak -e "s#^BETTER_AUTH_SECRET=.*#BETTER_AUTH_SECRET=\"${SECRET}\"#" \
      -e "s#^CRON_SECRET=.*#CRON_SECRET=\"${CRON_SECRET_VAL}\"#" .env.local
    rm -f .env.local.bak
    ok "Generated BETTER_AUTH_SECRET and CRON_SECRET"
  else
    err "openssl not found — set BETTER_AUTH_SECRET and CRON_SECRET in .env.local manually."
  fi
else
  ok ".env.local already exists — keeping it"
fi

# 3.4.109: nightly backups are encrypted (AES-256-GCM) — they need
# BACKUP_ENCRYPTION_KEY in .env.local. An .env.local from an older setup
# has none — generate once (no-op when already present). The key is
# printed ONCE below: store it in a password manager AND an offline copy.
# Without it, encrypted backups (.jsonl.gz.enc) are UNRECOVERABLE —
# see docs/db-backup.md. Never copy the key into tickets or logs.
if ! grep -q '^BACKUP_ENCRYPTION_KEY=' .env.local 2>/dev/null; then
  if command -v openssl >/dev/null; then
    BACKUP_KEY_VAL="$(openssl rand -base64 32)"
    BACKUP_KEY_ID_VAL="$(date -u +%Y-%m 2>/dev/null || echo current)"
    printf '%s\n' "BACKUP_ENCRYPTION_KEY=${BACKUP_KEY_VAL}" >> .env.local
    printf '%s\n' "BACKUP_ENCRYPTION_KEY_ID=${BACKUP_KEY_ID_VAL}" >> .env.local
    chmod 600 .env.local
    echo "Generated BACKUP_ENCRYPTION_KEY (keyId ${BACKUP_KEY_ID_VAL}) — printed once, store it in a password manager AND an offline copy:"
    echo "  ${BACKUP_KEY_VAL}"
    echo "Without this key encrypted backups (.jsonl.gz.enc) are UNRECOVERABLE — see docs/db-backup.md."
  else
    err "openssl not found — set BACKUP_ENCRYPTION_KEY in .env.local manually (openssl rand -base64 32); without it nightly backups fail."
  fi
fi
if grep -q '^BACKUP_ENCRYPTION_KEY=' .env.local 2>/dev/null && ! grep -q '^BACKUP_ENCRYPTION_KEY_ID=' .env.local 2>/dev/null; then
  printf '%s\n' "BACKUP_ENCRYPTION_KEY_ID=$(date -u +%Y-%m 2>/dev/null || echo current)" >> .env.local
fi

# ── 3. Dependencies ─────────────────────────────────────────────────
say "Installing dependencies"
pnpm install

# ── 4. Database ─────────────────────────────────────────────────────
# docker-compose.yml maps host port 5433 -> container 5432. Password lives in
# .env (compose) and is copied into DATABASE_URL in .env.local — never hardcoded.
if [[ ! -f .env ]] || ! grep -q '^POSTGRES_PASSWORD=' .env 2>/dev/null; then
  DB_PASS="$(openssl rand -hex 24 2>/dev/null || head -c 24 /dev/urandom | xxd -p)"
  printf 'DB_USER=universalcrm\nDB_NAME=universalcrm\nPOSTGRES_PASSWORD=%s\n' "$DB_PASS" >> .env
  chmod 600 .env 2>/dev/null || true
  ok "Generated POSTGRES_PASSWORD in .env"
fi
DB_PASS="$(grep '^POSTGRES_PASSWORD=' .env | head -1 | cut -d= -f2-)"
# An .env made before 3.4.133 has no names: its database was created with the old ones.
DB_USER="$(grep '^DB_USER=' .env | head -1 | cut -d= -f2- || true)"
DB_NAME="$(grep '^DB_NAME=' .env | head -1 | cut -d= -f2- || true)"
DB_USER="${DB_USER:-techno}"
DB_NAME="${DB_NAME:-techno_store}"
DOCKER_DB_URL="postgres://${DB_USER}:${DB_PASS}@localhost:5433/${DB_NAME}"

# Compose checks the settings of every service, also of the app that is not
# started here; its real secrets are in .env.local.
compose_db() { BETTER_AUTH_SECRET=unused CRON_SECRET=unused docker compose "$@"; }

if command -v docker >/dev/null && docker compose version >/dev/null 2>&1; then
  say "Starting Postgres (docker compose)"
  compose_db up -d db
  printf 'Waiting for Postgres to be ready'
  for _ in $(seq 1 30); do
    if compose_db exec -T db pg_isready -U "$DB_USER" -d "$DB_NAME" >/dev/null 2>&1; then
      printf '\n'; ok "Postgres is ready"; break
    fi
    printf '.'; sleep 1
  done

  # Point .env.local at the Docker database if DATABASE_URL is still empty.
  # Without this the db:restore/db:setup step below aborts with
  # "DATABASE_URL is not set" on a clean machine.
  if grep -Eq '^DATABASE_URL=("")?$' .env.local; then
    sed -i.bak "s#^DATABASE_URL=.*#DATABASE_URL=\"${DOCKER_DB_URL}\"#" .env.local && rm -f .env.local.bak
    ok "Set DATABASE_URL to the Docker Postgres (localhost:5433)"
  fi
else
  err "Docker not found — skipping DB container."
  echo "  Point DATABASE_URL in .env.local at your own Postgres, then run:"
  echo "  pnpm db:setup"
fi

SCHEMA_ONLY=""
SEED_FLAG=""
for arg in "$@"; do
  [[ "$arg" = "--schema" ]] && SCHEMA_ONLY="1"
  [[ "$arg" = "--seed" ]] && SEED_FLAG="--seed"
done

if [[ -n "$SEED_FLAG" ]]; then
  say "Applying schema + demo seed"
  node --env-file=.env.local scripts/db-setup.mjs --seed
elif [[ -f db/dump.sql ]]; then
  # A local snapshot exists (created with `pnpm db:dump`) — restore it.
  # Note: db/dump.sql is gitignored, it never ships with the repo.
  say "Restoring local snapshot (db/dump.sql)"
  node --env-file=.env.local scripts/db-restore.mjs --reset
else
  # Default: empty schema; the store is configured via the web setup wizard.
  say "Applying database schema (empty — configure via the web wizard)"
  node --env-file=.env.local scripts/db-setup.mjs
fi

say "Setup complete!"
echo "  Start the app with:  pnpm dev"
echo "  Storefront:          http://localhost:3000"
if [[ -n "$SEED_FLAG" ]]; then
  echo "  Demo catalog loaded. Create your admin account via the setup wizard."
else
  echo "  On first visit you'll see the setup wizard to create your admin account."
fi
