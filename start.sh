#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────
# Universal Magazine 3.0 — запуск в одну команду через Docker
#
# Использование:
#   chmod +x start.sh
#   ./start.sh
#   ENABLE_FTP=1 ./start.sh   — включить FTP-доступ к загрузкам (по умолчанию выключен)
#
# Скрипт полностью автоматический:
#   0. На Linux-ВМ: пакеты, timezone, swap, firewall
#   1. Проверяет что Docker установлен и запущен (ставит сам, если нет)
#   2. Генерирует .env файл с безопасными секретами (если не существует)
#   3. Собирает и запускает приложение + базу данных
#   4. Применяет схему БД (мастер установки — при первом заходе)
#
# Для остановки:  docker compose down
# Для удаления данных: docker compose down -v
# ─────────────────────────────────────────────────────────────────────
set -euo pipefail

RED='\033[0;31m'
GREEN='\033[0;32m'
CYAN='\033[0;36m'
BOLD='\033[1m'
NC='\033[0m'

say()  { printf "\n${CYAN}${BOLD}── %s${NC}\n" "$1"; }
ok()   { printf "${GREEN}✓ %s${NC}\n" "$1"; }
err()  { printf "${RED}✗ %s${NC}\n" "$1" >&2; }
info() { printf "  %s\n" "$1"; }

cd "$(dirname "$0")"

# FTP по умолчанию выключен (opt-in): ENABLE_FTP=1 включает генерацию
# FTP_USER/FTP_PASSWORD в .env, ftp-профиль и FTP-порты в firewall.
ENABLE_FTP="${ENABLE_FTP:-0}"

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

# ── 0. Подготовка Linux-ВМ ──────────────────────────────────────────
if [[ "$(uname -s)" = "Linux" ]] && [[ "${SKIP_VM_SETUP:-0}" != "1" ]] && as_root true >/dev/null 2>&1; then
  say "Подготовка виртуальной машины"
  export DEBIAN_FRONTEND=noninteractive
  if command -v apt-get >/dev/null 2>&1; then
    apt_update
    as_root apt-get -o DPkg::Lock::Timeout=300 install -y -qq curl ca-certificates openssl ufw >/dev/null || true
  fi
  command -v timedatectl >/dev/null 2>&1 && as_root timedatectl set-timezone Europe/Kyiv >/dev/null 2>&1 || true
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
      ok "Swap 2G — RAM было ${TOTAL_MEM_MB}MB"
    fi
  fi
fi

# ── 1. Prerequisites ────────────────────────────────────────────────
say "Проверка Docker"

if ! command -v docker &>/dev/null; then
  err "Docker не найден!"
  if [[ "$(uname -s)" = "Linux" ]]; then
    say "Установка Docker (get.docker.com)"
    if ! as_root true >/dev/null 2>&1; then
      echo "  Нужен root/sudo. Установите Docker: curl -fsSL https://get.docker.com | sh"
      exit 1
    fi
    curl -fsSL --proto '=https' --tlsv1.2 https://get.docker.com | as_root sh
    command -v systemctl &>/dev/null && as_root systemctl enable --now docker || true
    [[ "$(id -u)" != "0" ]] && as_root usermod -aG docker "$USER" || true
    ok "Docker установлен"
  else
    echo ""
    echo "  Установите Docker:"
    echo "    • Linux:  curl -fsSL https://get.docker.com | sh"
    echo "    • macOS:  https://docs.docker.com/desktop/mac/install/"
    echo "    • Windows: https://docs.docker.com/desktop/windows/install/"
    echo ""
    exit 1
  fi
fi

for i in $(seq 1 30); do
  docker_bin info >/dev/null 2>&1 && break
  if [[ "$i" -eq 30 ]]; then
    err "Docker-демон не запущен. Запустите Docker Desktop или службу docker."
    exit 1
  fi
  sleep 1
done

if ! docker_bin compose version >/dev/null 2>&1; then
  err "Docker Compose не найден (нужен docker compose v2+)."
  exit 1
fi

ok "Docker готов"

# ── 2. Environment file ─────────────────────────────────────────────
say "Настройка окружения"

