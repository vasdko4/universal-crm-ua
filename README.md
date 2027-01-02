# Universal CRM UA — self-hosted CRM і рушій інтернет-магазину для України

[![CI](https://github.com/vasdko4/universal-crm-ua/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/vasdko4/universal-crm-ua/actions/workflows/ci.yml)
[![Playwright e2e](https://github.com/vasdko4/universal-crm-ua/actions/workflows/e2e.yml/badge.svg?branch=main)](https://github.com/vasdko4/universal-crm-ua/actions/workflows/e2e.yml)
[![release](https://github.com/vasdko4/universal-crm-ua/actions/workflows/release.yml/badge.svg)](https://github.com/vasdko4/universal-crm-ua/actions/workflows/release.yml)
[![Release](https://img.shields.io/github/v/release/vasdko4/universal-crm-ua)](https://github.com/vasdko4/universal-crm-ua/releases/latest)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![GHCR](https://img.shields.io/badge/GHCR-universal--crm--ua-blue)](https://github.com/vasdko4/universal-crm-ua/pkgs/container/universal-crm-ua)

**Open-source CRM для інтернет-магазину + рушій вітрини в одному репозиторії.**
Каталог товарів, замовлення, клієнти, склад, промокоди, відгуки, статті — і все це
на вашому сервері, без SaaS-підписок і комісій маркетплейсів.

З коробки для українського ринку: **Нова Пошта** (відділення, поштомати, ТТН, друк
накладних пачкою, трекінг), оплата **WayForPay**, **Monobank** і **LiqPay** (Apple Pay /
Google Pay усередині шлюзів), оплата за реквізитами з **QR-кодом IBAN**, **ПРРО Checkbox**
(фіскальний чек лише після успішної оплати), синхронізація з **Prom.ua**, імпорт
продавців з **Rozetka**, фіди **Google Merchant**, **Facebook/Instagram** і **TikTok**,
двомовна вітрина UA/RU, медіатека, фото на диску або в S3-сховищі (Cloudflare R2 тощо).
Ставиться однією командою на чистий VPS — дані (PostgreSQL) і фото зберігаються у вас,
без абонплати й лімітів на товари.

Next.js 16 · PostgreSQL · Docker · MIT

**Демо-каталог:** у своєму магазині демо-товари завантажуються й видаляються однією кнопкою
на дашборді адмінки — вітрина, чекаут і фіди одразу живі.
**Реліз:** https://github.com/vasdko4/universal-crm-ua/releases/latest
**Образ:** `ghcr.io/vasdko4/universal-crm-ua:latest`

```bash
curl -fsSL https://raw.githubusercontent.com/vasdko4/universal-crm-ua/main/install.sh | bash
```

<p>
  <img src="docs/screenshots/home.png" alt="Вітрина" width="32%" />
  <img src="docs/screenshots/catalog.png" alt="Каталог" width="32%" />
  <img src="docs/screenshots/product.png" alt="Картка товару" width="32%" />
</p>

**Живий приклад:** [Крафт-Дім](https://universal-crm-ua-nine.vercel.app) — меблевий магазин на цьому рушії: шаблон «Меблі», каталог, картки товарів і чекаут можна подивитися наживо.

## Шаблони вітрини

41 готовий шаблон: від мінімалізму до меблевого магазину. Прев'ю нижче — клік відкриває в повному розмірі.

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

**Кому підходить:** свій інтернет-магазин з нуля без конструкторів і комісій —
альтернатива SaaS-вітринам і маркетплейсам для малого та середнього бізнесу України.
Безплатна CRM-система для обліку замовлень, клієнтів і складу: уся аналітика продажів
у вас, дані не йдуть третім особам.

---

### Cloudflare перед магазином

Режим SSL у Cloudflare: **Full (strict)**. З «Flexible» сайт іде в нескінченні перенаправлення.
Магазин, установлений через `install.sh` до версії 3.4.123, має один раз запустити `install.sh`
ще раз: інакше він бачить адресу Cloudflare замість адреси відвідувача, й автобан не працює.

Не вмикайте для сайту правило «Cache Everything» / «Eligible for cache»: Cloudflare віддаватиме
усім одну стару копію сторінки. Після оновлення кнопки відповідають помилкою 409, а нові налаштування
не видно. Картинки й скрипти Cloudflare кешує й без правила. Якщо кеш сторінок уже ввімкнено,
видаліть правило й натисніть Caching → Purge Everything.

## Що це

Один процес Next.js віддає вітрину й адмінку. Дані — PostgreSQL на тому ж сервері.
Фото товарів — локальний том (або Vercel Blob, якщо деплой на Vercel).

Підходить будь-якій ніші: техніка, одяг, косметика, автотовари, меблі. Назва, дизайн,
категорії та контент задаються в `/admin`, не в коді.

| | |
|---|---|
| Вітрина | `/` українською, `/ru` російською |
| Адмінка | `/admin` (вхід: `/sign-in` — гості з `/admin` потрапляють на вітрину, форма входу не рекламується) |
| Майстер першого встановлення | `/setup?token=…` (токен — `SETUP_TOKEN` / `.setup-token`, друкується в лозі при першому старті; після завершення закривається) |
| Health | `GET /api/health` → `{ status, db }` |

---

## Вимоги

| | Мінімум | Рекомендовано |
|---|---|---|
| ОС | Ubuntu 22.04 / 24.04 | 24.04 |
| RAM | 2 ГБ (+ swap, інсталятор поставить сам) | 4 ГБ |
| Диск | 10 ГБ | 20 ГБ |
| Доступ | root або sudo | |
| Домен | не обов’язковий (без нього — `http://localhost:3000` через SSH-тунель) | A-запис на IP, порти 80 і 443 |

Інші ОС: поставте Docker самі, потім той самий `install.sh`.

---

## Встановлення на чистий VPS

Одна команда. Вихідники й Node.js на хості не потрібні — ставиться готовий образ із GHCR.

```bash
curl -fsSL https://raw.githubusercontent.com/vasdko4/universal-crm-ua/main/install.sh | bash
```

Скрипт:

1. Ставить пакети, часовий пояс `Europe/Kyiv`, swap 2 ГБ (якщо RAM < 4 ГБ), UFW.
2. Ставить Docker + Compose, якщо їх немає (без запитання Y/n — інакше `curl | bash` зависає).
3. Питає домен. Enter — магазин на `http://localhost:3000`, з іншого комп’ютера через SSH-тунель.
4. Пише `~/magazine/.env` із секретами й паролем БД. Ключ `BACKUP_ENCRYPTION_KEY`
   друкується один раз: збережіть його окремо, без нього бекап не відновити.
5. Тягне `ghcr.io/vasdko4/universal-crm-ua:latest`, піднімає Postgres + застосунок.
6. Якщо домен вказано — піднімає Caddy і випускає Let’s Encrypt (nginx/certbot не потрібні).
7. Вмикає фаєрвол: відкриті 80, 443 і порт, на якому працює ваш SSH (не лише 22).

Можна ставити під root або звичайним користувачем із `sudo`. Повторний запуск безпечний:
дані, паролі й `.env` лишаються.

Без запитань, одразу з доменом:

```bash
curl -fsSL https://raw.githubusercontent.com/vasdko4/universal-crm-ua/main/install.sh | DOMAIN=shop.example.com bash
```

Параметри передаються так само, перед `bash`:

| Параметр | Що робить |
|---|---|
| `DOMAIN=shop.example.com` | домен і HTTPS |
| `IMAGE=ghcr.io/vasdko4/universal-crm-ua:3.4.120` | інша версія образу |
| `SKIP_VM_SETUP=1` | не чіпати пакети, swap і часовий пояс (Docker уже стоїть) |
| `ENABLE_FTP=1` | FTP-доступ до фото; за замовчуванням вимкнено |
| `INSTALL_DIR=$HOME/shop` | інший каталог замість `~/magazine` |

### Після запуску

Скрипт друкує готове посилання майстра (`/setup?token=…`) — токен уже в ньому, поле заповнювати не треба. Якщо посилання немає: `SETUP_TOKEN` у `.env` або лог контейнера (`[setup] one-time install token`). Відкриється майстер:

- чиста CRM або демо-каталог;
- назва й опис магазину;
- ключ Нової Пошти (можна пізніше);
- логін і пароль адміністратора.

Майстер одноразовий. Далі — `/admin`.

Демо-дані **до** першого заходу в майстер (інакше майстер уже створить магазин):

```bash
cd ~/magazine && docker compose exec app node scripts/db-setup.mjs --seed
```

Демо-seed — лише каталог і замовлення. Адміна створює майстер встановлення в браузері.

### Домен і HTTPS

Потрібно від вас:

- A-запис домену → IP сервера;
- порти **80** і **443** відкриті й не зайняті іншою програмою (nginx, Apache);
- для FTP ззовні (`ENABLE_FTP=1`) — ще **21** і **21000–21010**.

Додати домен до магазину, що вже стоїть: запустіть інсталятор ще раз із доменом.
Дані й паролі лишаються, скрипт сам пропише адресу в `~/magazine/.env` і ввімкне HTTPS:

```bash
curl -fsSL https://raw.githubusercontent.com/vasdko4/universal-crm-ua/main/install.sh | DOMAIN=shop.example.com bash
```

### Оновлення

```bash
cd ~/magazine && docker compose pull && docker compose up -d
```

База, завантаження й сертифікати в Docker-томах — не зносяться. Схема на старті контейнера
дотягується через `db/migrate.sql` (ідемпотентно).

З адмінки: розділ **Оновлення** (потрібен сайдкар `updater` — `install.sh` його піднімає).

---

## Інші способи поставити

### З вихідників, теж Docker

Коли потрібен білд із цієї машини, а не готовий образ:

```bash
git clone https://github.com/vasdko4/universal-crm-ua.git
cd universal-crm-ua
chmod +x start.sh
./start.sh
```

`start.sh` готує ВМ, пише `.env`, збирає `docker compose up -d --build`.
Домен — так само: `DOMAIN=shop.example.com ./start.sh`, зокрема повторним запуском.

### Без Docker, systemd + nginx

З кореня репозиторію на Ubuntu:

```bash
sudo DOMAIN=shop.example.com bash scripts/vps-install.sh
```

Ставить Node 22, pnpm, PostgreSQL, nginx, systemd-сервіс `magazine`, щоденний бекап БД.
HTTPS: `apt install certbot python3-certbot-nginx && certbot --nginx -d shop.example.com`.
Повторний запуск оновлює магазин і не чіпає базу й налаштування certbot.

### Локальна розробка

Потрібні Node.js 22+, pnpm, Docker (лише для Postgres).

```bash
pnpm run setup      # .env.local, залежності, Postgres, порожня схема
pnpm dev            # http://localhost:3000 — майстер встановлення
pnpm run setup --seed   # замість першої команди: те саме + демо-каталог
pnpm test
```

Докладніше: [README.local.md](README.local.md). Змінні: [.env.example](.env.example).

---

## Рушій

### Вітрина

- Каталог, категорії, групи, фільтри, пошук, картка товару, варіанти
- Кошик, оформлення, особистий кабінет (профіль, зміна пошти/пароля за кодом), адреси, обране, промокоди
- Відгуки й запитання про товар
- 41 шаблон оформлення: своя палітра, шрифти, шапка, перший екран і картка товару
- Конструктор вітрини: 31 блок для головної та інших сторінок, кольори, шрифти, шапка, своє меню, підвал, телефон і рулетка поверх будь-якого шаблону, свій CSS, свої шаблони, вимикач, живий перегляд, чернетка й версії. Внутрішня частина сторінки товару й каталогу, свої блоки для кожної категорії, налаштування планшета, свої шрифти, листи в стилі магазину, оформлення за розкладом, статистика блоків, попередження при правці вдвох
- Рулетка знижок у стилі шаблону, святкові прикраси за календарем і 11 мініігор із промокодами
- Статті й довільні сторінки (`/p/...`)
- UA / RU: окремі поля `*_uk` / `*_ru`, URL `/ru/...`
- SEO: sitemap, robots, canonical, Open Graph, фід Google Merchant (`/feed/google-merchant.xml`)

### CRM (`/admin`)

| Розділ | Навіщо |
|---|---|
| Замовлення | статуси, історія, нове замовлення з адмінки, покинуті кошики з автоматичним нагадуванням, екран «Потребує уваги», онлайн-чат із відповідями з Telegram, листи «знову в наявності» та прохання про відгук |
| Telegram-бот | керування магазином із телефона: замовлення (статуси, оплата, ТТН, нотатки), відповіді в онлайн-чат і швидкі відповіді, залишки й ціни, відгуки й запитання, покинуті кошики, промокоди, звіти, стан магазину, пошук, щоденний підсумок, години без звуку. Права ті самі, що в адмінці; кожен співробітник підключає лише свій Telegram |
| Товари | картки UA/RU, фото, варіанти, імпорт (Prom.ua, Rozetka, CSV/Excel), кошик видалених |
| Категорії / групи | дерево каталогу |
| Клієнти | картки, замовлення клієнта |
| Користувачі | ролі й права на розділи адмінки |
| Доставка | Нова Пошта: відділення, ТТН і етикетки, трекінг, синхронізація статусів; Укрпошта, кур’єр, самовивіз |
| Платежі | Monobank, WayForPay, LiqPay, реквізити з QR — ключі в розділі; чеки Checkbox — у налаштуваннях |
| Акції | знижки, промокоди |
| Модальна реклама | рекламні вікна, рулетка знижок, святкові ефекти й ігри |
| Контент | статті, сторінки, відгуки й запитання, медіатека |
| Статистика | продажі, бестселери |
| Журнал | дії адміністраторів |
| Оновлення | поточна / остання версія, кнопка оновити образ |

Інтеграції, що вмикаються ключами, а не окремим хостингом: SMTP, Telegram-бот,
Google Ads / Analytics, ключ Нової Пошти.

### Рулетка, ефекти й ігри

**Модальна реклама** → кнопки «Рулетка знижок» і «Свята та ігри». За замовчуванням усе вимкнено.

- **Рулетка знижок**: вигляд під кожен шаблон, призи — промокоди з «Акцій», свої шанси.
- **Ефекти**: 11 свят і 4 пори року, у кожного свій вимикач і дати.
  На оформленні замовлення й у кабінеті їх немає, покупець може вимкнути їх унизу сайту.
- **11 ігор**: нічний політ, три в ряд, салют, гонка на санчатах, стріли Купідона, бджілка,
  писанка, вежа з морозива, пазл, велика перерва, гарбузи. Гра дає до трьох зірок,
  приз дорожчий можна віддати лише за дві або три.

Код один на всіх, кому він випав, тому задайте промокоду ліміт використань або строк.

### Стек 3.0

| Шар | |
|---|---|
| Застосунок | Next.js 16 (App Router), React 19, TypeScript |
| Дані | PostgreSQL 16, Drizzle ORM, схема в `db/schema.sql` |
| Міграції | `db/migrate.sql` + `migrations/*.sql` (`IF NOT EXISTS`, без ORM-мігратора) |
| Auth | Better Auth (адмінка й кабінет покупця) |
| UI | Tailwind CSS 4, Radix UI |
| Картинки | sharp; self-host — `public/uploads`, Vercel — Blob |
| Прод | Docker Compose, Caddy (авто-HTTPS) або nginx |
| Релізи | тег `v*`, образ у GHCR, опційно Docker Hub |

Схема змінюється SQL-файлами, не `drizzle-kit`. Нова колонка — одразу в `schema.sql`,
`migrate.sql` і `migrations/00N_*.sql`.

---

## Експлуатація

Файли встановлення: `~/magazine` (`.env` не видаляти).

| Дані | Том |
|---|---|
| PostgreSQL | `magazine_magazine_pgdata` |
| Фото / завантаження | `magazine_magazine_uploads` (FTP — при `ENABLE_FTP=1`) |
| Бекапи БД | `magazine_magazine_backups` |
| Сертифікати Caddy | `magazine_magazine_caddy_data` |

Команди з `~/magazine`:

```bash
docker compose logs -f app
docker compose restart app
docker compose down
docker compose exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB"' > backup.sql   # разова копія
```

Якщо магазин пише «вже налаштовано», а адміністратора немає (встановлення старої версії
обірвалося на півдорозі), зробіть адміністратором свій акаунт:

```bash
docker compose exec db sh -c 'psql -U "$POSTGRES_USER" "$POSTGRES_DB" -c "$1"' sh "UPDATE \"user\" SET role = 'admin' WHERE email = 'you@example.com'"
```

Зашифрований бекап бази застосунок робить сам раз на добу й зберігає 10 днів.
Налаштування зовнішнього сховища й відновлення: [docs/db-backup.md](docs/db-backup.md).

Healthcheck контейнера б’є в `/api/health` (застосунок + БД).

Cron доставки: `GET /api/cron/delivery-sync` з `Authorization: Bearer $CRON_SECRET`.
Ендпоінт працює **fail closed**: без заданого секрету він відповідає `503`
(`CRON_SECRET is not configured`), з невірним заголовком — `401`. Плейсхолдер із
`.env.example` вважається незаданим секретом, тому скопійований без правки
env не відкриває ендпоінт. Інсталятори (`install.sh`, `start.sh`,
`scripts/setup.sh`, `scripts/vps-install.sh`) завжди генерують `CRON_SECRET`
через `openssl rand -base64 32`, а `docker-compose.yml` не стартує без нього.

---

## Документація

- [README.docker.md](README.docker.md) — Compose з вихідників, Makefile, FTP, SEO/Ads, env, поломки
- [README.local.md](README.local.md) — розробка без повного Docker-стека
- [db/README.md](db/README.md) — схема й міграції
- [docs/db-backup.md](docs/db-backup.md) — бекапи й відновлення
- [docs/api-v1.md](docs/api-v1.md) — API магазину для мобільного застосунку
- [docs/ai-map/README.md](docs/ai-map/README.md) — карта проєкту: файли, функції, таблиці, маршрути

Реліз образу: `git tag vX.Y.Z && git push origin vX.Y.Z` (workflow `.github/workflows/release.yml`).
GitHub App теги не створює — пуште тег із машини, де є SSH/PAT.

Docker-збірка на Vercel/e2e як і раніше без `output: 'standalone'`.
