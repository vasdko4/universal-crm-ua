# Universal CRM UA — self-hosted CRM и движок интернет-магазина для Украины

[![CI](https://github.com/vasdko4/universal-crm-ua/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/vasdko4/universal-crm-ua/actions/workflows/ci.yml)
[![Playwright e2e](https://github.com/vasdko4/universal-crm-ua/actions/workflows/e2e.yml/badge.svg?branch=main)](https://github.com/vasdko4/universal-crm-ua/actions/workflows/e2e.yml)
[![release](https://github.com/vasdko4/universal-crm-ua/actions/workflows/release.yml/badge.svg)](https://github.com/vasdko4/universal-crm-ua/actions/workflows/release.yml)
[![Release](https://img.shields.io/github/v/release/vasdko4/universal-crm-ua)](https://github.com/vasdko4/universal-crm-ua/releases/latest)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![GHCR](https://img.shields.io/badge/GHCR-universal--crm--ua-blue)](https://github.com/vasdko4/universal-crm-ua/pkgs/container/universal-crm-ua)

**Open-source CRM для интернет-магазина + движок витрины в одном репозитории.**
Каталог товаров, заказы, клиенты, склад, промокоды, отзывы, статьи — и всё это
на вашем сервере, без SaaS-подписок и комиссий маркетплейсов.

Из коробки для украинского рынка: **Новая Почта** (отделения, почтоматы, ТТН, печать
накладных пачкой, трекинг), оплата **WayForPay**, **Monobank** и **LiqPay** (Apple Pay /
Google Pay внутри шлюзов), оплата по реквизитам с **QR-кодом IBAN**, **ПРРО Checkbox**
(фискальный чек только после успешной оплаты), синхронизация с **Prom.ua**, фиды
**Google Merchant**, **Facebook/Instagram** и **TikTok**, двуязычная витрина UA/RU,
медиабиблиотека, фото на диске или в S3-хранилище (Cloudflare R2 и др.).
Ставится одной командой на чистый VPS — данные (PostgreSQL) и фото хранятся у вас,
без абонплаты и лимитов на товары.

> **Self-hosted Ukrainian e-commerce + CRM (open source).** Storefront + admin panel in one
> Next.js app: catalog, orders, customers, stock, promos, Nova Poshta delivery, WayForPay /
> Monobank / LiqPay payments, Checkbox fiscal receipts, Prom.ua sync, Google/Meta/TikTok
> feeds. One-command VPS install, Docker, no SaaS lock-in, no monthly fee.

Next.js 16 · PostgreSQL · Docker · MIT

**Демо-каталог:** в своём магазине демо-товары загружаются и удаляются одной кнопкой
на дашборде админки — витрина, чекаут и фиды сразу живые.
**Релиз:** https://github.com/vasdko4/universal-crm-ua/releases/latest
**Образ:** `ghcr.io/vasdko4/universal-crm-ua:latest`

```bash
curl -fsSL https://raw.githubusercontent.com/vasdko4/universal-crm-ua/main/install.sh | bash
```

<p>
  <img src="docs/screenshots/home.png" alt="Витрина" width="32%" />
  <img src="docs/screenshots/catalog.png" alt="Каталог" width="32%" />
  <img src="docs/screenshots/product.png" alt="Карточка товара" width="32%" />
</p>


**Живой пример:** [Крафт-Дім](https://universal-crm-ua-nine.vercel.app) — мебельный магазин на этом движке: шаблон «Меблі», каталог, карточки товаров и чекаут можно посмотреть живьём.

## Шаблоны витрины

41 готовый шаблон: от минимализма до мебельного магазина. Превью ниже — клик открывает в полном размере.

<p>
  <a href="docs/preview/p-01.webp"><img src="docs/preview/p-01.webp" alt="Шаблон 1" width="32%" /></a>
  <a href="docs/preview/p-02.webp"><img src="docs/preview/p-02.webp" alt="Шаблон 2" width="32%" /></a>
  <a href="docs/preview/p-03.webp"><img src="docs/preview/p-03.webp" alt="Шаблон 3" width="32%" /></a>
  <a href="docs/preview/p-04.webp"><img src="docs/preview/p-04.webp" alt="Шаблон 4" width="32%" /></a>
  <a href="docs/preview/p-05.webp"><img src="docs/preview/p-05.webp" alt="Шаблон 5" width="32%" /></a>
  <a href="docs/preview/p-06.webp"><img src="docs/preview/p-06.webp" alt="Шаблон 6" width="32%" /></a>
  <a href="docs/preview/p-07.webp"><img src="docs/preview/p-07.webp" alt="Шаблон 7" width="32%" /></a>
  <a href="docs/preview/p-08.webp"><img src="docs/preview/p-08.webp" alt="Шаблон 8" width="32%" /></a>
  <a href="docs/preview/p-09.webp"><img src="docs/preview/p-09.webp" alt="Шаблон 9" width="32%" /></a>
  <a href="docs/preview/p-10.webp"><img src="docs/preview/p-10.webp" alt="Шаблон 10" width="32%" /></a>
  <a href="docs/preview/p-11.webp"><img src="docs/preview/p-11.webp" alt="Шаблон 11" width="32%" /></a>
  <a href="docs/preview/p-12.webp"><img src="docs/preview/p-12.webp" alt="Шаблон 12" width="32%" /></a>
  <a href="docs/preview/p-13.webp"><img src="docs/preview/p-13.webp" alt="Шаблон 13" width="32%" /></a>
  <a href="docs/preview/p-14.webp"><img src="docs/preview/p-14.webp" alt="Шаблон 14" width="32%" /></a>
  <a href="docs/preview/p-15.webp"><img src="docs/preview/p-15.webp" alt="Шаблон 15" width="32%" /></a>
  <a href="docs/preview/p-16.webp"><img src="docs/preview/p-16.webp" alt="Шаблон 16" width="32%" /></a>
  <a href="docs/preview/p-17.webp"><img src="docs/preview/p-17.webp" alt="Шаблон 17" width="32%" /></a>
  <a href="docs/preview/p-18.webp"><img src="docs/preview/p-18.webp" alt="Шаблон 18" width="32%" /></a>
  <a href="docs/preview/p-19.webp"><img src="docs/preview/p-19.webp" alt="Шаблон 19" width="32%" /></a>
  <a href="docs/preview/p-20.webp"><img src="docs/preview/p-20.webp" alt="Шаблон 20" width="32%" /></a>
  <a href="docs/preview/p-21.webp"><img src="docs/preview/p-21.webp" alt="Шаблон 21" width="32%" /></a>
  <a href="docs/preview/p-22.webp"><img src="docs/preview/p-22.webp" alt="Шаблон 22" width="32%" /></a>
  <a href="docs/preview/p-23.webp"><img src="docs/preview/p-23.webp" alt="Шаблон 23" width="32%" /></a>
  <a href="docs/preview/p-24.webp"><img src="docs/preview/p-24.webp" alt="Шаблон 24" width="32%" /></a>
  <a href="docs/preview/p-25.webp"><img src="docs/preview/p-25.webp" alt="Шаблон 25" width="32%" /></a>
  <a href="docs/preview/p-26.webp"><img src="docs/preview/p-26.webp" alt="Шаблон 26" width="32%" /></a>
  <a href="docs/preview/p-27.webp"><img src="docs/preview/p-27.webp" alt="Шаблон 27" width="32%" /></a>
  <a href="docs/preview/p-28.webp"><img src="docs/preview/p-28.webp" alt="Шаблон 28" width="32%" /></a>
  <a href="docs/preview/p-29.webp"><img src="docs/preview/p-29.webp" alt="Шаблон 29" width="32%" /></a>
  <a href="docs/preview/p-30.webp"><img src="docs/preview/p-30.webp" alt="Шаблон 30" width="32%" /></a>
  <a href="docs/preview/p-31.webp"><img src="docs/preview/p-31.webp" alt="Шаблон 31" width="32%" /></a>
  <a href="docs/preview/p-32.webp"><img src="docs/preview/p-32.webp" alt="Шаблон 32" width="32%" /></a>
  <a href="docs/preview/p-33.webp"><img src="docs/preview/p-33.webp" alt="Шаблон 33" width="32%" /></a>
  <a href="docs/preview/p-34.webp"><img src="docs/preview/p-34.webp" alt="Шаблон 34" width="32%" /></a>
  <a href="docs/preview/p-35.webp"><img src="docs/preview/p-35.webp" alt="Шаблон 35" width="32%" /></a>
  <a href="docs/preview/p-36.webp"><img src="docs/preview/p-36.webp" alt="Шаблон 36" width="32%" /></a>
</p>

**Кому подходит:** свой интернет-магазин с нуля без конструкторов и комиссий —
альтернатива SaaS-витринам и маркетплейсам для малого и среднего бизнеса Украины.
Бесплатная CRM-система для учёта заказов, клиентов и склада: вся аналитика продаж
у вас, данные не уходят третьим лицам.

---


### Cloudflare перед магазином

Режим SSL в Cloudflare: **Full (strict)**. С «Flexible» сайт уходит в бесконечные перенаправления.
Магазин, установленный через `install.sh` до версии 3.4.123, должен один раз запустить `install.sh`
ещё раз: иначе он видит адрес Cloudflare вместо адреса посетителя, и автобан не работает.

Не включайте для сайта правило «Cache Everything» / «Eligible for cache»: Cloudflare будет отдавать
всем одну старую копию страницы. После обновления кнопки отвечают ошибкой 409, а новые настройки
не видны. Картинки и скрипты Cloudflare кэширует и без правила. Если кэш страниц уже включён,
удалите правило и нажмите Caching → Purge Everything.

## Что это

Один процесс Next.js отдаёт витрину и админку. Данные — PostgreSQL на том же сервере.
Фото товаров — локальный том (или Vercel Blob, если деплой на Vercel).

Подходит любой нише: техника, одежда, косметика, автотовары. Название, дизайн,
категории и контент задаются в `/admin`, не в коде.

| | |
|---|---|
| Витрина | `/` украинский, `/ru` русский |
| Админка | `/admin` (вход: `/sign-in` — гости с `/admin` попадают на витрину, форма входа не рекламируется) |
| Мастер первой установки | `/setup?token=…` (токен — `SETUP_TOKEN` / `.setup-token`, печатается в логе при первом старте; после завершения закрывается) |
| Health | `GET /api/health` → `{ status, db }` |

---

## Требования

| | Минимум | Рекомендуется |
|---|---|---|
| ОС | Ubuntu 22.04 / 24.04 | 24.04 |
| RAM | 2 ГБ (+ swap, инсталятор поставит сам) | 4 ГБ |
| Диск | 10 ГБ | 20 ГБ |
| Доступ | root или sudo | |
| Домен | не обязателен (без него — `http://localhost:3000` через SSH-туннель) | A-запись на IP, порты 80 и 443 |

Другие ОС: поставьте Docker сами, затем тот же `install.sh`.

---

## Установка на чистый VPS

Одна команда. Исходники и Node.js на хосте не нужны — ставится готовый образ из GHCR.

```bash
curl -fsSL https://raw.githubusercontent.com/vasdko4/universal-crm-ua/main/install.sh | bash
```

Скрипт:

1. Ставит пакеты, часовой пояс `Europe/Kyiv`, swap 2 ГБ (если RAM < 4 ГБ), UFW.
2. Ставит Docker + Compose, если их нет (без вопроса Y/n — иначе `curl | bash` зависает).
3. Спрашивает домен. Enter — магазин на `http://localhost:3000`, с другого компьютера через SSH-туннель.
4. Пишет `~/magazine/.env` с секретами и паролем БД. Ключ `BACKUP_ENCRYPTION_KEY`
   печатается один раз: сохраните его отдельно, без него бэкап не восстановить.
5. Тянет `ghcr.io/vasdko4/universal-crm-ua:latest`, поднимает Postgres + приложение.
6. Если домен указан — поднимает Caddy и выпускает Let's Encrypt (nginx/certbot не нужны).
7. Включает файрвол: открыты 80, 443 и порт, на котором работает ваш SSH (не только 22).

Можно ставить под root или обычным пользователем с `sudo`. Повторный запуск безопасен:
данные, пароли и `.env` остаются.

Без вопросов, сразу с доменом:

```bash
curl -fsSL https://raw.githubusercontent.com/vasdko4/universal-crm-ua/main/install.sh | DOMAIN=shop.example.com bash
```

Параметры передаются так же, перед `bash`:

| Параметр | Что делает |
|---|---|
| `DOMAIN=shop.example.com` | домен и HTTPS |
| `IMAGE=ghcr.io/vasdko4/universal-crm-ua:3.4.120` | другая версия образа |
| `SKIP_VM_SETUP=1` | не трогать пакеты, swap и часовой пояс (Docker уже стоит) |
| `ENABLE_FTP=1` | FTP-доступ к фото; по умолчанию выключен |
| `INSTALL_DIR=$HOME/shop` | другой каталог вместо `~/magazine` |

### После запуска

Скрипт печатает готовую ссылку мастера (`/setup?token=…`) — токен уже в ней, поле заполнять не нужно. Если ссылки нет: `SETUP_TOKEN` в `.env` или лог контейнера (`[setup] one-time install token`). Откроется мастер:

- чистая CRM или демо-каталог;
- название и описание магазина;
- ключ Новой Почты (можно позже);
- логин и пароль администратора.

Мастер одноразовый. Дальше — `/admin`.

Демо-данные **до** первого захода в мастер (иначе мастер уже создаст магазин):

```bash
cd ~/magazine && docker compose exec app node scripts/db-setup.mjs --seed
```

Демо-seed — только каталог и заказы. Админа создаёт мастер установки в браузере.

### Домен и HTTPS

Нужно от вас:

- A-запись домена → IP сервера;
- порты **80** и **443** открыты и не заняты другой программой (nginx, Apache);
- для FTP снаружи (`ENABLE_FTP=1`) — ещё **21** и **21000–21010**.

Добавить домен к уже стоящему магазину: запустите установщик ещё раз с доменом.
Данные и пароли остаются, скрипт сам пропишет адрес в `~/magazine/.env` и включит HTTPS:

```bash
curl -fsSL https://raw.githubusercontent.com/vasdko4/universal-crm-ua/main/install.sh | DOMAIN=shop.example.com bash
```

### Обновление

```bash
cd ~/magazine && docker compose pull && docker compose up -d
```

База, загрузки и сертификаты в Docker-томах — не сносятся. Схема на старте контейнера
дотягивается через `db/migrate.sql` (идемпотентно).

Из админки: раздел **Обновления** (нужен сайдкар `updater` — `install.sh` его поднимает).

---

## Другие способы поставить

### Из исходников, тоже Docker

Когда нужен билд с этой машины, а не готовый образ:

```bash
git clone https://github.com/vasdko4/universal-crm-ua.git
cd universal-crm-ua
chmod +x start.sh
./start.sh
```

`start.sh` готовит ВМ, пишет `.env`, собирает `docker compose up -d --build`.
Домен — так же: `DOMAIN=shop.example.com ./start.sh`, в том числе повторным запуском.

### Без Docker, systemd + nginx

С корня репозитория на Ubuntu:

```bash
sudo DOMAIN=shop.example.com bash scripts/vps-install.sh
```

Ставит Node 22, pnpm, PostgreSQL, nginx, systemd-сервис `magazine`, ежедневный бэкап БД.
HTTPS: `apt install certbot python3-certbot-nginx && certbot --nginx -d shop.example.com`.
Повторный запуск обновляет магазин и не трогает базу и настройки certbot.

### Локальная разработка

Нужны Node.js 22+, pnpm, Docker (только для Postgres).

```bash
pnpm run setup      # .env.local, зависимости, Postgres, пустая схема
pnpm dev            # http://localhost:3000 — мастер установки
pnpm run setup --seed   # вместо первой команды: то же + демо-каталог
pnpm test
```

Подробности: [README.local.md](README.local.md). Переменные: [.env.example](.env.example).

---

## Движок

### Витрина

- Каталог, категории, группы, фильтры, поиск, карточка товара, варианты
- Корзина, оформление, личный кабинет (профиль, смена почты/пароля по коду), адреса, избранное, промокоды
- Отзывы и вопросы по товару
- 41 шаблон оформления: своя палитра, шрифты, шапка, первый экран и карточка товара
- Конструктор витрины: 31 блок для главной и остальных страниц, цвета, шрифты, шапка, своё меню, подвал, телефон и рулетка поверх любого шаблона, свой CSS, свои шаблоны, выключатель, живой просмотр, черновик и версии. Внутренности страницы товара и каталога, свои блоки для каждой категории, настройки планшета, свои шрифты, письма в стиле магазина, оформление по расписанию, статистика блоков, предупреждение при правке вдвоём
- Рулетка скидок в стиле шаблона, праздничные украшения по календарю и 11 мини-игр с промокодами
- Статьи и произвольные страницы (`/p/...`)
- UA / RU: отдельные поля `*_uk` / `*_ru`, URL `/ru/...`
- SEO: sitemap, robots, canonical, Open Graph, фид Google Merchant (`/feed/google-merchant.xml`)

### CRM (`/admin`)

| Раздел | Зачем |
|---|---|
| Заказы | статусы, история, новый заказ из админки, брошенные корзины с автоматическим напоминанием, экран «Требует внимания», онлайн-чат с ответами из Telegram, письма «снова в наличии» и просьба об отзыве |
| Telegram-бот | управление магазином с телефона: заказы (статусы, оплата, ТТН, заметки), ответы в онлайн-чат и быстрые ответы, остатки и цены, отзывы и вопросы, брошенные корзины, промокоды, отчёты, состояние магазина, поиск, ежедневный итог, часы без звука. Права те же, что в админке; каждый сотрудник подключает только свой Telegram |
| Товары | карточки UA/RU, фото, варианты, импорт, корзина удалённых |
| Категории / группы | дерево каталога |
| Клиенты | карточки, заказы клиента |
| Пользователи | роли и права на разделы админки |
| Доставка | Новая Почта: отделения, ТТН и этикетки, трекинг, синхронизация статусов; Укрпочта, курьер, самовывоз |
| Платежи | Monobank, WayForPay, LiqPay, реквизиты с QR — ключи в разделе; чеки Checkbox — в настройках |
| Акции | скидки, промокоды |
| Модальная реклама | рекламные окна, рулетка скидок, праздничные эффекты и игры |
| Контент | статьи, страницы, отзывы и вопросы, медиатека |
| Статистика | продажи, бестселлеры |
| Журнал | действия администраторов |
| Обновления | текущая / последняя версия, кнопка обновить образ |

Интеграции, которые включаются ключами, а не отдельным хостингом: SMTP, Telegram-бот,
Google Ads / Analytics, ключ Новой Почты.

### Рулетка, эффекты и игры

**Модальная реклама** → кнопки «Рулетка скидок» и «Праздники и игры». По умолчанию всё выключено.

- **Рулетка скидок**: вид под каждый шаблон, призы — промокоды из «Акций», свои шансы.
- **Эффекты**: 11 праздников и 4 времени года, у каждого свой выключатель и даты.
  На оформлении заказа и в кабинете их нет, покупатель может отключить их внизу сайта.
- **11 игр**: ночной полёт, три в ряд, салют, гонка на санях, стрелы Купидона, пчёлка,
  писанка, башня из мороженого, пазл, большая перемена, тыквы. Игра даёт до трёх звёзд,
  приз подороже можно отдать только за две или три.

Код один на всех, кому он выпал, поэтому задайте промокоду лимит использований или срок.

### Стек 3.0

| Слой | |
|---|---|
| Приложение | Next.js 16 (App Router), React 19, TypeScript |
| Данные | PostgreSQL 16, Drizzle ORM, схема в `db/schema.sql` |
| Миграции | `db/migrate.sql` + `migrations/*.sql` (`IF NOT EXISTS`, без ORM-мигратора) |
| Auth | Better Auth (админка и кабинет покупателя) |
| UI | Tailwind CSS 4, Radix UI |
| Картинки | sharp; self-host — `public/uploads`, Vercel — Blob |
| Прод | Docker Compose, Caddy (авто-HTTPS) или nginx |
| Релизы | тег `v*`, образ в GHCR, опционально Docker Hub |

Схема меняется SQL-файлами, не `drizzle-kit`. Новая колонка — сразу в `schema.sql`,
`migrate.sql` и `migrations/00N_*.sql`.

---

## Эксплуатация

Файлы установки: `~/magazine` (`.env` не удалять).

| Данные | Том |
|---|---|
| PostgreSQL | `magazine_magazine_pgdata` |
| Фото / загрузки | `magazine_magazine_uploads` (FTP — при `ENABLE_FTP=1`) |
| Бэкапы БД | `magazine_magazine_backups` |
| Сертификаты Caddy | `magazine_magazine_caddy_data` |

Команды из `~/magazine`:

```bash
docker compose logs -f app
docker compose restart app
docker compose down
docker compose exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB"' > backup.sql   # разовая копия
```

Если магазин пишет «уже настроен», а администратора нет (установка старой версии
прервалась на полпути), сделайте администратором свой аккаунт:

```bash
docker compose exec db sh -c 'psql -U "$POSTGRES_USER" "$POSTGRES_DB" -c "$1"' sh "UPDATE \"user\" SET role = 'admin' WHERE email = 'you@example.com'"
```

Зашифрованный бэкап базы приложение делает само раз в сутки и хранит 10 дней.
Настройка внешнего хранилища и восстановление: [docs/db-backup.md](docs/db-backup.md).

Healthcheck контейнера бьёт в `/api/health` (приложение + БД).

Cron доставки: `GET /api/cron/delivery-sync` с `Authorization: Bearer $CRON_SECRET`.
Эндпоинт работает **fail closed**: без заданного секрета он отвечает `503`
(`CRON_SECRET is not configured`), с неверным заголовком — `401`. Плейсхолдер из
`.env.example` считается незаданным секретом, поэтому скопированный без правки
env не открывает эндпоинт. Установщики (`install.sh`, `start.sh`,
`scripts/setup.sh`, `scripts/vps-install.sh`) всегда генерируют `CRON_SECRET`
через `openssl rand -base64 32`, а `docker-compose.yml` не стартует без него.

---

## Документация

- [README.docker.md](README.docker.md) — Compose из исходников, Makefile, FTP, SEO/Ads, env, поломки
- [README.local.md](README.local.md) — разработка без полного Docker-стека
- [db/README.md](db/README.md) — схема и миграции
- [docs/db-backup.md](docs/db-backup.md) — бэкапы и восстановление
- [docs/api-v1.md](docs/api-v1.md) — API магазина для мобильного приложения
- [docs/ai-map/README.md](docs/ai-map/README.md) — карта проекта: файлы, функции, таблицы, маршруты

Релиз образа: `git tag vX.Y.Z && git push origin vX.Y.Z` (workflow `.github/workflows/release.yml`).
GitHub App теги не создаёт — пушьте тег с машины, где есть SSH/PAT.

Docker-сборка на Vercel/e2e по-прежнему без `output: 'standalone'`.