if [[ ! -f .env ]]; then
  if [[ -z "${DOMAIN:-}" ]] && [[ -t 0 ]]; then
    echo ""
    echo "  Укажите домен, на котором будет работать магазин"
    echo "  (например: shop.example.com). Оставьте пустым для localhost."
    read -r -p "  Домен: " DOMAIN || DOMAIN=""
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
    # Порт 3000 открыт только на самом сервере (docker-compose.yml), поэтому
    # без домена адрес — localhost: с другого компьютера через SSH-туннель.
    PUBLIC_URL="http://localhost:3000"
  fi

  gen_secret() {
    if command -v openssl &>/dev/null; then openssl rand -base64 32; else head -c 32 /dev/urandom | base64; fi
  }
  gen_password() {
    if command -v openssl &>/dev/null; then openssl rand -hex 16; else head -c 16 /dev/urandom | od -An -tx1 | tr -d ' \n'; fi
  }
  AUTH_SECRET=$(gen_secret)
  CRON_SECRET_VAL=$(gen_secret)
  # Hex, not base64: the token is interpolated into /setup?token=… and + / =
  # in standard base64 would be decoded as spaces or path segments.
  SETUP_TOKEN_VAL=$(if command -v openssl &>/dev/null; then openssl rand -hex 32; else head -c 32 /dev/urandom | od -An -tx1 | tr -d ' \n'; fi)
  UPDATER_SECRET_VAL=$(gen_secret)
  BACKUP_KEY_VALUE=$(gen_secret)
  BACKUP_KEY_ID_VALUE=$(date -u +%Y-%m 2>/dev/null || echo current)
  DB_PASSWORD=$(gen_password)
  # FTP — opt-in: пароль генерируем только при ENABLE_FTP=1, иначе
  # в .env остаются пустые значения и ftp-профиль не включается.
  if [[ "$ENABLE_FTP" = "1" ]]; then
    FTP_USER_VAL="magazine"
    FTP_PASSWORD_VAL=$(gen_password)
  else
    FTP_USER_VAL=""
    FTP_PASSWORD_VAL=""
  fi
  # Compose принимает только строчные буквы, цифры, «-» и «_».
  PROJECT_NAME_VAL="$(basename "$PWD" | tr '[:upper:]' '[:lower:]' | sed 's/[^a-z0-9_-]//g; s/^[_-]*//')"
  PROJECT_NAME_VAL="${PROJECT_NAME_VAL:-magazine}"

  cat > .env <<ENVEOF
# Сгенерировано автоматически скриптом start.sh (Magazine 3.0)
# Не редактируйте вручную, если не знаете что делаете.

# Публичный адрес магазина (авторизация + SEO: canonical, sitemap, robots).
BETTER_AUTH_URL=${PUBLIC_URL}
NEXT_PUBLIC_SITE_URL=${PUBLIC_URL}

# Секреты (сгенерированы автоматически).
BETTER_AUTH_SECRET=${AUTH_SECRET}
CRON_SECRET=${CRON_SECRET_VAL}
SETUP_TOKEN=${SETUP_TOKEN_VAL}
UPDATER_SECRET=${UPDATER_SECRET_VAL}

# Ключ шифрования бэкапов (3.4.109): без него бэкапы не пишутся (fail-closed).
# Напечатан ОДИН РАЗ ниже — сохраните в менеджер паролей И в офлайн-копию:
# без этого ключа зашифрованные бэкапы (.jsonl.gz.enc) восстановить НЕВОЗМОЖНО.
BACKUP_ENCRYPTION_KEY=${BACKUP_KEY_VALUE}
BACKUP_ENCRYPTION_KEY_ID=${BACKUP_KEY_ID_VALUE}

# Имя проекта docker-compose (= эта папка) — нужно для сайдкара автообновления
# (страница /admin/updates → «Обновить»), чтобы он гарантированно обновлял
# именно этот стек контейнеров.
COMPOSE_PROJECT_NAME=${PROJECT_NAME_VAL}

# Пользователь, имя и пароль базы: создаются при первом запуске, потом не менять.
DB_USER=universalcrm
DB_NAME=universalcrm
POSTGRES_PASSWORD=${DB_PASSWORD}

# FTP-доступ к папке загрузок (фото товаров): порт 21, пассивные 21000-21010.
# По умолчанию ВЫКЛЮЧЕН (opt-in): включение — только запуском с ENABLE_FTP=1,
# тогда сюда запишутся FTP_USER/FTP_PASSWORD и стартует ftp-профиль.
FTP_USER=${FTP_USER_VAL}
FTP_PASSWORD=${FTP_PASSWORD_VAL}
# Для доступа к FTP извне укажите внешний IP или домен сервера:
FTP_ADDRESS=${PUBLIC_IP}

# Домен магазина. Если указан — запускается встроенный реверс-прокси Caddy:
# он сам получает и продлевает SSL-сертификат Let's Encrypt (nginx не нужен).
DOMAIN=${DOMAIN}
ENVEOF
  chmod 600 .env
  ok "Файл .env создан: адрес ${PUBLIC_URL}, секреты и пароли сгенерированы"
  echo ""
  echo "BACKUP_ENCRYPTION_KEY (keyId ${BACKUP_KEY_ID_VALUE}) — напечатан ОДИН РАЗ, сохраните его в менеджер паролей И в офлайн-копию:"
  echo "  ${BACKUP_KEY_VALUE}"
  echo "Без этого ключа зашифрованные бэкапы (.jsonl.gz.enc) восстановить НЕВОЗМОЖНО — см. docs/db-backup.md. Не копируйте ключ в тикеты и логи."
