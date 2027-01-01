#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────
# Magazine 3.0 — установка готового образа с GHCR в одну команду.
# Исходный код и сборка НЕ нужны: скрипт сам скачивает образ и всё настроит.
#
#   curl -fsSL https://raw.githubusercontent.com/vasdko4/universal-crm-ua/main/install.sh | bash
#
# Что делает на чистой виртуальной машине (Ubuntu/Debian):
#   0. Готовит ОС: пакеты, timezone Europe/Kyiv, swap на слабом VPS,
#      Docker + Compose, firewall (22/80/443; FTP-порты — только при ENABLE_FTP=1)
#   1. Спрашивает домен (Enter — пропустить: магазин только локально, через SSH-туннель)
#   2. Генерирует .env с секретами и паролями (БД, auth; FTP — только при ENABLE_FTP=1)
#   3. Скачивает образ ghcr.io/vasdko4/universal-crm-ua:latest и запускает всё
#   4. При указанном домене поднимает Caddy с автоматическим HTTPS
#
# Неинтерактивно: DOMAIN=shop.example.com bash install.sh
# Другая версия:  IMAGE=ghcr.io/vasdko4/universal-crm-ua:3.0.0 bash install.sh
# Пропустить hardening ОС: SKIP_VM_SETUP=1 bash install.sh
# Включить FTP-доступ к загрузкам: ENABLE_FTP=1 bash install.sh
#
# ПОЧЕМУ ghcr.io, А НЕ Docker Hub: release.yml (CI) публикует каждый
# релиз в GitHub Container Registry всегда; в Docker Hub — только если
# в секретах репозитория заданы DOCKERHUB_USERNAME/DOCKERHUB_TOKEN. Без
# них jastindle/magazineuakraine на Docker Hub просто не обновляется, и
# сервер годами тянет один и тот же старый образ, хотя `docker compose
# pull` не сообщает об этом никакой ошибкой. ghcr.io/vasdko4/... гарантированно
# в ногу с последним тегом версии.
# ─────────────────────────────────────────────────────────────────────
set -euo pipefail

IMAGE="${IMAGE:-ghcr.io/vasdko4/universal-crm-ua:latest}"
INSTALL_DIR="${INSTALL_DIR:-$HOME/magazine}"
SKIP_VM_SETUP="${SKIP_VM_SETUP:-0}"
# FTP по умолчанию выключен (opt-in): ENABLE_FTP=1 — включить.
ENABLE_FTP="${ENABLE_FTP:-0}"

RED='\033[0;31m'; GREEN='\033[0;32m'; CYAN='\033[0;36m'; BOLD='\033[1m'; NC='\033[0m'
say()  { printf "\n${CYAN}${BOLD}── %s${NC}\n" "$1"; }
ok()   { printf "${GREEN}✓ %s${NC}\n" "$1"; }
err()  { printf "${RED}✗ %s${NC}\n" "$1" >&2; }
warn() { printf "  ⚠ %s\n" "$1"; }

as_root() {
  if [[ "$(id -u)" = "0" ]]; then
    "$@"
  elif command -v sudo >/dev/null 2>&1; then
    # sudo не передаёт окружение, а без этих переменных apt задаёт вопросы.
    sudo env DEBIAN_FRONTEND=noninteractive NEEDRESTART_MODE=a "$@"
  else
    return 1
  fi
}

docker_bin() {
  if docker info >/dev/null 2>&1; then
    docker "$@"
  elif command -v sudo >/dev/null 2>&1 && sudo docker info >/dev/null 2>&1; then
    sudo docker "$@"
  else
    docker "$@"
  fi
}

# На свежем сервере apt первые минуты занят автообновлением: ждём до 5 минут.
apt_update() {
  local i out
  for i in $(seq 1 30); do
    if out="$(as_root env LC_ALL=C apt-get update -qq 2>&1)"; then return 0; fi
    if [[ "$out" != *"lock"* ]]; then break; fi
    sleep 10
  done
  printf '%s\n' "$out" >&2
}

# Порты, на которых сейчас слушает SSH. Если открыть в UFW только 22, сервер
# с другим портом SSH станет недоступен.
ssh_ports() {
  {
    echo 22
    as_root sshd -T 2>/dev/null | awk '$1 == "port" {print $2}'
    as_root systemctl show ssh.socket -p Listen 2>/dev/null | grep -oE ':[0-9]+ ' | tr -d ': '
    if [[ -n "${SSH_CONNECTION:-}" ]]; then echo "${SSH_CONNECTION##* }"; fi
  } | grep -xE '[0-9]+' | sort -un
}

allow_ssh() {
  local port
  for port in $(ssh_ports); do
    as_root ufw allow "${port}/tcp" >/dev/null 2>&1 || true
  done
}

# Записывает KEY=value в .env: меняет строку или добавляет её.
set_env() {
  local tmp
  tmp="$(grep -v "^$1=" .env || true)"
  printf '%s\n%s=%s\n' "$tmp" "$1" "$2" > .env
}

env_value() { grep -E "^$1=" .env 2>/dev/null | tail -1 | cut -d= -f2- || true; }

clean_domain() {
  local d="${1#https://}"
  d="${d#http://}"
  printf '%s' "${d%%/*}"
}

