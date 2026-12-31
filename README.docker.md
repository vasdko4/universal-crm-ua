## Установка в одну команду (готовый образ из GitHub Container Registry)

Исходный код не нужен — на чистом Linux-сервере выполните:

```bash
curl -fsSL https://raw.githubusercontent.com/vasdko4/universal-crm-ua/main/install.sh | bash
```

Скрипт спросит домен (Enter — пропустить), сам установит Docker при
необходимости, сгенерирует секреты, скачает образ
`ghcr.io/vasdko4/universal-crm-ua:latest` и запустит магазин. При указанном
домене автоматически поднимается HTTPS (Caddy + Let's Encrypt).
После запуска скрипт печатает ссылку мастера с токеном (`/setup?token=…`). Откройте её — поле токена заполнять не нужно.

Обновление до новой версии:

```bash
cd ~/magazine && docker compose pull && docker compose up -d
```

# 🐳 Universal Magazine — установка через Docker

Самый простой способ запустить CRM-магазин. Нужен только Docker.

## Быстрый старт (одна команда)

```bash
# Клонируйте или распакуйте проект, затем:
chmod +x start.sh
./start.sh
```

Скрипт автоматически:
1. Проверит, что Docker установлен (на Linux поставит сам)
2. Спросит домен магазина — он сразу настраивает авторизацию и SEO
   (canonical, sitemap.xml, robots.txt). Можно передать без вопросов:
   `DOMAIN=shop.example.com ./start.sh`
3. Сгенерирует в `.env` секреты авторизации, пароль БД и ключ бэкапов
   (ключ печатается один раз — сохраните его отдельно)
4. Соберёт приложение, запустит PostgreSQL, а с доменом — и Caddy с HTTPS
5. Применит схему базы данных (без демо-данных — магазин настраивается через мастер)

FTP-доступ к фото выключен. Включить: `ENABLE_FTP=1 ./start.sh`, логин и пароль
появятся в `.env`.

Все данные хранятся на этой же машине в Docker-томах (к имени Docker добавляет
имя проекта; при установке через `install.sh` вместо `techno_store` — `magazine`):
- `techno_store_pgdata` — база данных (товары, заказы, клиенты, настройки)
- `techno_store_uploads` — загруженные фото товаров и логотипы
- `techno_store_backups` — ежедневные бэкапы базы

После запуска откройте **http://localhost:3000** — вас автоматически
перенаправит на мастер установки, где вы создадите магазин и свой собственный
admin-логин/пароль. Админ-центр после этого доступен по адресу
http://localhost:3000/admin.

**Хотите вместо этого сразу получить демо-каталог** (товары, категории,
тестовые заказы)? Выполните ДО первого открытия сайта:
```bash
docker compose exec app node scripts/db-setup.mjs --seed
```
Это загрузит демо-данные. Администратора вы создадите через мастер установки
в браузере при первом заходе на сайт.

## Управление через Makefile

```bash
make start       # Запустить магазин
make stop        # Остановить
make restart     # Перезапустить
make logs        # Просмотр логов
make status      # Статус контейнеров
make backup      # Бэкап базы данных
make restore     # Восстановить из бэкапа
make rebuild     # Пересобрать после изменений
make clean       # Удалить всё (включая данные!)
make help        # Показать все команды
```

## Управление через Docker Compose

```bash
docker compose up -d          # Запустить в фоне
docker compose down           # Остановить
docker compose logs -f app    # Логи приложения
docker compose logs -f db     # Логи базы данных
docker compose restart app    # Перезапустить только приложение
docker compose down -v        # Удалить вместе с данными
```

## Структура контейнеров

| Контейнер | Порт | Описание |
|-----------|------|----------|
| `magazine-app` | 3000 | Next.js приложение |
| `magazine-db` | 5433 | PostgreSQL 16 |
| `magazine-caddy` | 80/443 | Реверс-прокси + авто-HTTPS (профиль `proxy`, если указан домен) |
| `magazine-updater` | — | Обновление по кнопке из админки, наружу не открыт |
| `magazine-ftp` | 21, 21000-21010 | FTP-доступ к загрузкам (только с `ENABLE_FTP=1`) |

## Продакшен-настройка

### 1. Домен и HTTPS — уже встроены (nginx не нужен)

Если при установке вы указали домен, `start.sh` автоматически запускает
встроенный реверс-прокси **Caddy** (профиль `proxy` в docker-compose): он сам
получает и продлевает SSL-сертификат Let's Encrypt. Ничего настраивать не надо.

Требования:
- A-запись домена указывает на IP этого сервера;
- порты **80** и **443** свободны и открыты в файрволе.

Добавить домен к уже работающей установке — запустите скрипт ещё раз, данные останутся:
```bash
DOMAIN=shop.example.com ./start.sh
```

<details>
<summary>Хотите свой nginx вместо Caddy? (не обязательно)</summary>

Не включайте профиль `proxy` и проксируйте на порт 3000:

```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

HTTPS: `apt install certbot python3-certbot-nginx && certbot --nginx -d your-domain.com`
</details>

### 2. Бэкапы

Приложение само делает зашифрованную копию базы раз в сутки и хранит её 10 дней
в томе `techno_store_backups`. Том лежит на том же сервере, поэтому копируйте файлы
и на другое хранилище или задайте `BACKUP_S3_BUCKET`. Восстановление:
[docs/db-backup.md](docs/db-backup.md).

Разовая копия перед рискованной операцией: `make backup`.

## Загрузка фото товаров

Фото товаров в админ-центре по умолчанию сохраняются **локально**, в папку
`public/uploads/products` внутри контейнера — она вынесена в отдельный Docker
volume (`techno_store_uploads`), поэтому фото не пропадут при перезапуске или
пересборке контейнера (`docker compose down` без `-v`, `make rebuild`).

Ничего дополнительно настраивать не нужно — это работает "из коробки".

Если вы разворачиваете проект на Vercel (не через Docker) и хотите использовать
Vercel Blob вместо локального диска — просто добавьте `BLOB_READ_WRITE_TOKEN` в
переменные окружения проекта, приложение переключится на него автоматически.

⚠️ При удалении volume (`docker compose down -v` или `make clean`) все
загруженные фото товаров удаляются безвозвратно — сначала сделайте бэкап папки,
если это важно:
```bash
docker compose cp app:/app/public/uploads ./uploads-backup
```

## Google Merchant Center, Google Ads и Google Analytics

- **Google Ads (отслеживание конверсий):** Настройки → Google Ads / Analytics
  → впишите Conversion ID (`AW-XXXXXXXXX`) и Conversion Label из вашего
  аккаунта Google Ads. Сайт сам подключит gtag.js и отправит событие покупки
  на странице подтверждения заказа.
- **Google Analytics (GA4):** там же, включите тумблер и впишите Measurement
  ID (`G-XXXXXXXXXX`, Google Analytics → Администратор → Потоки данных). Сайт
  автоматически отправляет в GA4: просмотры страниц (включая переходы без
  перезагрузки), просмотр товара (`view_item`), добавление в корзину
  (`add_to_cart`) и покупку (`purchase`) — вся воронка продаж видна в отчётах
  GA4 "Электронная торговля" без какой-либо дополнительной настройки.
- **Google Merchant Center (товарный фид):** там же есть готовая ссылка на
  XML-фид (`/feed/google-merchant.xml`) — скопируйте её и добавьте в Merchant
  Center как фид с заданным временем получения (Продукты → Фиды → «+»). Фид
  обновляется автоматически. Для отдельного фида на русском добавьте
  `?locale=ru` к ссылке.

## Переменные окружения

| Переменная | Обязательна | Описание |
|-----------|:-----------:|----------|
| `BETTER_AUTH_SECRET` | ✅ | Секрет аутентификации (генерируется автоматически) |
| `BETTER_AUTH_URL` | ✅ | URL приложения (по умолчанию http://localhost:3000) |
| `CRON_SECRET` | ✅ | Секрет для защиты cron-эндпоинтов |
| `NEXT_PUBLIC_SITE_URL` | ❌ | Публичный URL для SEO |
| `POSTGRES_PASSWORD` | ✅ | Пароль базы (генерируется автоматически) |
| `BACKUP_ENCRYPTION_KEY` | ✅ | Ключ бэкапов: без него они не пишутся |
| `DOMAIN` | ❌ | Домен для Caddy и HTTPS |
| `NOVA_POSHTA_API_KEY` | ❌ | API-ключ Новой Почты |

Все переменные с пояснениями: [.env.example](.env.example).

## Подключение к базе данных

```bash
# Через docker compose:
docker compose exec db psql -U techno -d techno_store
# после install.sh база называется иначе:
docker compose exec db psql -U techno -d magazine

# Или напрямую, порт 5433 (пароль — POSTGRES_PASSWORD из .env; только start.sh):
psql postgres://techno:ПАРОЛЬ@localhost:5433/techno_store
```

## Обновление

```bash
# 1. Получите новую версию кода
# 2. Пересоберите:
make rebuild

# Или вручную:
docker compose up -d --build
```

## Устранение неполадок

**Контейнер не запускается:**
```bash
docker compose logs app   # Посмотреть ошибки
```

**База недоступна:**
```bash
docker compose logs db    # Проверить PostgreSQL
docker compose restart db # Перезапустить БД
```

**Порт 3000 занят:**
```bash
# Измените порт в docker-compose.yml:
ports:
  - "127.0.0.1:8080:3000"   # Доступ через http://localhost:8080
```

**Мало памяти при сборке:**
```bash
# Увеличьте лимит Docker Desktop до 4GB RAM
# Или добавьте swap на сервере:
fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
```

## Проверка подлинности сборок (SLSA)

Каждый релиз (тег `v*`) автоматически собирается в GitHub Actions: Docker-образ
публикуется в `ghcr.io/vasdko4/universal-crm-ua`, а SLSA-провенанс (криптографическое
доказательство того, что образ собран именно из этого репозитория этим
workflow) прикладывается к GitHub-релизу файлом `universal-crm-ua.intoto.jsonl`.

Проверка перед развёртыванием ([slsa-verifier](https://github.com/slsa-framework/slsa-verifier)):

```bash
slsa-verifier verify-artifact \
  --provenance-path universal-crm-ua.intoto.jsonl \
  --source-uri github.com/vasdko4/universal-crm-ua <артефакт>
```