else
  ok "Файл .env уже существует — используем его"
  apply_domain
  if [[ "$ENABLE_FTP" = "1" ]] && [[ -z "$(env_value FTP_PASSWORD)" ]]; then
    set_env FTP_USER magazine
    set_env FTP_PASSWORD "$(openssl rand -hex 16)"
  fi
fi
save_profiles
# Без файла Docker создал бы на его месте каталог.
if [[ ! -e .setup-token ]]; then (umask 077; env_value SETUP_TOKEN > .setup-token); fi

# .env от версии до 3.4.109 не содержит ключа, а без него бэкапы не пишутся.
if ! grep -q '^BACKUP_ENCRYPTION_KEY=.' .env; then
  BACKUP_KEY_VALUE=$(if command -v openssl &>/dev/null; then openssl rand -base64 32; else head -c 32 /dev/urandom | base64; fi)
  BACKUP_KEY_ID_VALUE=$(date -u +%Y-%m 2>/dev/null || echo current)
  # Последняя строка .env может быть без перевода строки.
  printf '\n%s\n%s\n' "BACKUP_ENCRYPTION_KEY=${BACKUP_KEY_VALUE}" "BACKUP_ENCRYPTION_KEY_ID=${BACKUP_KEY_ID_VALUE}" >> .env
  chmod 600 .env
  echo ""
  echo "В .env добавлен BACKUP_ENCRYPTION_KEY (keyId ${BACKUP_KEY_ID_VALUE}) — сохраните его в менеджер паролей И в офлайн-копию:"
  echo "  ${BACKUP_KEY_VALUE}"
  echo "Без этого ключа зашифрованные бэкапы восстановить НЕВОЗМОЖНО — см. docs/db-backup.md."
fi

# ── 2b. Firewall ────────────────────────────────────────────────────
if [[ "$(uname -s)" = "Linux" ]] && command -v ufw >/dev/null 2>&1 && as_root true >/dev/null 2>&1; then
  allow_ssh
  as_root ufw allow 80/tcp >/dev/null 2>&1 || true
  as_root ufw allow 443/tcp >/dev/null 2>&1 || true
  # FTP-порты — только когда FTP реально включён: ENABLE_FTP=1 И в .env
  # задан FTP_PASSWORD (иначе ftp-профиль не стартует, см. раздел 3).
  if [[ "${ENABLE_FTP:-0}" = "1" ]] && grep -qE '^FTP_PASSWORD=.+' .env 2>/dev/null; then
    as_root ufw allow 21/tcp >/dev/null 2>&1 || true
    as_root ufw allow 21000:21010/tcp >/dev/null 2>&1 || true
  fi
  as_root ufw --force enable >/dev/null 2>&1 || true
fi

# ── 3. Build & Start ────────────────────────────────────────────────
say "Запуск контейнеров (первая сборка может занять 2-5 минут)"

docker_bin compose up -d --build

printf "Ожидание готовности"
READY=0
for i in $(seq 1 90); do
  if curl -sf http://127.0.0.1:3000/api/health &>/dev/null; then
    printf '\n'
    ok "Приложение готово!"
    READY=1
    break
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

# ── Done ────────────────────────────────────────────────────────────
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
echo "  ║       🎉 МАГАЗИН 3.0 УСПЕШНО ЗАПУЩЕН! 🎉        ║"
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
  echo "  и порты 80/443 открыты — сертификат выпустится за ~1 минуту."
fi
if [[ -z "${DOMAIN_SHOW}" ]]; then
  echo ""
  echo "  Без домена магазин доступен только с этого компьютера (localhost:3000)."
  echo "  Если это удалённый сервер, откройте SSH-туннель и зайдите на"
  echo "  http://localhost:3000 со своего компьютера:"
  echo "    ssh -L 3000:localhost:3000 <пользователь>@<IP-сервера>"
fi
if [[ -n "${FTP_PASS_SHOW}" ]]; then
  echo ""
  echo "  FTP-доступ к загрузкам (фото товаров):"
  echo "    Хост:         порт 21 этого сервера (пассивные 21000-21010)"
  echo "    Пользователь: ${FTP_USER_SHOW:-magazine}"
  echo "    Пароль:       ${FTP_PASS_SHOW}"
fi
echo ""
echo "  Все данные (БД + загрузки) хранятся на этой машине в Docker-томах."
echo "  Пароли и секреты — в файле .env (не удаляйте его)."
echo ""
echo "  Полезные команды:"
echo "    docker compose logs -f app   — логи приложения"
echo "    docker compose down          — остановить"
echo "    docker compose down -v       — остановить + удалить данные"
echo "    docker compose restart app   — перезапустить"
echo ""
echo "  Хотите сразу загрузить демо-данные (товары, категории, тестовые"
echo "  заказы)? Выполните ДО первого захода:"
echo "    docker compose exec app node scripts/db-setup.mjs --seed"
echo "  Администратора вы создадите через мастер установки в браузере."
echo ""