# Домен, заданный при повторном запуске, раньше молча не применялся.
apply_domain() {
  local domain
  domain="$(clean_domain "${DOMAIN:-}")"
  if [[ -z "$domain" ]] || [[ "$domain" = "$(env_value DOMAIN)" ]]; then return 0; fi
  set_env DOMAIN "$domain"
  set_env BETTER_AUTH_URL "https://${domain}"
  set_env NEXT_PUBLIC_SITE_URL "https://${domain}"
  ok "Домен магазина: ${domain}"
}

# Профили хранятся в .env: переменную окружения sudo отбрасывает, и Caddy не
# запускался, а `docker compose up -d` после `down` поднимал магазин без него.
save_profiles() {
  local profiles=""
  if [[ -n "$(env_value FTP_PASSWORD)" ]] && { [[ "${ENABLE_FTP:-0}" = "1" ]] || [[ ",$(env_value COMPOSE_PROFILES)," = *,ftp,* ]]; }; then
    profiles="ftp"
  fi
  if [[ -n "$(env_value DOMAIN)" ]]; then profiles="${profiles:+${profiles},}proxy"; fi
  set_env COMPOSE_PROFILES "$profiles"
}

# ── 0. Подготовка виртуальной машины ────────────────────────────────
harden_vm() {
  [[ "$(uname -s)" = "Linux" ]] || return 0
  [[ "$SKIP_VM_SETUP" = "1" ]] && { ok "SKIP_VM_SETUP=1 — подготовка ОС пропущена"; return 0; }

  say "Подготовка виртуальной машины"

  if ! as_root true >/dev/null 2>&1; then
    warn "Нет root/sudo — пропускаю пакеты, swap и firewall. Нужны Docker и Compose."
    return 0
  fi

  export DEBIAN_FRONTEND=noninteractive
  if command -v apt-get >/dev/null 2>&1; then
    apt_update
    as_root apt-get -o DPkg::Lock::Timeout=300 install -y -qq curl ca-certificates gnupg openssl ufw >/dev/null || true
  fi

  if command -v timedatectl >/dev/null 2>&1; then
    as_root timedatectl set-timezone Europe/Kyiv >/dev/null 2>&1 || true
    ok "Часовой пояс: $(cat /etc/timezone 2>/dev/null || echo Europe/Kyiv)"
  fi

  if [[ -r /proc/meminfo ]]; then
    TOTAL_MEM_MB="$(awk '/MemTotal/ {print int($2/1024)}' /proc/meminfo)"
    SWAP_COUNT="$(swapon --show=NAME --noheadings 2>/dev/null | wc -l | tr -d ' ')"
    if [[ "${SWAP_COUNT:-0}" -eq 0 ]] && [[ "${TOTAL_MEM_MB:-0}" -lt 4000 ]]; then
      SWAP_FILE=/swapfile
      if [[ ! -f "$SWAP_FILE" ]]; then
        as_root fallocate -l 2G "$SWAP_FILE" 2>/dev/null \
          || as_root dd if=/dev/zero of="$SWAP_FILE" bs=1M count=2048 status=none
        as_root chmod 600 "$SWAP_FILE"
        as_root mkswap "$SWAP_FILE" >/dev/null
      fi
      as_root swapon "$SWAP_FILE" 2>/dev/null || true
      if [[ -f /etc/fstab ]] && ! grep -q "$SWAP_FILE" /etc/fstab; then
        echo "$SWAP_FILE none swap sw 0 0" | as_root tee -a /etc/fstab >/dev/null
      fi
      ok "Swap 2G ($SWAP_FILE) — RAM было ${TOTAL_MEM_MB}MB"
    else
      ok "Swap не нужен (RAM ${TOTAL_MEM_MB:-?}MB или swap уже есть)"
    fi
  fi

  if [[ -d /etc/sysctl.d ]]; then
    printf 'vm.swappiness=10\n' | as_root tee /etc/sysctl.d/99-magazine.conf >/dev/null
    as_root sysctl -p /etc/sysctl.d/99-magazine.conf >/dev/null 2>&1 || true
  fi

  if command -v apt-get >/dev/null 2>&1; then
    as_root apt-get -o DPkg::Lock::Timeout=300 install -y -qq unattended-upgrades >/dev/null 2>&1 || true
    as_root dpkg-reconfigure -f noninteractive unattended-upgrades >/dev/null 2>&1 || true
  fi

  if [[ -d /etc/systemd/journald.conf.d ]] || mkdir -p /tmp; then
    as_root mkdir -p /etc/systemd/journald.conf.d 2>/dev/null || true
    if [[ -d /etc/systemd/journald.conf.d ]]; then
      printf '[Journal]\nSystemMaxUse=200M\n' | as_root tee /etc/systemd/journald.conf.d/99-magazine.conf >/dev/null
    fi
  fi

  ok "ОС подготовлена"
}

open_firewall() {
  [[ "$(uname -s)" = "Linux" ]] || return 0
  command -v ufw >/dev/null 2>&1 || return 0
  as_root true >/dev/null 2>&1 || return 0

  say "Firewall (UFW)"
  allow_ssh
  as_root ufw allow 80/tcp >/dev/null 2>&1 || true
  as_root ufw allow 443/tcp >/dev/null 2>&1 || true
  # Порт 3000 НЕ открываем: приложение слушает только 127.0.0.1:3000
  # (см. docker-compose.yml ниже), наружу его отдаёт только Caddy
  # (80/443) при заданном домене; без домена — только SSH-туннель.
  # FTP-порты открываем только когда FTP реально включён: задан
  # ENABLE_FTP=1 И в .env есть FTP_PASSWORD (см. раздел 3).
  if [[ "${ENABLE_FTP:-0}" = "1" ]] && [[ -f .env ]] && grep -qE '^FTP_PASSWORD=.+' .env; then
    as_root ufw allow 21/tcp >/dev/null 2>&1 || true
    as_root ufw allow 21000:21010/tcp >/dev/null 2>&1 || true
  fi
  as_root ufw --force enable >/dev/null 2>&1 || true
  ok "UFW: открыты SSH ($(ssh_ports | paste -sd, -)), 80, 443"
}

install_docker() {
  say "Проверка Docker"

  if ! command -v docker &>/dev/null; then
    if [[ "$(uname -s)" != "Linux" ]]; then
      err "Docker не найден!"
      echo "  Установите Docker: curl -fsSL https://get.docker.com | sh"
      exit 1
    fi
    say "Установка Docker (get.docker.com)"
    if ! as_root true >/dev/null 2>&1; then
      err "Для установки Docker нужен root или sudo."
      echo "  Установите Docker: curl -fsSL https://get.docker.com | sh"
      exit 1
    fi
    curl -fsSL --proto '=https' --tlsv1.2 https://get.docker.com | as_root sh
    if command -v systemctl &>/dev/null; then
      as_root systemctl enable --now docker || true
    fi
    if [[ "$(id -u)" != "0" ]] && command -v usermod >/dev/null 2>&1; then
      as_root usermod -aG docker "$USER" || true
    fi
    ok "Docker установлен"
  fi

  # Демон может подняться не сразу после enable --now.
  for i in $(seq 1 30); do
    if docker_bin info >/dev/null 2>&1; then
      break
    fi
    if [[ "$i" -eq 30 ]]; then
      err "Docker-демон не запущен (или нужен sudo / повторный вход в группу docker)."
      echo "  Попробуйте: sudo systemctl start docker"
      echo "  Если ставили Docker только что — выйдите из SSH и зайдите снова."
      exit 1
    fi
    sleep 1
  done

  if ! docker_bin compose version >/dev/null 2>&1; then
    err "Docker Compose не найден (нужен docker compose v2+)."
    echo "  На Ubuntu: sudo apt-get install -y docker-compose-plugin"
    exit 1
  fi
  ok "Docker готов"
}

# При `curl | bash` скрипт читается по мере выполнения: команда, которая читает
# stdin, съела бы его остаток, а обрыв загрузки выполнил бы половину. Функцию
# bash читает целиком.
main() {
harden_vm
install_docker

# ── 2. Каталог установки ────────────────────────────────────────────
mkdir -p "$INSTALL_DIR"
cd "$INSTALL_DIR"

# ── 3. .env с доменом и секретами ───────────────────────────────────
say "Настройка окружения"

if [[ ! -f .env ]]; then
  # При `curl | bash` stdin занят пайпом — читаем ответ с терминала.
  if [[ -z "${DOMAIN:-}" ]] && [[ -r /dev/tty ]]; then
    echo ""
    echo "  Укажите домен, на котором будет работать магазин"
    echo "  (например: shop.example.com). Enter — пропустить (без домена — только локально, через SSH-туннель)."
    read -r -p "  Домен: " DOMAIN < /dev/tty || DOMAIN=""
  fi
  DOMAIN="$(clean_domain "${DOMAIN:-}")"

  PUBLIC_IP="$(curl -fsS4 --max-time 5 https://api.ipify.org 2>/dev/null || true)"
  if [[ -z "$PUBLIC_IP" ]]; then
    PUBLIC_IP="$(curl -fsS4 --max-time 5 https://ifconfig.me 2>/dev/null || true)"
  fi
  if [[ -z "$PUBLIC_IP" ]]; then
    PUBLIC_IP="$(hostname -I 2>/dev/null | awk '{print $1}')"
  fi

  if [[ -n "$DOMAIN" ]]; then
    PUBLIC_URL="https://${DOMAIN}"
  else
    # Без домена приложение слушает только 127.0.0.1:3000, поэтому адрес —
    # localhost: открыть магазин можно через SSH-туннель
    # (ssh -L 3000:localhost:3000 <user>@<server-ip>).
    PUBLIC_URL="http://localhost:3000"
  fi

  gen_secret()   { if command -v openssl &>/dev/null; then openssl rand -base64 32; else head -c 32 /dev/urandom | base64; fi; }
  gen_password() { if command -v openssl &>/dev/null; then openssl rand -hex 16; else head -c 16 /dev/urandom | od -An -tx1 | tr -d ' \n'; fi; }

  # FTP по умолчанию ВЫКЛЮЧЕН (opt-in): адрес для пассивного режима
  # вычисляем только при ENABLE_FTP=1, иначе FTP_ADDRESS остаётся пустым.
  FTP_ADDRESS=""
  if [[ "$ENABLE_FTP" = "1" ]]; then
    # FTP passive mode needs the server's real public IP, not the domain: most
    # domains are proxied (Cloudflare etc.), and FTP data connections can't
    # traverse an HTTP(S) reverse proxy the way the app's own traffic does.
    FTP_ADDRESS="$PUBLIC_IP"
    if [[ -z "$FTP_ADDRESS" ]]; then
      FTP_ADDRESS="$DOMAIN"
      [[ -n "$DOMAIN" ]] && warn "Не удалось определить публичный IP сервера — FTP_ADDRESS временно указывает на домен ${DOMAIN}. Если домен проксируется (например, через Cloudflare), FTP не будет работать: замените FTP_ADDRESS в .env на реальный IP сервера и перезапустите контейнер ftp."
    fi
  fi

  # Generate the one-time setup token first so it can be written to both
  # .env (for docker-compose) and .setup-token (fallback file mounted into
  # the app container — the app reads it if SETUP_TOKEN env is missing,
  # e.g. when the container wasn't recreated after .env changed).
  SETUP_TOKEN_VALUE=$(if command -v openssl &>/dev/null; then openssl rand -hex 32; else head -c 32 /dev/urandom | od -An -tx1 | tr -d ' \n'; fi)
  printf '%s' "$SETUP_TOKEN_VALUE" > .setup-token
  chmod 600 .setup-token

  # FTP — opt-in: учётные данные генерируем только при ENABLE_FTP=1.
  # Иначе в .env пишутся закомментированные строки, ftp-профиль не
  # стартует, а FTP-порты не открываются (см. open_firewall и раздел 5).
  if [[ "$ENABLE_FTP" = "1" ]]; then
    FTP_USER_LINE="FTP_USER=unicrm"
    FTP_PASSWORD_LINE="FTP_PASSWORD=$(gen_password)"
    FTP_ADDRESS_LINE="FTP_ADDRESS=${FTP_ADDRESS}"
  else
    FTP_USER_LINE="# FTP выключен (opt-in): запустите с ENABLE_FTP=1,"
    FTP_PASSWORD_LINE="# чтобы сгенерировать FTP_USER/FTP_PASSWORD в .env"
    FTP_ADDRESS_LINE="# FTP_ADDRESS= — внешний IP/домен для пассивного режима FTP"
  fi

  cat > .env <<ENVEOF
# Сгенерировано автоматически скриптом install.sh (Magazine 3.0)
BETTER_AUTH_URL=${PUBLIC_URL}
NEXT_PUBLIC_SITE_URL=${PUBLIC_URL}
BETTER_AUTH_SECRET=$(gen_secret)
CRON_SECRET=$(gen_secret)
SETUP_TOKEN=${SETUP_TOKEN_VALUE}
DB_USER=universalcrm
POSTGRES_PASSWORD=$(gen_password)
${FTP_USER_LINE}
${FTP_PASSWORD_LINE}
${FTP_ADDRESS_LINE}
DOMAIN=${DOMAIN}
UPDATER_SECRET=$(gen_secret)
COMPOSE_PROJECT_NAME=magazine
ENVEOF
  chmod 600 .env
  ok "Файл .env создан: адрес ${PUBLIC_URL}, секреты и пароли сгенерированы"
else
  ok "Файл .env уже существует — используем его"
  apply_domain
  if [[ "$ENABLE_FTP" = "1" ]] && [[ -z "$(env_value FTP_PASSWORD)" ]]; then
    set_env FTP_USER unicrm
    set_env FTP_PASSWORD "$(openssl rand -hex 16)"
    set_env FTP_ADDRESS "$(curl -fsS4 --max-time 5 https://api.ipify.org 2>/dev/null || hostname -I | awk '{print $1}')"
  fi
  # Без файла Docker создал бы на его месте каталог.
  if [[ ! -e .setup-token ]]; then (umask 077; env_value SETUP_TOKEN > .setup-token); fi
fi
save_profiles

# 3.4.109: nightly backups are encrypted (AES-256-GCM) — they need
# BACKUP_ENCRYPTION_KEY. A fresh install gets it here; an .env from an
# older install gets it here too (once — this block is a no-op when the
# key already exists). The key is printed ONCE below: store it in a
# password manager AND an offline copy. Without it, encrypted backups
# (.jsonl.gz.enc) are UNRECOVERABLE — see docs/db-backup.md. Never copy
# the key into tickets or logs. (The app container must also receive the
# key via docker-compose.yml `app.environment`.)
if ! grep -q '^BACKUP_ENCRYPTION_KEY=' .env 2>/dev/null; then
  BACKUP_KEY_VALUE=$(if command -v openssl &>/dev/null; then openssl rand -base64 32; else head -c 32 /dev/urandom | base64; fi)
  BACKUP_KEY_ID_VALUE=$(date -u +%Y-%m 2>/dev/null || echo current)
  printf '%s\n' "BACKUP_ENCRYPTION_KEY=${BACKUP_KEY_VALUE}" >> .env
  printf '%s\n' "BACKUP_ENCRYPTION_KEY_ID=${BACKUP_KEY_ID_VALUE}" >> .env
  chmod 600 .env
  echo ""
  echo "BACKUP_ENCRYPTION_KEY (keyId ${BACKUP_KEY_ID_VALUE}) — напечатан ОДИН РАЗ, сохраните его в менеджер паролей И в офлайн-копию:"
  echo "  ${BACKUP_KEY_VALUE}"
  echo "Без этого ключа зашифрованные бэкапы (.jsonl.gz.enc) восстановить НЕВОЗМОЖНО — см. docs/db-backup.md. Не копируйте ключ в тикеты и логи."
fi
if grep -q '^BACKUP_ENCRYPTION_KEY=' .env 2>/dev/null && ! grep -q '^BACKUP_ENCRYPTION_KEY_ID=' .env 2>/dev/null; then
  printf '%s\n' "BACKUP_ENCRYPTION_KEY_ID=$(date -u +%Y-%m 2>/dev/null || echo current)" >> .env
fi

# Sidecar for one-click updates from /admin/updates. install.sh does not
# clone the repo, so write updater.py next to the generated compose file.
mkdir -p scripts
cat > scripts/updater.py <<'PYEOF'
#!/usr/bin/env python3
"""Tiny internal-only HTTP sidecar that lets the admin panel trigger a
self-update ("docker compose pull && up -d app") without ever giving the
main `app` container access to the Docker socket.

Runs as its own docker-compose service (see docker-compose.yml, service
`updater`) with the Docker socket mounted read-write and this repo's
docker-compose.yml mounted read-only. Not published to the host — only
reachable from other containers on the compose network, and only accepts
requests carrying the shared UPDATER_SECRET.

Endpoints:
  GET  /health  -> 200 "ok"                      (no auth, for healthchecks)
  POST /update  -> 202 {"status":"started"}      (requires X-Updater-Secret)
                   kicks off `docker compose pull app && up -d app` in a
                   background thread and returns immediately; the caller
                   (admin panel) doesn't wait for the pull/restart to finish.
"""

import hmac
import os
import subprocess
import threading
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

SECRET = os.environ.get("UPDATER_SECRET", "")
PORT = int(os.environ.get("PORT", "8787"))
# Default to loopback so CodeQL BindToAllInterfaces is clean. Docker Compose
# overrides BIND_HOST=0.0.0.0 so the sidecar is reachable on the compose network.
BIND_HOST = os.environ.get("BIND_HOST", "127.0.0.1")
COMPOSE_FILE = os.environ.get("COMPOSE_FILE", "/workspace/docker-compose.yml")
PROJECT_DIR = os.environ.get("COMPOSE_PROJECT_DIR", "/workspace")
SERVICE = os.environ.get("APP_SERVICE", "app")

COMPOSE_BASE = ["docker", "compose", "-f", COMPOSE_FILE, "--project-directory", PROJECT_DIR]

# Waits for the container healthcheck, so a version that does not start is noticed.
UP_AND_WAIT = ["up", "-d", "--wait", "--wait-timeout", os.environ.get("UPDATE_WAIT_SECONDS", "300"), SERVICE]

_lock = threading.Lock()
_running = False


def compose_output(*args: str) -> str:
    """First line a compose command prints, or an empty string."""
    out = subprocess.run(COMPOSE_BASE + list(args), check=False, capture_output=True, text=True).stdout.split()
    return out[0] if out else ""


def run_update() -> None:
    global _running
    with _lock:
        if _running:
            return
        _running = True
    try:
        # The running image, to go back to if the new one does not come up.
        image = compose_output("config", "--images", SERVICE)
        previous = compose_output("images", "-q", SERVICE)
        print("[updater] pulling latest image...", flush=True)
        pull = subprocess.run(COMPOSE_BASE + ["pull", SERVICE], check=False)
        print(f"[updater] pull exit={pull.returncode}", flush=True)
        print("[updater] recreating service...", flush=True)
        if pull.returncode != 0:
            print("[updater] done: failure (pull), the running version stays", flush=True)
            return
        up = subprocess.run(COMPOSE_BASE + UP_AND_WAIT, check=False)
        print(f"[updater] up exit={up.returncode}", flush=True)
        if up.returncode != 0 and image and previous:
            print(f"[updater] new version is not healthy, going back to {previous}", flush=True)
            subprocess.run(["docker", "tag", previous, image], check=False)
            back = subprocess.run(COMPOSE_BASE + UP_AND_WAIT, check=False)
            print(f"[updater] rollback exit={back.returncode}", flush=True)
        if up.returncode == 0:
            print("[updater] done: success", flush=True)
        else:
            print("[updater] done: failure", flush=True)
    finally:
        with _lock:
            _running = False


class Handler(BaseHTTPRequestHandler):
    def _json(self, code: int, body: bytes) -> None:
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self) -> None:
        if self.path == "/health":
            self._json(200, b'{"status":"ok"}')
        else:
            self._json(404, b'{"error":"not_found"}')

    def _log_update(self, result: str) -> None:
        # Audit log for every update request (audit F3, 3.4.95): timestamp +
        # source + result. stdout is the sidecar's only log sink.
        ts = datetime.now(timezone.utc).isoformat()
        print(f"[updater] {ts} update {result} from {self.client_address[0]}", flush=True)

    def do_POST(self) -> None:
        if self.path != "/update":
            self._json(404, b'{"error":"not_found"}')
            return
        if not SECRET:
            self._log_update("rejected: not_configured")
            self._json(503, b'{"error":"not_configured"}')
            return
        # Constant-time compare (audit F3, 3.4.95) — plain != leaks the
        # secret through timing.
        if not hmac.compare_digest(self.headers.get("X-Updater-Secret") or "", SECRET):
            self._log_update("rejected: unauthorized")
            self._json(401, b'{"error":"unauthorized"}')
            return
        self._log_update("accepted")
        threading.Thread(target=run_update, daemon=True).start()
        self._json(202, b'{"status":"started"}')

    def log_message(self, fmt: str, *args) -> None:  # noqa: A002
        print("[updater] " + (fmt % args), flush=True)


if __name__ == "__main__":
    print(f"[updater] listening on {BIND_HOST}:{PORT}", flush=True)
    # HTTP on the internal compose network only — the port is not published
    # to the host. TLS would add nothing between two containers.
    ThreadingHTTPServer((BIND_HOST, PORT), Handler).serve_forever()  # NOSONAR python:S5332
PYEOF

# ── 4. docker-compose.yml (образ с GHCR, без сборки) ────────────────
cat > docker-compose.yml <<COMPOSEEOF
services:
  db:
    image: postgres:16-alpine
    container_name: magazine-db
    restart: unless-stopped
    environment:
      # В .env без DB_USER остаётся имя, которое было до 3.4.132: Postgres создаёт
      # роль один раз, с новым именем работающий магазин не откроет свою базу.
      POSTGRES_USER: \${DB_USER:-techno}
      POSTGRES_PASSWORD: \${POSTGRES_PASSWORD:?set POSTGRES_PASSWORD in .env}
      POSTGRES_DB: magazine
    volumes:
      - magazine_pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U \$\$POSTGRES_USER -d magazine"]
      interval: 3s
      timeout: 3s
      retries: 20

  app:
    image: ${IMAGE}
    container_name: magazine-app
    restart: unless-stopped
    depends_on:
      db:
        condition: service_healthy
    ports:
      # Loopback only: напрямую :3000 снаружи недоступен; единственный
      # вход — Caddy (80/443) при заданном домене, без домена — SSH-туннель.
      - "127.0.0.1:3000:3000"
    volumes:
      - magazine_uploads:/app/public/uploads
      # Бэкапы БД (BACKUP_DIR=/app/data/backups) — в отдельном томе,
      # чтобы не терялись при пересоздании контейнера.
      - magazine_backups:/app/data/backups
      # Полный путь: сайдкар updater видит этот каталог как /workspace.
      - ${PWD}/.setup-token:/app/.setup-token:ro
    environment:
      DATABASE_URL: postgres://\${DB_USER:-techno}:\${POSTGRES_PASSWORD}@db:5432/magazine
      BETTER_AUTH_SECRET: \${BETTER_AUTH_SECRET:?set BETTER_AUTH_SECRET in .env}
      # Dedicated key for backup encryption (3.4.109). Passthrough only —
      # backups fail closed when unset, but the container must receive the
      # key install.sh generates, or every backup fails. Retained rotation
      # keys travel the same way (BACKUP_ENCRYPTION_KEY_<keyId>).
      BACKUP_ENCRYPTION_KEY: \${BACKUP_ENCRYPTION_KEY:-}
      BACKUP_ENCRYPTION_KEY_ID: \${BACKUP_ENCRYPTION_KEY_ID:-}
      BACKUP_S3_BUCKET: \${BACKUP_S3_BUCKET:-}
      APP_ENCRYPTION_KEY: \${APP_ENCRYPTION_KEY:-}
      BETTER_AUTH_URL: \${BETTER_AUTH_URL:-http://localhost:3000}
      CRON_SECRET: \${CRON_SECRET:?set CRON_SECRET in .env (openssl rand -base64 32)}
      NEXT_PUBLIC_SITE_URL: \${NEXT_PUBLIC_SITE_URL:-}
      UPDATER_URL: \${UPDATER_URL:-http://updater:8787}
      UPDATER_SECRET: \${UPDATER_SECRET:-}
      SETUP_TOKEN: \${SETUP_TOKEN:-}
      # Необязательные настройки из .env.example: в контейнер попадает только
      # то, что перечислено здесь.
      APP_URL: \${APP_URL:-}
      TRUSTED_PROXIES: \${TRUSTED_PROXIES:-}
      DB_POOL_MAX: \${DB_POOL_MAX:-}
      NOVA_POSHTA_API_KEY: \${NOVA_POSHTA_API_KEY:-}
      GOOGLE_CLIENT_ID: \${GOOGLE_CLIENT_ID:-}
      GOOGLE_CLIENT_SECRET: \${GOOGLE_CLIENT_SECRET:-}
      DKIM_PRIVATE_KEY: \${DKIM_PRIVATE_KEY:-}
      SMTP_PASSWORD: \${SMTP_PASSWORD:-}
      UPSTASH_REDIS_REST_URL: \${UPSTASH_REDIS_REST_URL:-}
      UPSTASH_REDIS_REST_TOKEN: \${UPSTASH_REDIS_REST_TOKEN:-}
      DISABLE_SESSION_BINDING: \${DISABLE_SESSION_BINDING:-}
      PROMO_POPUP_ENABLED: \${PROMO_POPUP_ENABLED:-}
      DB_SSL_CA: \${DB_SSL_CA:-}
      GA4_MEASUREMENT_ID: \${GA4_MEASUREMENT_ID:-}
      GA4_API_SECRET: \${GA4_API_SECRET:-}
      ANOMALY_ZERO_ORDER_HOURS: \${ANOMALY_ZERO_ORDER_HOURS:-}
      ANOMALY_DAY_START: \${ANOMALY_DAY_START:-}
      ANOMALY_DAY_END: \${ANOMALY_DAY_END:-}
      ANOMALY_CANCEL_SPIKE_MULTIPLIER: \${ANOMALY_CANCEL_SPIKE_MULTIPLIER:-}
      ANOMALY_CANCEL_SPIKE_MIN: \${ANOMALY_CANCEL_SPIKE_MIN:-}
      GOOGLE_ADS_DEVELOPER_TOKEN: \${GOOGLE_ADS_DEVELOPER_TOKEN:-}
      GOOGLE_ADS_CLIENT_ID: \${GOOGLE_ADS_CLIENT_ID:-}
      GOOGLE_ADS_CLIENT_SECRET: \${GOOGLE_ADS_CLIENT_SECRET:-}
      GOOGLE_ADS_REFRESH_TOKEN: \${GOOGLE_ADS_REFRESH_TOKEN:-}
      GOOGLE_ADS_CUSTOMER_ID: \${GOOGLE_ADS_CUSTOMER_ID:-}
      GOOGLE_ADS_CONVERSION_ACTION_ID: \${GOOGLE_ADS_CONVERSION_ACTION_ID:-}
    command: >
      sh -c "node scripts/db-setup.mjs && node server.js"
    healthcheck:
      test: ["CMD", "node", "-e", "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]
      interval: 10s
      timeout: 5s
      retries: 18
      start_period: 40s

  updater:
    image: python:3.12-alpine
    container_name: magazine-updater
    restart: unless-stopped
    volumes:
      - /var/run/docker.sock:/var/run/docker.sock
      - .:/workspace:ro
    working_dir: /workspace
    environment:
      UPDATER_SECRET: \${UPDATER_SECRET:-}
      COMPOSE_PROJECT_NAME: \${COMPOSE_PROJECT_NAME:-magazine}
      BIND_HOST: "0.0.0.0"
    command: >
      sh -c "apk add --no-cache docker-cli docker-cli-compose >/dev/null 2>&1 && python3 scripts/updater.py"

  # FTP (opt-in): запускается только с профилем "ftp", который install.sh
  # включает только при ENABLE_FTP=1 и заданном FTP_PASSWORD в .env.
  ftp:
    image: delfer/alpine-ftp-server@sha256:b27013e7436cea343826ba7edb77aa3a8b2d22df14e366b82d10a3b0b5ecc880
    container_name: magazine-ftp
    restart: unless-stopped
    profiles: ["ftp"]
    ports:
      # FTP шлёт пароль открытым текстом: FTP_BIND ограничивает его VPN/LAN.
      - "\${FTP_BIND:-0.0.0.0}:21:21"
      - "\${FTP_BIND:-0.0.0.0}:21000-21010:21000-21010"
    environment:
      USERS: "\${FTP_USER:-unicrm}|\${FTP_PASSWORD:-}|/ftp/uploads"
      ADDRESS: \${FTP_ADDRESS:-}
      MIN_PORT: "21000"
      MAX_PORT: "21010"
    volumes:
      - magazine_uploads:/ftp/uploads

  caddy:
    image: caddy:2-alpine
    container_name: magazine-caddy
    restart: unless-stopped
    profiles: ["proxy"]
    ports:
      - "80:80"
      - "443:443"
    # Behind Cloudflare the address Caddy sees is Cloudflare's. From these
    # networks, and from nobody else, it accepts the visitor's address.
    # Same list as lib/net/cloudflare-ips.ts (tested).
    environment:
      DOMAIN: \${DOMAIN:-localhost}
      CLOUDFLARE_IPS: >-
        173.245.48.0/20 103.21.244.0/22 103.22.200.0/22 103.31.4.0/22 141.101.64.0/18
        108.162.192.0/18 190.93.240.0/20 188.114.96.0/20 197.234.240.0/22 198.41.128.0/17
        162.158.0.0/15 104.16.0.0/13 104.24.0.0/14 172.64.0.0/13 131.0.72.0/22 2400:cb00::/32
        2606:4700::/32 2803:f800::/32 2405:b500::/32 2405:8100::/32 2a06:98c0::/29
        2c0f:f248::/32
    command:
      - sh
      - -c
      - |
        printf '{\n\tservers {\n\t\ttrusted_proxies static %s\n\t}\n}\n\n%s {\n\treverse_proxy app:3000\n}\n' "\$\$CLOUDFLARE_IPS" "\$\$DOMAIN" > /etc/caddy/Caddyfile
        exec caddy run --config /etc/caddy/Caddyfile --adapter caddyfile
    depends_on:
      - app
    volumes:
      - magazine_caddy_data:/data
      - magazine_caddy_config:/config

volumes:
  magazine_pgdata:
  magazine_uploads:
  magazine_backups:
  magazine_caddy_data:
  magazine_caddy_config:
COMPOSEEOF
ok "docker-compose.yml создан (образ: ${IMAGE})"

open_firewall

# ── 5. Запуск ───────────────────────────────────────────────────────
say "Скачивание образа и запуск (1-3 минуты)"

set +e
docker_bin compose pull
PULL_RC=$?
docker_bin compose up -d
UP_RC=$?
set -e
if [[ "$PULL_RC" -ne 0 ]] || [[ "$UP_RC" -ne 0 ]]; then
  err "Не удалось скачать образ или запустить контейнеры (pull=$PULL_RC up=$UP_RC)."
  docker_bin compose logs --tail=80 app db || true
  exit 1
fi

printf "Ожидание готовности"
READY=0
for i in $(seq 1 90); do
  if curl -sf http://127.0.0.1:3000/api/health &>/dev/null; then
    printf '\n'; ok "Приложение готово!"; READY=1; break
  fi
  printf '.'
  sleep 3
done
if [[ "$READY" != "1" ]]; then
  printf '\n'
  err "Превышено время ожидания. Логи:"
  docker_bin compose logs --tail=80 app db || true
  exit 1
fi

# ── Итог ────────────────────────────────────────────────────────────
SITE_URL="$(grep -E '^BETTER_AUTH_URL=' .env | cut -d= -f2- || true)"
SITE_URL="${SITE_URL:-http://localhost:3000}"
SETUP_TOKEN_SHOW="$(grep -E '^SETUP_TOKEN=' .env | cut -d= -f2- || true)"
SETUP_TOKEN_URL="$(python3 -c 'import urllib.parse,sys; print(urllib.parse.quote(sys.argv[1], safe=""))' "${SETUP_TOKEN_SHOW}" 2>/dev/null || printf '%s' "${SETUP_TOKEN_SHOW}")"
FTP_USER_SHOW="$(grep -E '^FTP_USER=' .env | cut -d= -f2- || true)"
FTP_PASS_SHOW="$(grep -E '^FTP_PASSWORD=' .env | cut -d= -f2- || true)"
DOMAIN_SHOW="$(grep -E '^DOMAIN=' .env | cut -d= -f2- || true)"
echo ""
printf "${GREEN}${BOLD}"
echo "  ╔═══════════════════════════════════════════════╗"
echo "  ║       🎉 МАГАЗИН 3.0 УСПЕШНО УСТАНОВЛЕН! 🎉      ║"
echo "  ╚═══════════════════════════════════════════════╝"
printf "${NC}"
echo ""
echo "  Магазин:   ${SITE_URL}"
if [[ -n "${SETUP_TOKEN_SHOW}" ]]; then
  echo "  Мастер:    ${SITE_URL%/}/setup?token=${SETUP_TOKEN_URL}"
  echo ""
  echo "  Откройте ссылку мастера — токен уже в ней, поле заполнять не нужно."
else
  echo ""
  echo "  При первом заходе вас перенаправит на мастер установки."
  echo "  Если спросит токен — он в .env (SETUP_TOKEN) или в логе:"
  echo "    docker compose logs app | grep 'one-time install token'"
fi
if [[ -n "${DOMAIN_SHOW}" ]]; then
  echo ""
  echo "  HTTPS: встроенный прокси Caddy сам получит SSL-сертификат"
  echo "  Let's Encrypt для ${DOMAIN_SHOW} (nginx настраивать не нужно)."
  echo "  Убедитесь, что A-запись домена указывает на IP этого сервера"
  echo "  и порты 80/443 открыты."
fi
if [[ -z "${DOMAIN_SHOW}" ]]; then
  echo ""
  echo "  Без домена магазин доступен ТОЛЬКО с этого сервера (localhost:3000):"
  echo "  порт 3000 наружу не публикуется. Откройте его со своего компьютера"
  echo "  через SSH-туннель и заходите на http://localhost:3000:"
  echo "    ssh -L 3000:localhost:3000 <пользователь>@<IP-сервера>"
fi
if [[ -n "${FTP_PASS_SHOW}" ]]; then
  echo ""
  echo "  FTP-доступ к загрузкам (фото товаров):"
  echo "    Пользователь: ${FTP_USER_SHOW:-unicrm}"
  echo "    Пароль:       ${FTP_PASS_SHOW}"
fi
echo ""
echo "  Файлы установки: ${INSTALL_DIR} (пароли — в .env, не удаляйте его)."
echo "  Данные (БД + загрузки) — в Docker-томах на этой машине."
echo ""
echo "  Полезные команды (выполнять из ${INSTALL_DIR}):"
echo "    docker compose logs -f app   — логи приложения"
echo "    docker compose down          — остановить"
echo "    docker compose pull && docker compose up -d  — обновить версию"
echo ""
}

main "$@"
