# Модули

<!-- Сгенерировано: pnpm map. Не править руками. -->

В проекте нет системы плагинов: «модуль» здесь означает доменную группу файлов из `scripts/ai-map-modules.mjs`.

| Модуль | Файлов | Строк | Функций | Пишет в таблицы | Зависит от |
|---|--:|--:|--:|---|---|
| [i18n](#i18n) | 16 | 11818 | 36 | locale_by_ip, user | db, auth, shared, analytics, security, chat и ещё 1 |
| [setup](#setup) | 12 | 2045 | 41 | categories, delivery_methods, order_items, pages, payment_gateways, payment_methods и ещё 5 | i18n, ui, db, storefront, system, auth и ещё 5 |
| [auth](#auth) | 36 | 4954 | 135 | account, admin_logs, roles, session, store_settings, user и ещё 3 | i18n, ui, storefront, db, shared, security и ещё 8 |
| [security](#security) | 25 | 3000 | 130 | delivery_methods, ip_ban_settings, ip_bans, payment_gateways, rate_limits, store_settings | ui, shared, auth, i18n, db, notifications и ещё 3 |
| [db](#db) | 63 | 6827 | 77 | schema_migrations | system, cron, auth, security, media, shared и ещё 1 |
| [payments](#payments) | 28 | 5800 | 139 | fiscal_refunds, order_history, orders, payment_events, payment_gateways, payments | ui, db, shared, i18n, settings, security и ещё 10 |
| [delivery](#delivery) | 26 | 3675 | 121 | delivery_methods, notification_outbox, order_history, orders, ttn_attempts | ui, security, shared, db, i18n, settings и ещё 6 |
| [prom](#prom) | 18 | 3927 | 100 | categories, import_tasks, product_category, product_characteristics, product_variants, products и ещё 1 | security, db, shared, ui, catalog, settings и ещё 9 |
| [rozetka](#rozetka) | 2 | 1194 | 40 | categories, import_tasks, product_category, products | db, catalog, prom, security, shared, auth и ещё 1 |
| [analytics](#analytics) | 25 | 5401 | 146 | abandoned_carts, admin_logs, analytics_events, chat_threads, design_clicks, geo_cache и ещё 10 | i18n, shared, security, system, ui, db и ещё 9 |
| [feeds](#feeds) | 14 | 1026 | 41 | products | storefront, settings, i18n, media, shared, design и ещё 2 |
| [promotions](#promotions) | 52 | 9985 | 240 | discount_wheel, festive_settings, modal_ads, order_history, promotion_reservations, promotion_usages и ещё 2 | i18n, ui, storefront, shared, db, auth и ещё 10 |
| [notifications](#notifications) | 21 | 2427 | 71 | abandoned_carts, mail_optouts, notification_outbox, order_history, orders, products и ещё 1 | db, settings, i18n, security, shared, storefront и ещё 13 |
| [cron](#cron) | 10 | 932 | 24 | cron_jobs | db, ui, system, i18n, security, auth и ещё 7 |
| [cart](#cart) | 15 | 4398 | 61 | abandoned_carts | storefront, i18n, ui, shared, delivery, db и ещё 15 |
| [staff-bot](#staff-bot) | 18 | 1801 | 107 | chat_operators, chat_telegram_messages, order_history | db, chat, auth, ui, i18n, settings и ещё 14 |
| [chat](#chat) | 16 | 1373 | 56 | chat_messages, chat_operators, chat_telegram_messages, chat_threads, store_settings | shared, ui, staff-bot, settings, i18n, db и ещё 5 |
| [design](#design) | 61 | 5814 | 243 | design_clicks, design_fonts, design_plans, design_templates, design_versions, store_settings | i18n, storefront, ui, shared, db, promotions и ещё 10 |
| [orders](#orders) | 34 | 7497 | 118 | abandoned_carts, analytics_events, customers, order_history, order_items, orders и ещё 6 | shared, i18n, ui, storefront, db, security и ещё 14 |
| [customers](#customers) | 30 | 3081 | 69 | customer_contacts, customers, user_addresses, user_favorites | i18n, storefront, ui, shared, auth, db и ещё 9 |
| [reviews](#reviews) | 16 | 2252 | 57 | product_questions, product_reviews | shared, security, ui, i18n, storefront, media и ещё 7 |
| [content](#content) | 21 | 3413 | 64 | article_categories, articles, pages | ui, i18n, shared, db, security, auth и ещё 7 |
| [media](#media) | 18 | 1696 | 65 | media_library, order_items, products | auth, ui, shared, settings, security, db и ещё 4 |
| [catalog](#catalog) | 71 | 12721 | 192 | categories, import_tasks, product_category, product_characteristics, product_group_items, product_groups и ещё 2 | ui, i18n, storefront, shared, db, auth и ещё 18 |
| [settings](#settings) | 24 | 4678 | 66 | delivery_methods, payment_methods, store_settings | ui, shared, i18n, storefront, db, security и ещё 11 |
| [system](#system) | 16 | 1704 | 37 | admin_logs, error_logs | ui, shared, i18n, db, auth, security и ещё 2 |
| [storefront](#storefront) | 73 | 15496 | 307 | order_items | i18n, shared, ui, design, catalog, promotions и ещё 14 |
| [admin](#admin) | 19 | 1797 | 36 | — | i18n, auth, ui, shared, catalog, orders и ещё 8 |
| [ui](#ui) | 17 | 1328 | 63 | — | shared |
| [devops](#devops) | 56 | 17047 | 55 | abandoned_carts, account, analytics_events, articles, customers, order_history и ещё 8 | — |
| [shared](#shared) | 25 | 750 | 60 | product_characteristics | i18n, db |

## i18n

**Локализация uk/ru.** Словари витрины, админки и мастера установки, выбор языка.

- Читает: locale_by_ip
- Пишет: locale_by_ip, user
- Зависит от: db, auth, shared, analytics, security, chat, orders
- Используется в: content, customers, promotions, auth, cart, catalog, payments, storefront, orders, notifications, system, analytics, chat, delivery, cron, setup, design, reviews, security, media, prom, settings, admin, feeds, staff-bot, shared

| Файл | Строк | Функций | Описание |
|---|--:|--:|---|
| [actions/admin-locale.ts](../../app/actions/admin-locale.ts) | 23 | 1 |  |
| [actions/locale.ts](../../app/actions/locale.ts) | 60 | 3 |  |
| [shop/locale-switcher.tsx](../../components/shop/locale-switcher.tsx) | 99 | 1 |  |
| [i18n/account-errors.ts](../../lib/i18n/account-errors.ts) | 48 | 2 |  |
| [admin/context.tsx](../../lib/i18n/admin/context.tsx) | 68 | 2 |  |
| [admin/dictionaries.ts](../../lib/i18n/admin/dictionaries.ts) | 8247 | 1 |  |
| [admin/stock-names.ts](../../lib/i18n/admin/stock-names.ts) | 19 | 1 |  |
| [i18n/client.tsx](../../lib/i18n/client.tsx) | 60 | 3 |  |
| [i18n/config.ts](../../lib/i18n/config.ts) | 78 | 7 |  |
| [i18n/dictionaries.ts](../../lib/i18n/dictionaries.ts) | 2137 | 2 |  |
| [i18n/plural.ts](../../lib/i18n/plural.ts) | 11 | 1 | Slavic plural-form picker (ru/uk share the same 3-form pluralization rules: one / few / many, e.g. |
| [i18n/request-locale.ts](../../lib/i18n/request-locale.ts) | 29 | 1 |  |
| [i18n/server-messages.ts](../../lib/i18n/server-messages.ts) | 358 | 4 |  |
| [i18n/server.ts](../../lib/i18n/server.ts) | 31 | 2 |  |
| [i18n/setup-locale.ts](../../lib/i18n/setup-locale.ts) | 44 | 4 |  |
| [i18n/setup.ts](../../lib/i18n/setup.ts) | 506 | 1 |  |

## setup

**Мастер установки.** Первый запуск: токен установки, подключение к БД, создание владельца, демо-каталог.

- Читает: categories, order_items, orders, product_category, products, user
- Пишет: categories, delivery_methods, order_items, pages, payment_gateways, payment_methods, product_category, products, roles, store_settings, user
- Зависит от: i18n, ui, db, storefront, system, auth, security, cron, shared, feeds, reviews
- Используется в: auth, catalog, storefront, cron, admin

| Файл | Строк | Функций | Описание |
|---|--:|--:|---|
| [actions/db-config.ts](../../app/actions/db-config.ts) | 183 | 2 |  |
| [actions/demo-catalog.ts](../../app/actions/demo-catalog.ts) | 101 | 3 |  |
| [actions/setup.ts](../../app/actions/setup.ts) | 268 | 3 |  |
| [demo-cleanup/route.ts](../../app/api/cron/demo-cleanup/route.ts) | 50 | 1 |  |
| [setup/page.tsx](../../app/setup/page.tsx) | 41 | 2 |  |
| [setup/database-setup.tsx](../../components/setup/database-setup.tsx) | 263 | 1 |  |
| [setup/setup-lang-switch.tsx](../../components/setup/setup-lang-switch.tsx) | 41 | 1 |  |
| [setup/setup-wizard.tsx](../../components/setup/setup-wizard.tsx) | 588 | 6 |  |
| [setup/use-setup-token.ts](../../components/setup/use-setup-token.ts) | 39 | 4 |  |
| [lib/demo-catalog.ts](../../lib/demo-catalog.ts) | 156 | 2 | One-click demo catalog for a fresh store: a few categories and products (SKU prefix DEMO-) so the owner can see the storefront, checkout and feeds working before adding real goods. |
| [lib/demo-cleanup.ts](../../lib/demo-cleanup.ts) | 157 | 7 |  |
| [lib/setup-token.ts](../../lib/setup-token.ts) | 158 | 9 |  |

## auth

**Авторизация и права.** Better Auth, сессии, роли, 2FA персонала, вход и регистрация покупателя.

- Читает: account, roles, store_settings, user, verification
- Пишет: account, admin_logs, roles, session, store_settings, user, user_addresses, user_favorites, verification
- Зависит от: i18n, ui, storefront, db, shared, security, settings, system, design, notifications, feeds, staff-bot, setup, catalog
- Используется в: content, customers, promotions, cart, catalog, payments, storefront, orders, notifications, i18n, system, analytics, chat, delivery, cron, setup, db, design, reviews, security, media, prom, rozetka, settings, admin, staff-bot

| Файл | Строк | Функций | Описание |
|---|--:|--:|---|
| [verify-email/page.tsx](../../app/%28shop%29/account/%28protected%29/verify-email/page.tsx) | 33 | 1 |  |
| [forgot-password/page.tsx](../../app/%28shop%29/account/forgot-password/page.tsx) | 30 | 2 |  |
| [login/page.tsx](../../app/%28shop%29/account/login/page.tsx) | 41 | 2 |  |
| [register/page.tsx](../../app/%28shop%29/account/register/page.tsx) | 38 | 2 |  |
| [actions/shop-auth.ts](../../app/actions/shop-auth.ts) | 598 | 18 |  |
| [actions/staff-2fa.ts](../../app/actions/staff-2fa.ts) | 327 | 12 |  |
| [actions/users.ts](../../app/actions/users.ts) | 316 | 10 |  |
| [access-denied/page.tsx](../../app/admin/access-denied/page.tsx) | 50 | 2 |  |
| [security/page.tsx](../../app/admin/security/page.tsx) | 29 | 1 |  |
| [users/page.tsx](../../app/admin/users/page.tsx) | 11 | 1 |  |
| [[...all]/route.ts](../../app/api/auth/%5B...all%5D/route.ts) | 13 | 2 |  |
| [sign-in/page.tsx](../../app/sign-in/page.tsx) | 43 | 2 |  |
| [auth/sign-in-form.tsx](../../components/auth/sign-in-form.tsx) | 153 | 1 |  |
| [auth/auth-dialog.tsx](../../components/shop/auth/auth-dialog.tsx) | 102 | 3 |  |
| [auth/email-verify-banner.tsx](../../components/shop/auth/email-verify-banner.tsx) | 55 | 1 |  |
| [auth/forgot-password-form.tsx](../../components/shop/auth/forgot-password-form.tsx) | 141 | 1 |  |
| [auth/google-sign-in-button.tsx](../../components/shop/auth/google-sign-in-button.tsx) | 102 | 2 |  |
| [auth/login-form.tsx](../../components/shop/auth/login-form.tsx) | 91 | 1 |  |
| [auth/phone-guard.tsx](../../components/shop/auth/phone-guard.tsx) | 15 | 1 |  |
| [auth/phone-required-dialog.tsx](../../components/shop/auth/phone-required-dialog.tsx) | 90 | 1 |  |
| [auth/register-form.tsx](../../components/shop/auth/register-form.tsx) | 131 | 1 |  |
| [auth/verify-email-form.tsx](../../components/shop/auth/verify-email-form.tsx) | 92 | 1 |  |
| [components/staff-2fa-card.tsx](../../components/staff-2fa-card.tsx) | 239 | 1 |  |
| [users/users-manager.tsx](../../components/users/users-manager.tsx) | 644 | 5 |  |
| [lib/auth-client.ts](../../lib/auth-client.ts) | 10 | 0 |  |
| [lib/auth-rate-limit-storage.ts](../../lib/auth-rate-limit-storage.ts) | 30 | 0 |  |
| [lib/auth.ts](../../lib/auth.ts) | 448 | 6 |  |
| [lib/permissions.ts](../../lib/permissions.ts) | 248 | 9 |  |
| [lib/session.ts](../../lib/session.ts) | 458 | 24 |  |
| [shop/auth-emails.ts](../../lib/shop/auth-emails.ts) | 111 | 3 | Branded transactional emails that carry a one-time code: password-recovery OTP and email-verification code. |
| [shop/auth-shortcuts.ts](../../lib/shop/auth-shortcuts.ts) | 17 | 1 | Short / legacy storefront URLs. |
| [shop/email-change-reauth.ts](../../lib/shop/email-change-reauth.ts) | 17 | 1 | Which proof of current identity an email change requires, decided purely from the account's credential shape. |
| [shop/email-domains.ts](../../lib/shop/email-domains.ts) | 45 | 2 | Block disposable mailboxes. |
| [shop/email-verification.ts](../../lib/shop/email-verification.ts) | 38 | 2 |  |
| [shop/verification-codes.ts](../../lib/shop/verification-codes.ts) | 19 | 1 |  |
| [lib/staff-2fa.ts](../../lib/staff-2fa.ts) | 129 | 12 |  |

## security

**Инфраструктура безопасности.** CSP и заголовки (proxy.ts), CSRF, лимиты запросов, шифрование секретов, фильтрация URL и HTML, детектор атак и чёрный список IP с автобанами, тревоги о взломе, защита входа от подбора, лимит страниц для ботов.

- Читает: admin_logs, delivery_methods, ip_ban_settings, ip_bans, payment_gateways, rate_limits, store_settings, user
- Пишет: delivery_methods, ip_ban_settings, ip_bans, payment_gateways, rate_limits, store_settings
- Зависит от: ui, shared, auth, i18n, db, notifications, settings, system, design
- Используется в: content, promotions, auth, cart, catalog, payments, storefront, orders, notifications, i18n, system, analytics, chat, delivery, cron, setup, db, design, reviews, media, prom, rozetka, settings, feeds

| Файл | Строк | Функций | Описание |
|---|--:|--:|---|
| [actions/ip-bans.ts](../../app/actions/ip-bans.ts) | 103 | 4 |  |
| [ip-bans/page.tsx](../../app/admin/ip-bans/page.tsx) | 18 | 1 |  |
| [security/ip-bans-manager.tsx](../../components/security/ip-bans-manager.tsx) | 250 | 4 |  |
| [components/stale-version-notice.tsx](../../components/stale-version-notice.tsx) | 51 | 1 |  |
| [api/csrf.ts](../../lib/api/csrf.ts) | 91 | 5 |  |
| [api/rate-limit.ts](../../lib/api/rate-limit.ts) | 224 | 12 |  |
| [api/safe-image-url.ts](../../lib/api/safe-image-url.ts) | 127 | 5 |  |
| [lib/cron-auth.ts](../../lib/cron-auth.ts) | 85 | 3 |  |
| [lib/http.ts](../../lib/http.ts) | 25 | 1 | fetch() with a hard timeout and a labeled error. |
| [net/cloudflare-ips.ts](../../lib/net/cloudflare-ips.ts) | 51 | 1 | Cloudflare edge IP ranges (3.4.107 fix 1 — IP spoofing). |
| [net/ip.ts](../../lib/net/ip.ts) | 188 | 12 | IP parsing and CIDR matching (3.4.107 fix 1 — IP spoofing). |
| [net/storage-origin.ts](../../lib/net/storage-origin.ts) | 56 | 3 |  |
| [lib/safe-url.ts](../../lib/safe-url.ts) | 54 | 3 | URL / path guards for redirects and window.open(). |
| [lib/secrets.ts](../../lib/secrets.ts) | 200 | 11 | Encryption at rest for integration secrets stored in the database. |
| [security/alerts.ts](../../lib/security/alerts.ts) | 51 | 3 |  |
| [security/attack-detect.ts](../../lib/security/attack-detect.ts) | 144 | 3 | Attack-pattern detector for the request URL (path + query). |
| [security/guard.ts](../../lib/security/guard.ts) | 76 | 4 |  |
| [security/ip-bans.ts](../../lib/security/ip-bans.ts) | 387 | 17 |  |
| [security/login-guard.ts](../../lib/security/login-guard.ts) | 128 | 11 |  |
| [security/page-limit.ts](../../lib/security/page-limit.ts) | 45 | 2 |  |
| [security/search-bot.ts](../../lib/security/search-bot.ts) | 50 | 3 |  |
| [shop/sanitize.ts](../../lib/shop/sanitize.ts) | 67 | 5 |  |
| [proxy.ts](../../proxy.ts) | 240 | 6 |  |
| [scripts/encrypt-secrets.mjs](../../scripts/encrypt-secrets.mjs) | 203 | 7 | One-time migration: encrypt plaintext integration secrets already stored in the database (AES-256-GCM, see lib/secrets.ts). |
| [scripts/refresh-cloudflare-ips.mjs](../../scripts/refresh-cloudflare-ips.mjs) | 86 | 3 | Refresh lib/net/cloudflare-ips.ts from Cloudflare's published lists. |

## db

**База данных.** Схема, пул, миграции, резервные копии.

- Читает: schema_migrations
- Пишет: schema_migrations
- Зависит от: system, cron, auth, security, media, shared, devops
- Используется в: content, customers, promotions, auth, cart, catalog, payments, storefront, orders, notifications, i18n, system, analytics, chat, delivery, cron, setup, design, reviews, security, media, prom, rozetka, settings, admin, feeds, staff-bot, shared

| Файл | Строк | Функций | Описание |
|---|--:|--:|---|
| [actions/db-migrate.ts](../../app/actions/db-migrate.ts) | 26 | 2 |  |
| [db-backup/route.ts](../../app/api/cron/db-backup/route.ts) | 72 | 1 |  |
| [db/migrate.sql](../../db/migrate.sql) | 1203 | 0 | ============================================================ Безопасная миграция существующей продакшен-базы до актуальной схемы. |
| [db/README.md](../../db/README.md) | 65 | 0 | База данных |
| [db/schema.sql](../../db/schema.sql) | 1227 | 0 | Universal Magazine — full schema (auto-generated) Postgres 15+ |
| [db/seed.sql](../../db/seed.sql) | 185 | 0 | Universal Magazine — seed data (auto-generated) Demo catalog / orders only. |
| [db/advisory-lock.ts](../../lib/db/advisory-lock.ts) | 49 | 1 |  |
| [db/config.ts](../../lib/db/config.ts) | 171 | 7 |  |
| [db/errors.ts](../../lib/db/errors.ts) | 13 | 1 | True when the error is a Postgres unique-violation (SQLSTATE 23505), unwrapping driver `cause` chains. |
| [db/index.ts](../../lib/db/index.ts) | 134 | 4 |  |
| [db/migrate-bundle.ts](../../lib/db/migrate-bundle.ts) | 4 | 0 | GENERATED FILE — do not edit by hand. |
| [db/migrate-runner.ts](../../lib/db/migrate-runner.ts) | 193 | 5 |  |
| [db/not-installed.ts](../../lib/db/not-installed.ts) | 17 | 1 | PostgreSQL answers that mean "nothing is installed here yet": no such database, wrong login or password, no `user` table. |
| [db/schema.ts](../../lib/db/schema.ts) | 1016 | 2 |  |
| [shop/backup-crypto.ts](../../lib/shop/backup-crypto.ts) | 323 | 16 | Shared backup encryption helpers (3.4.109). |
| [shop/db-backup.ts](../../lib/shop/db-backup.ts) | 384 | 10 | Nightly PostgreSQL backup → local disk. |
| [migrations/003_seo_settings.sql](../../migrations/003_seo_settings.sql) | 4 | 0 | SEO settings for the store: canonical domain, meta title/description, Google Search Console verification token. |
| [migrations/004_analytics_referrer.sql](../../migrations/004_analytics_referrer.sql) | 4 | 0 | Traffic sources + performance indexes for analytics. |
| [migrations/005_performance_indexes.sql](../../migrations/005_performance_indexes.sql) | 10 | 0 | Missing indexes on hot storefront paths. |
| [migrations/006_orders_stock_restored.sql](../../migrations/006_orders_stock_restored.sql) | 5 | 0 | Tracks whether stock has already been restored for a cancelled order, so toggling an order's status back and forth (cancelled -> new -> cancelled) never double-counts the restock. |
| [migrations/007_home_hero.sql](../../migrations/007_home_hero.sql) | 5 | 0 | Hero-блок главной страницы теперь редактируется в админ-центре (Настройки → Главная страница): бейдж, заголовок, описание, текст кнопки для каждого языка + своя картинка. |
| [migrations/008_admin_locale.sql](../../migrations/008_admin_locale.sql) | 3 | 0 | Локализация админ-центра: язык интерфейса привязывается к администратору и хранится в БД (user.locale), а не спрашивается при каждом входе. |
| [migrations/009_google_ads_tracking.sql](../../migrations/009_google_ads_tracking.sql) | 15 | 0 | Marketing attribution: capture utm_* params present when the customer landed on the site, so the admin can see which campaign actually drove each order (independent of GA/Ads reporting, which can und… |
| [migrations/010_min_order_and_receipts.sql](../../migrations/010_min_order_and_receipts.sql) | 6 | 0 | Минимальная сумма заказа: включение/выключение + порог (Настройки → Общие) |
| [migrations/011_product_variants_toggle.sql](../../migrations/011_product_variants_toggle.sql) | 26 | 0 | Товары: включатель вариантов (цвет/размер и т.д.) Раньше признаком «у товара варианты» служило просто наличие строк в product_variants — это работало, но админ мог случайно оставить заполненную матри… |
| [migrations/012_locale_by_ip.sql](../../migrations/012_locale_by_ip.sql) | 10 | 0 | Язык витрины: запоминаем выбор по IP посетителя, чтобы не переспрашивать повторно в другом браузере/устройстве той же сети. |
| [migrations/013_promotions_auto_discount.sql](../../migrations/013_promotions_auto_discount.sql) | 8 | 0 | Автоматические скидки (акции type='discount' без промокода) раньше сохранялись в админке, но нигде не применялись — ни в корзине, ни при оформлении заказа. |
| [migrations/014_availability_mode.sql](../../migrations/014_availability_mode.sql) | 8 | 0 | "Скоро в наличии" / предзаказ: позволяет админу пометить товар с нулевым остатком как всё ещё показываемый на витрине вместо полного скрытия. |
| [migrations/015_product_slug.sql](../../migrations/015_product_slug.sql) | 51 | 0 | ---------- Товары: человекочитаемые URL (slug) ---------- Раньше страница товара была только `/product/&lt;numeric id>` — нечитаемо, не даёт SEO-сигнала и одинаково выглядит в рекламе/письмах для любого… |
| [migrations/016_staff_2fa.sql](../../migrations/016_staff_2fa.sql) | 7 | 0 | Staff TOTP (admin 2FA). Secret stays on the user row; cookie is HMAC'd separately. |
| [migrations/017_catalog_stock.sql](../../migrations/017_catalog_stock.sql) | 19 | 0 | Persist Nova Poshta refs on orders so TTN can use WarehouseWarehouse. |
| [migrations/018_admin_locale_uk.sql](../../migrations/018_admin_locale_uk.sql) | 3 | 0 | Admin UI default language is Ukrainian (was Russian). |
| [migrations/019_orders_status.sql](../../migrations/019_orders_status.sql) | 8 | 0 | Older installs created `orders` without a fulfillment `status` column (CREATE TABLE IF NOT EXISTS never adds columns to an existing table). |
| [migrations/020_order_items_and_slug_indexes.sql](../../migrations/020_order_items_and_slug_indexes.sql) | 5 | 0 | Hot paths that were missing from schema.sql: order_items(order_id) — every order card, email and stock restore products(slug) — storefront product page lookup |
| [migrations/021_prom_id_bigint.sql](../../migrations/021_prom_id_bigint.sql) | 4 | 0 | Prom.ua product ids (~10 digits) overflow int4. |
| [migrations/022_hot_path_indexes.sql](../../migrations/022_hot_path_indexes.sql) | 8 | 0 | H4: join/filter indexes that schema.sql used to omit. |
| [migrations/023_storefront_cache.sql](../../migrations/023_storefront_cache.sql) | 5 | 0 | Optional longer storefront query cache for weak VPS (Settings → General). |
| [migrations/024_promo_code_unique.sql](../../migrations/024_promo_code_unique.sql) | 20 | 0 | One live promocode per code so checkout evaluation and fulfillment cannot resolve two different promotions (FIX-14). |
| [migrations/025_customers_phone_unique.sql](../../migrations/025_customers_phone_unique.sql) | 68 | 0 | One live customer per phone (FIX-18). |
| [migrations/026_modal_ad_themes_and_totp_encryption.sql](../../migrations/026_modal_ad_themes_and_totp_encryption.sql) | 12 | 0 | Visual themes for modal advertisements. |
| [migrations/027_schema_migrations_tracking.sql](../../migrations/027_schema_migrations_tracking.sql) | 6 | 0 |  |
| [migrations/028_audit_hardening.sql](../../migrations/028_audit_hardening.sql) | 18 | 0 | Закрытие пунктов аудита 2026-12-30: 2FA, автоповтор чеков, IP посетителей. |
| [migrations/029_fiscal_refunds.sql](../../migrations/029_fiscal_refunds.sql) | 35 | 0 | Чеки возврата ПРРО Checkbox. |
| [migrations/030_order_locale.sql](../../migrations/030_order_locale.sql) | 3 | 0 | Язык, на котором покупатель оформил заказ: письма о заказе уходят на нём. |
| [migrations/031_google_reviews_merchant.sql](../../migrations/031_google_reviews_merchant.sql) | 6 | 0 | Номер Google Merchant для отзывов покупателей был вписан в код. |
| [migrations/032_delivery_price.sql](../../migrations/032_delivery_price.sql) | 14 | 0 | Доставка за счёт магазина: письмо и ТТН должны отличать её от «по тарифам перевозчика». |
| [migrations/033_discount_wheel.sql](../../migrations/033_discount_wheel.sql) | 26 | 0 | Рулетка скидок: одна на магазин, оформление берётся из шаблона витрины. |
| [migrations/034_festive.sql](../../migrations/034_festive.sql) | 9 | 0 | Праздничные эффекты и игры: 'effects' — оформление витрины, остальные строки — игры. |
| [migrations/035_ip_bans.sql](../../migrations/035_ip_bans.sql) | 21 | 0 | IP blacklist + 10-minute auto-bans for attack attempts (lib/security/). |
| [migrations/036_security_settings.sql](../../migrations/036_security_settings.sql) | 4 | 0 | Уведомления о взломе и лимит страниц для ботов (Чёрный список IP). |
| [migrations/037_reminders.sql](../../migrations/037_reminders.sql) | 27 | 0 | Автоматические письма покупателям (lib/reminders) и фото в отзывах. |
| [migrations/038_live_chat.sql](../../migrations/038_live_chat.sql) | 50 | 0 | Онлайн-чат на витрине: переписка, операторы, ответы из Telegram. |
| [migrations/039_design_versions.sql](../../migrations/039_design_versions.sql) | 10 | 0 | Конструктор витрины: черновик, опубликованный вид и прошлые версии. |
| [migrations/040_design_templates.sql](../../migrations/040_design_templates.sql) | 8 | 0 | Свои шаблоны, сохранённые в конструкторе. |
| [migrations/041_design_plans_fonts_clicks.sql](../../migrations/041_design_plans_fonts_clicks.sql) | 29 | 0 | Оформление по расписанию: показывается с первого дня по последний, потом возвращается обычное. |
| [migrations/042_staff_bot.sql](../../migrations/042_staff_bot.sql) | 8 | 0 | Telegram-бот для сотрудников: строка оператора с user_id действует с правами этого сотрудника. |
| [migrations/043_preorder_days.sql](../../migrations/043_preorder_days.sql) | 4 | 0 | Передзамовлення: термін виготовлення товару в днях і позначка в позиції замовлення. |
| [migrations/044_courier_method.sql](../../migrations/044_courier_method.sql) | 10 | 0 | Кур'єр магазину й кур'єр Нової Пошти: способи доставки, вимкнені, доки власник не увімкне їх в «Доставка». |
| [scripts/db-restore-backup.mjs](../../scripts/db-restore-backup.mjs) | 605 | 14 | Restores a nightly backup produced by the /api/cron/db-backup endpoint (encrypted .jsonl.gz.enc in Vercel Blob under db-backups/, or a local .jsonl.gz.enc file; legacy plaintext .jsonl.gz files still… |
| [scripts/db-restore.mjs](../../scripts/db-restore.mjs) | 94 | 3 | Restores the FULL current-database snapshot (schema + all data) from db/dump.sql into the database pointed to by DATABASE_URL. |
| [scripts/db-setup.mjs](../../scripts/db-setup.mjs) | 179 | 6 | Applies db/schema.sql, then db/migrate.sql, and (optionally) db/seed.sql to the database pointed to by DATABASE_URL. |
| [scripts/dump-db.mjs](../../scripts/dump-db.mjs) | 245 | 4 | Standalone PostgreSQL dump utility. |
| [scripts/sync-migrate-bundle.mjs](../../scripts/sync-migrate-bundle.mjs) | 20 | 0 | Embeds db/migrate.sql into the application bundle for runtime migrations. |

## payments

**Платежи.** WayForPay, Monobank, LiqPay, IBAN-QR, возвраты, чеки, фискализация Checkbox.

- Читает: fiscal_refunds, order_history, order_items, orders, payment_events, payment_gateways, payments
- Пишет: fiscal_refunds, order_history, orders, payment_events, payment_gateways, payments
- Зависит от: ui, db, shared, i18n, settings, security, orders, system, promotions, auth, storefront, feeds, cron, analytics, reviews, cart
- Используется в: customers, cart, catalog, storefront, orders, notifications, prom, settings, admin, staff-bot

| Файл | Строк | Функций | Описание |
|---|--:|--:|---|
| [[orderNumber]/page.tsx](../../app/%28shop%29/checkout/pay/%5BorderNumber%5D/page.tsx) | 65 | 2 |  |
| [return/route.ts](../../app/%28shop%29/checkout/return/route.ts) | 80 | 4 |  |
| [actions/checkbox.ts](../../app/actions/checkbox.ts) | 67 | 5 |  |
| [actions/payments.ts](../../app/actions/payments.ts) | 908 | 17 |  |
| [payments/page.tsx](../../app/admin/payments/page.tsx) | 24 | 1 |  |
| [expire-pending/route.ts](../../app/api/cron/expire-pending/route.ts) | 64 | 1 |  |
| [callback/route.ts](../../app/api/payments/liqpay/callback/route.ts) | 65 | 2 |  |
| [callback/route.ts](../../app/api/payments/monobank/callback/route.ts) | 82 | 2 |  |
| [callback/route.ts](../../app/api/payments/wayforpay/callback/route.ts) | 137 | 3 |  |
| [payments/gateways-tab.tsx](../../components/payments/gateways-tab.tsx) | 283 | 6 |  |
| [payments/payment-methods-tab.tsx](../../components/payments/payment-methods-tab.tsx) | 311 | 4 |  |
| [payments/payments-manager.tsx](../../components/payments/payments-manager.tsx) | 681 | 5 |  |
| [payments/pending-refund.ts](../../components/payments/pending-refund.ts) | 16 | 1 |  |
| [settings/checkbox-tab.tsx](../../components/settings/checkbox-tab.tsx) | 154 | 1 |  |
| [shop/pay-form.tsx](../../components/shop/pay-form.tsx) | 200 | 1 |  |
| [shop/payment-delivery-badges.tsx](../../components/shop/payment-delivery-badges.tsx) | 62 | 2 |  |
| [ui/checkbox.tsx](../../components/ui/checkbox.tsx) | 30 | 1 |  |
| [lib/checkbox-queue.ts](../../lib/checkbox-queue.ts) | 203 | 6 | Background issuing and automatic retry of Checkbox receipts. |
| [lib/checkbox.ts](../../lib/checkbox.ts) | 539 | 22 | Checkbox ПРРО (програмний РРО) fiscalization. |
| [payments/clients.ts](../../lib/payments/clients.ts) | 770 | 28 |  |
| [payments/expire-pending.ts](../../lib/payments/expire-pending.ts) | 157 | 2 |  |
| [payments/iban-qr.ts](../../lib/payments/iban-qr.ts) | 56 | 3 |  |
| [payments/pagination.ts](../../lib/payments/pagination.ts) | 22 | 2 |  |
| [payments/public-requisites.ts](../../lib/payments/public-requisites.ts) | 185 | 9 |  |
| [payments/receipt.ts](../../lib/payments/receipt.ts) | 55 | 3 |  |
| [payments/refund.ts](../../lib/payments/refund.ts) | 42 | 2 | Pure remaining-refund math so the admin card and gateway path stay in lockstep. |
| [payments/settle.ts](../../lib/payments/settle.ts) | 495 | 3 |  |
| [receipts/build-receipt.ts](../../lib/receipts/build-receipt.ts) | 47 | 1 | Shared, plain (non 'use server') helper for building the printable order |

## delivery

**Доставка (Нова Пошта).** Справочники городов и отделений, ТТН, этикетки, синхронизация статусов.

- Читает: delivery_methods, order_history, order_items, orders, products, rate_limits, ttn_attempts
- Пишет: delivery_methods, notification_outbox, order_history, orders, ttn_attempts
- Зависит от: ui, security, shared, db, i18n, settings, auth, system, orders, cron, storefront, notifications
- Используется в: customers, cart, orders, notifications, settings, staff-bot

| Файл | Строк | Функций | Описание |
|---|--:|--:|---|
| [actions/courier.ts](../../app/actions/courier.ts) | 58 | 8 |  |
| [actions/nova-poshta.ts](../../app/actions/nova-poshta.ts) | 134 | 6 |  |
| [actions/ttn.ts](../../app/actions/ttn.ts) | 552 | 6 |  |
| [delivery/page.tsx](../../app/admin/delivery/page.tsx) | 15 | 1 |  |
| [np-label/route.ts](../../app/api/admin/np-label/route.ts) | 78 | 1 |  |
| [delivery-sync/route.ts](../../app/api/cron/delivery-sync/route.ts) | 63 | 1 |  |
| [cities/route.ts](../../app/api/v1/delivery/nova-poshta/cities/route.ts) | 28 | 1 |  |
| [warehouses/route.ts](../../app/api/v1/delivery/nova-poshta/warehouses/route.ts) | 30 | 1 |  |
| [delivery/city-input.tsx](../../components/delivery/city-input.tsx) | 37 | 1 |  |
| [delivery/courier-card.tsx](../../components/delivery/courier-card.tsx) | 126 | 1 |  |
| [delivery/courier-zone-field.tsx](../../components/delivery/courier-zone-field.tsx) | 201 | 5 |  |
| [delivery/delivery-manager.tsx](../../components/delivery/delivery-manager.tsx) | 353 | 4 |  |
| [delivery/delivery-price-fields.tsx](../../components/delivery/delivery-price-fields.tsx) | 46 | 1 |  |
| [delivery/google-keys-field.tsx](../../components/delivery/google-keys-field.tsx) | 109 | 4 |  |
| [delivery/nova-poshta-search.tsx](../../components/delivery/nova-poshta-search.tsx) | 192 | 1 |  |
| [shop/address-input.tsx](../../components/shop/address-input.tsx) | 127 | 1 |  |
| [delivery/courier-zone.ts](../../lib/delivery/courier-zone.ts) | 109 | 6 |  |
| [delivery/door-address.ts](../../lib/delivery/door-address.ts) | 16 | 2 | An address to the door as one line of an order: "вул. |
| [delivery/google-keys.ts](../../lib/delivery/google-keys.ts) | 120 | 12 |  |
| [delivery/google-places.ts](../../lib/delivery/google-places.ts) | 101 | 6 |  |
| [delivery/nova-poshta.ts](../../lib/delivery/nova-poshta.ts) | 438 | 11 |  |
| [delivery/np-sender.ts](../../lib/delivery/np-sender.ts) | 105 | 8 |  |
| [delivery/np-streets.ts](../../lib/delivery/np-streets.ts) | 49 | 6 |  |
| [delivery/sync-tracking.ts](../../lib/delivery/sync-tracking.ts) | 255 | 1 |  |
| [delivery/ttn.ts](../../lib/delivery/ttn.ts) | 243 | 15 |  |
| [delivery/zone.ts](../../lib/delivery/zone.ts) | 90 | 11 | Where the shop's own courier goes, set in Доставка → Кур'єр. |

## prom

**Prom.ua: импорт и синхронизация.** Скрапер каталога, API-синхронизация заказов и товаров, планировщик.

- Читает: categories, import_tasks, product_category, product_characteristics, product_variants, products, store_settings
- Пишет: categories, import_tasks, product_category, product_characteristics, product_variants, products, store_settings
- Зависит от: security, db, shared, ui, catalog, settings, auth, storefront, cron, feeds, system, payments, i18n, media, orders
- Используется в: catalog, cron, media, rozetka, settings

| Файл | Строк | Функций | Описание |
|---|--:|--:|---|
| [actions/prom-import.ts](../../app/actions/prom-import.ts) | 1125 | 17 |  |
| [actions/prom.ts](../../app/actions/prom.ts) | 29 | 1 |  |
| [prom-sync/route.ts](../../app/api/cron/prom-sync/route.ts) | 62 | 1 |  |
| [settings/prom-tab.tsx](../../components/settings/prom-tab.tsx) | 212 | 1 |  |
| [prom-import/category-lock.ts](../../lib/prom-import/category-lock.ts) | 14 | 1 | Advisory-lock identity for Prom-import category creation. |
| [prom-import/download-images.ts](../../lib/prom-import/download-images.ts) | 243 | 7 |  |
| [prom-import/hygiene.ts](../../lib/prom-import/hygiene.ts) | 109 | 5 | Hygiene for prom.ua imports. |
| [prom-import/scraper.ts](../../lib/prom-import/scraper.ts) | 533 | 22 | Scrapes a Prom.ua seller's storefront (all products, photos, descriptions, |
| [prom-import/size-families.ts](../../lib/prom-import/size-families.ts) | 77 | 3 | Prom.ua often lists each size range as its own product ("Ролики 29-33" / "Ролики 34-37") instead of one page with a selector. |
| [prom/client.ts](../../lib/prom/client.ts) | 223 | 9 | Minimal client for the Prom.ua seller API (https://my.prom.ua/api/v1). |
| [prom/scheduler.ts](../../lib/prom/scheduler.ts) | 129 | 5 | In-process scheduler for the Prom.ua sync. |
| [prom/sync.ts](../../lib/prom/sync.ts) | 491 | 8 | Prom.ua → engine catalog sync. |
| [shop/prom-image.ts](../../lib/shop/prom-image.ts) | 40 | 6 | Prom.ua CDN encodes size in the filename: `755_w700_h500_slug.jpg`. |
| [scripts/prom-import-v2.mjs](../../scripts/prom-import-v2.mjs) | 149 | 2 | Full re-import of demo products from prom-products-v2.json: |
| [scripts/prom-links.txt](../../scripts/prom-links.txt) | 161 | 0 |  |
| [scripts/prom-products-v2.json](../../scripts/prom-products-v2.json) | 0 | 0 |  |
| [scripts/prom-scrape-v2.mjs](../../scripts/prom-scrape-v2.mjs) | 139 | 4 | Scrape all demo products from Prom.ua (UK + RU), including |
| [scripts/prom-scrape-v3.mjs](../../scripts/prom-scrape-v3.mjs) | 191 | 8 | Scrape products from the Prom.ua custom-domain storefront (powerfox.shop). |

## rozetka

**Rozetka: импорт товаров продавца.** Скрапер публичной страницы товаров продавца Rozetka: листинг с пагинацией, JSON-LD товара, фото, характеристики.

- Читает: categories, import_tasks, product_category, products
- Пишет: categories, import_tasks, product_category, products
- Зависит от: db, catalog, prom, security, shared, auth, feeds
- Используется в: catalog

| Файл | Строк | Функций | Описание |
|---|--:|--:|---|
| [actions/rozetka-import.ts](../../app/actions/rozetka-import.ts) | 497 | 6 |  |
| [rozetka-import/scraper.ts](../../lib/rozetka-import/scraper.ts) | 697 | 34 | Imports a Rozetka seller's products |

## analytics

**Аналитика и реклама.** События, воронка, ROAS, GA4, Google Ads, офлайн-конверсии, поиск аномалий.

- Читает: abandoned_carts, analytics_events, categories, geo_cache, order_items, orders, payments, product_category, products, store_settings
- Пишет: abandoned_carts, admin_logs, analytics_events, chat_threads, design_clicks, geo_cache, ip_bans, locale_by_ip, notification_outbox, payment_events, products, rate_limits, session, stock_alerts, store_settings, verification
- Зависит от: i18n, shared, security, system, ui, db, storefront, settings, cron, auth, catalog, promotions, orders, media, notifications
- Используется в: customers, cart, catalog, payments, storefront, orders, notifications, i18n, cron, design, admin, staff-bot

| Файл | Строк | Функций | Описание |
|---|--:|--:|---|
| [actions/analytics.ts](../../app/actions/analytics.ts) | 1306 | 33 |  |
| [analytics/page.tsx](../../app/admin/analytics/page.tsx) | 12 | 1 |  |
| [bestsellers/page.tsx](../../app/admin/bestsellers/page.tsx) | 8 | 1 |  |
| [statistics/page.tsx](../../app/admin/statistics/page.tsx) | 161 | 4 |  |
| [analytics-retention/route.ts](../../app/api/cron/analytics-retention/route.ts) | 140 | 1 |  |
| [anomaly-alert/route.ts](../../app/api/cron/anomaly-alert/route.ts) | 61 | 1 |  |
| [track/route.ts](../../app/api/track/route.ts) | 59 | 1 |  |
| [analytics/analytics-dashboard.tsx](../../components/analytics/analytics-dashboard.tsx) | 295 | 8 |  |
| [products/product-analytics-panel.tsx](../../components/products/product-analytics-panel.tsx) | 50 | 2 |  |
| [shop/analytics-tracker.tsx](../../components/shop/analytics-tracker.tsx) | 64 | 2 |  |
| [shop/cookie-consent-modal.tsx](../../components/shop/cookie-consent-modal.tsx) | 76 | 2 |  |
| [shop/google-ads.tsx](../../components/shop/google-ads.tsx) | 388 | 18 |  |
| [statistics/bestsellers-list.tsx](../../components/statistics/bestsellers-list.tsx) | 143 | 1 |  |
| [statistics/stats-dashboard.tsx](../../components/statistics/stats-dashboard.tsx) | 1231 | 13 |  |
| [ads/offline-conversions.ts](../../lib/ads/offline-conversions.ts) | 266 | 10 | Server-side Google Ads offline conversion uploads. |
| [analytics/anomaly.ts](../../lib/analytics/anomaly.ts) | 223 | 9 | Anomaly detection for the admin Telegram alerts (see app/api/cron/anomaly-alert/route.ts). |
| [analytics/financial.ts](../../lib/analytics/financial.ts) | 72 | 6 | Shared "real sale" predicate + net-amount expressions for every financial report in app/actions/analytics.ts (audit P1, 3.4.96: refunded money stayed in revenue, profit and sales). |
| [analytics/funnel.ts](../../lib/analytics/funnel.ts) | 182 | 4 | Sales funnel math. The dashboard used to divide every step by the *first* step (or by whatever step came before it, regardless of unit), which produced nonsense like "1176 product views / 151 visitor… |
| [analytics/ga4.ts](../../lib/analytics/ga4.ts) | 140 | 4 | Server-side GA4 `purchase` via the Measurement Protocol. |
| [analytics/roas.ts](../../lib/analytics/roas.ts) | 136 | 10 | ROAS report math: campaign (source/medium/campaign, last-touch from orders.utm_*) -> orders -> revenue -> ROAS. |
| [analytics/track-validation.ts](../../lib/analytics/track-validation.ts) | 36 | 2 | Pure validation helpers for the public /api/track endpoint. |
| [analytics/visitor.ts](../../lib/analytics/visitor.ts) | 183 | 6 | Visitor detail for analytics: bot detection and geo resolution. |
| [shop/consent.ts](../../lib/shop/consent.ts) | 36 | 3 | Google Consent Mode v2 — shared cookie name + reader used by both the |
| [shop/track.ts](../../lib/shop/track.ts) | 83 | 3 |  |
| [shop/utm.ts](../../lib/shop/utm.ts) | 50 | 1 | Marketing attribution: whenever a visitor lands with ?utm_* params, store |

## feeds

**Фиды и SEO.** Google Merchant, Meta, TikTok, sitemap, robots, canonical, JSON-LD.

- Читает: products
- Пишет: products
- Зависит от: storefront, settings, i18n, media, shared, design, db, security
- Используется в: content, promotions, auth, catalog, payments, storefront, orders, notifications, chat, setup, prom, rozetka, staff-bot

| Файл | Строк | Функций | Описание |
|---|--:|--:|---|
| [app-icon/route.ts](../../app/api/app-icon/route.ts) | 30 | 1 |  |
| [google-merchant.xml/route.ts](../../app/feed/google-merchant.xml/route.ts) | 17 | 1 |  |
| [meta.xml/route.ts](../../app/feed/meta.xml/route.ts) | 10 | 1 |  |
| [tiktok.xml/route.ts](../../app/feed/tiktok.xml/route.ts) | 9 | 1 |  |
| [manifest.webmanifest/route.ts](../../app/manifest.webmanifest/route.ts) | 34 | 1 |  |
| [app/robots.ts](../../app/robots.ts) | 42 | 1 |  |
| [app/sitemap.ts](../../app/sitemap.ts) | 94 | 1 |  |
| [lib/seo.ts](../../lib/seo.ts) | 217 | 13 |  |
| [shop/app-icon-url.ts](../../lib/shop/app-icon-url.ts) | 6 | 1 | Kept apart from app-icon.ts: every page needs the address, only one route draws the picture. |
| [shop/app-icon.ts](../../lib/shop/app-icon.ts) | 37 | 2 |  |
| [shop/backfill-feed-titles.ts](../../lib/shop/backfill-feed-titles.ts) | 61 | 2 |  |
| [shop/catalog-feed.ts](../../lib/shop/catalog-feed.ts) | 132 | 3 |  |
| [shop/feed-title.ts](../../lib/shop/feed-title.ts) | 27 | 1 | Short title for the Google Merchant feed (&lt;title>). |
| [shop/google-merchant-feed.ts](../../lib/shop/google-merchant-feed.ts) | 310 | 12 |  |

## promotions

**Акции и промокоды.** Автоскидки, промокоды, резервирование лимитов, модальная реклама, рулетка скидок, праздничные эффекты и игры.

- Читает: discount_wheel, festive_settings, modal_ads, orders, product_group_items, product_groups, products, promotion_reservations, promotion_usages, promotions, wheel_spins
- Пишет: discount_wheel, festive_settings, modal_ads, order_history, promotion_reservations, promotion_usages, promotions, wheel_spins
- Зависит от: i18n, ui, storefront, shared, db, auth, catalog, system, security, settings, admin, media, design, feeds, cart, customers
- Используется в: customers, cart, catalog, payments, storefront, orders, analytics, design, staff-bot

| Файл | Строк | Функций | Описание |
|---|--:|--:|---|
| [promocodes/page.tsx](../../app/%28shop%29/account/%28protected%29/promocodes/page.tsx) | 15 | 2 |  |
| [(shop)/festive.css](../../app/%28shop%29/festive.css) | 225 | 0 |  |
| [promotions/page.tsx](../../app/%28shop%29/promotions/page.tsx) | 174 | 2 |  |
| [(shop)/wheel.css](../../app/%28shop%29/wheel.css) | 417 | 0 |  |
| [actions/customer-promos.ts](../../app/actions/customer-promos.ts) | 76 | 1 |  |
| [actions/festive.ts](../../app/actions/festive.ts) | 126 | 7 |  |
| [actions/modal-ads.ts](../../app/actions/modal-ads.ts) | 327 | 11 |  |
| [actions/promotions.ts](../../app/actions/promotions.ts) | 630 | 24 |  |
| [actions/wheel.ts](../../app/actions/wheel.ts) | 86 | 5 |  |
| [festive/page.tsx](../../app/admin/modal-ads/festive/page.tsx) | 16 | 1 |  |
| [modal-ads/page.tsx](../../app/admin/modal-ads/page.tsx) | 22 | 1 |  |
| [wheel/page.tsx](../../app/admin/modal-ads/wheel/page.tsx) | 13 | 1 |  |
| [edit/page.tsx](../../app/admin/promotions/%5Bid%5D/edit/page.tsx) | 29 | 1 |  |
| [new/page.tsx](../../app/admin/promotions/new/page.tsx) | 9 | 1 |  |
| [promotions/page.tsx](../../app/admin/promotions/page.tsx) | 30 | 1 |  |
| [promotions/route.ts](../../app/api/v1/promotions/route.ts) | 64 | 1 |  |
| [modal-ads/festive-settings.tsx](../../components/modal-ads/festive-settings.tsx) | 396 | 6 |  |
| [modal-ads/modal-ads-manager.tsx](../../components/modal-ads/modal-ads-manager.tsx) | 984 | 9 |  |
| [modal-ads/prize-settings.tsx](../../components/modal-ads/prize-settings.tsx) | 294 | 6 |  |
| [modal-ads/wheel-settings.tsx](../../components/modal-ads/wheel-settings.tsx) | 126 | 2 |  |
| [promotions/promotion-form.tsx](../../components/promotions/promotion-form.tsx) | 784 | 11 |  |
| [promotions/promotions-list.tsx](../../components/promotions/promotions-list.tsx) | 515 | 7 |  |
| [account/promo-list.tsx](../../components/shop/account/promo-list.tsx) | 92 | 2 |  |
| [shop/festive-art.tsx](../../components/shop/festive-art.tsx) | 292 | 3 |  |
| [shop/festive-layer.tsx](../../components/shop/festive-layer.tsx) | 114 | 9 |  |
| [shop/game-host.tsx](../../components/shop/game-host.tsx) | 30 | 2 |  |
| [shop/game-window.tsx](../../components/shop/game-window.tsx) | 190 | 2 |  |
| [games/arcade-board.tsx](../../components/shop/games/arcade-board.tsx) | 197 | 2 |  |
| [games/motion-games.tsx](../../components/shop/games/motion-games.tsx) | 284 | 8 |  |
| [games/parts.tsx](../../components/shop/games/parts.tsx) | 136 | 8 |  |
| [shop/modal-ad.tsx](../../components/shop/modal-ad.tsx) | 597 | 7 |  |
| [shop/prize-burst.tsx](../../components/shop/prize-burst.tsx) | 21 | 2 | Paper pieces flying out over a new prize; the look is in app/(shop)/popup-motion.css. |
| [shop/prize-host.tsx](../../components/shop/prize-host.tsx) | 110 | 1 |  |
| [shop/prize-result.tsx](../../components/shop/prize-result.tsx) | 98 | 1 |  |
| [shop/promo-popup.tsx](../../components/shop/promo-popup.tsx) | 141 | 3 |  |
| [shop/promo-timer.tsx](../../components/shop/promo-timer.tsx) | 74 | 2 |  |
| [shop/wheel-graphic.tsx](../../components/shop/wheel-graphic.tsx) | 209 | 6 |  |
| [shop/wheel-host.tsx](../../components/shop/wheel-host.tsx) | 35 | 2 |  |
| [shop/wheel-window.tsx](../../components/shop/wheel-window.tsx) | 122 | 2 |  |
| [shop/festive-art.ts](../../lib/shop/festive-art.ts) | 7 | 0 | Names of the small drawings in components/shop/festive-art.tsx. |
| [shop/festive-calendar.ts](../../lib/shop/festive-calendar.ts) | 97 | 8 |  |
| [shop/festive-effects.ts](../../lib/shop/festive-effects.ts) | 86 | 4 |  |
| [shop/festive-games.ts](../../lib/shop/festive-games.ts) | 146 | 4 |  |
| [shop/modal-ad-rules.ts](../../lib/shop/modal-ad-rules.ts) | 116 | 7 |  |
| [shop/modal-ad-storage.ts](../../lib/shop/modal-ad-storage.ts) | 76 | 4 |  |
| [shop/modal-ad-themes.ts](../../lib/shop/modal-ad-themes.ts) | 22 | 1 | Visual themes for the storefront modal-ad popup. |
| [shop/prize-draw.ts](../../lib/shop/prize-draw.ts) | 166 | 8 |  |
| [shop/promo-dates.ts](../../lib/shop/promo-dates.ts) | 45 | 2 | Kyiv day boundaries for promo date ranges. |
| [shop/promo-usage.ts](../../lib/shop/promo-usage.ts) | 706 | 20 |  |
| [shop/wheel-looks.ts](../../lib/shop/wheel-looks.ts) | 180 | 2 |  |
| [shop/wheel-storage.ts](../../lib/shop/wheel-storage.ts) | 47 | 6 |  |
| [shop/wheel.ts](../../lib/shop/wheel.ts) | 191 | 12 |  |

## notifications

**Уведомления.** Почта, Telegram, очередь повторов, письма о заказах, автоматические письма (корзина, наличие, отзыв), отписка.

- Читает: abandoned_carts, mail_optouts, notification_outbox, order_items, orders, product_reviews, product_variants, products, stock_alerts
- Пишет: abandoned_carts, mail_optouts, notification_outbox, order_history, orders, products, stock_alerts
- Зависит от: db, settings, i18n, security, shared, storefront, design, ui, cron, system, orders, feeds, staff-bot, auth, media, delivery, payments, chat, analytics
- Используется в: auth, cart, catalog, orders, analytics, chat, delivery, design, reviews, security, settings, staff-bot

| Файл | Строк | Функций | Описание |
|---|--:|--:|---|
| [unsubscribe/page.tsx](../../app/%28shop%29/unsubscribe/page.tsx) | 24 | 1 |  |
| [actions/notifications.ts](../../app/actions/notifications.ts) | 88 | 4 |  |
| [actions/reminders.ts](../../app/actions/reminders.ts) | 55 | 2 |  |
| [notification-retry/route.ts](../../app/api/cron/notification-retry/route.ts) | 48 | 1 |  |
| [reminders/route.ts](../../app/api/cron/reminders/route.ts) | 40 | 1 |  |
| [email-image/route.ts](../../app/api/email-image/route.ts) | 17 | 1 |  |
| [message/route.ts](../../app/api/orders/%5Bid%5D/message/route.ts) | 140 | 1 |  |
| [settings/reminders-card.tsx](../../components/settings/reminders-card.tsx) | 61 | 1 |  |
| [shop/stock-alert-form.tsx](../../components/shop/stock-alert-form.tsx) | 59 | 1 |  |
| [shop/unsubscribe-form.tsx](../../components/shop/unsubscribe-form.tsx) | 28 | 1 |  |
| [lib/mailer.ts](../../lib/mailer.ts) | 129 | 1 |  |
| [lib/notifications.ts](../../lib/notifications.ts) | 826 | 28 |  |
| [lib/order-messages.ts](../../lib/order-messages.ts) | 350 | 6 |  |
| [reminders/carts.ts](../../lib/reminders/carts.ts) | 119 | 3 |  |
| [reminders/enabled.ts](../../lib/reminders/enabled.ts) | 7 | 1 |  |
| [reminders/letter.ts](../../lib/reminders/letter.ts) | 161 | 5 |  |
| [reminders/low-stock.ts](../../lib/reminders/low-stock.ts) | 31 | 2 |  |
| [reminders/optout.ts](../../lib/reminders/optout.ts) | 34 | 6 |  |
| [reminders/reviews.ts](../../lib/reminders/reviews.ts) | 85 | 3 |  |
| [reminders/run.ts](../../lib/reminders/run.ts) | 37 | 1 |  |
| [reminders/stock-alerts.ts](../../lib/reminders/stock-alerts.ts) | 88 | 1 |  |

## cron

**Планировщик.** Реестр задач, внутренний планировщик, блокировки.

- Читает: cron_jobs
- Пишет: cron_jobs
- Зависит от: db, ui, system, i18n, security, auth, design, shared, staff-bot, settings, prom, setup, analytics
- Используется в: payments, notifications, system, analytics, delivery, setup, db, prom, staff-bot

| Файл | Строк | Функций | Описание |
|---|--:|--:|---|
| [actions/cron.ts](../../app/actions/cron.ts) | 108 | 3 |  |
| [cron/page.tsx](../../app/admin/cron/page.tsx) | 40 | 1 |  |
| [bot-report/route.ts](../../app/api/cron/bot-report/route.ts) | 37 | 1 |  |
| [design-plans/route.ts](../../app/api/cron/design-plans/route.ts) | 52 | 1 |  |
| [cron/cron-manager.tsx](../../components/cron/cron-manager.tsx) | 224 | 4 |  |
| [instrumentation.ts](../../instrumentation.ts) | 33 | 1 |  |
| [cron/registry.ts](../../lib/cron/registry.ts) | 98 | 1 | Cron job registry for the admin Cron tab and the in-process scheduler. |
| [cron/scheduler.ts](../../lib/cron/scheduler.ts) | 166 | 4 | In-process scheduler for the cron job registry. |
| [cron/store.ts](../../lib/cron/store.ts) | 123 | 7 | Persistence for the cron job registry (admin Cron tab + scheduler). |
| [cron/with-cron-lock.ts](../../lib/cron/with-cron-lock.ts) | 51 | 1 |  |

## cart

**Корзина и оформление.** Корзина, checkout, покупка в один клик, брошенные корзины.

- Читает: abandoned_carts, product_variants, products
- Пишет: abandoned_carts
- Зависит от: storefront, i18n, ui, shared, delivery, db, design, auth, security, orders, media, analytics, settings, customers, payments, notifications, promotions, content, system, reviews, catalog
- Используется в: customers, promotions, catalog, payments, storefront, orders, reviews, staff-bot

| Файл | Строк | Функций | Описание |
|---|--:|--:|---|
| [cart/page.tsx](../../app/%28shop%29/cart/page.tsx) | 40 | 2 |  |
| [checkout/page.tsx](../../app/%28shop%29/checkout/page.tsx) | 145 | 3 |  |
| [actions/abandoned-carts.ts](../../app/actions/abandoned-carts.ts) | 195 | 4 |  |
| [actions/cart.ts](../../app/actions/cart.ts) | 82 | 1 |  |
| [abandoned-carts/page.tsx](../../app/admin/abandoned-carts/page.tsx) | 16 | 1 |  |
| [one-click/route.ts](../../app/api/v1/orders/one-click/route.ts) | 83 | 2 |  |
| [abandoned-carts/abandoned-carts-manager.tsx](../../components/abandoned-carts/abandoned-carts-manager.tsx) | 251 | 6 |  |
| [shop/cart-drawer.tsx](../../components/shop/cart-drawer.tsx) | 128 | 1 |  |
| [shop/cart-view.tsx](../../components/shop/cart-view.tsx) | 197 | 1 |  |
| [shop/checkout-flow.tsx](../../components/shop/checkout-flow.tsx) | 2007 | 7 |  |
| [shop/one-click-buy.tsx](../../components/shop/one-click-buy.tsx) | 390 | 4 |  |
| [shop/cart-context.tsx](../../lib/shop/cart-context.tsx) | 320 | 13 |  |
| [shop/checkout-stock.ts](../../lib/shop/checkout-stock.ts) | 34 | 2 | Pure stock math used by checkout / fulfillment. |
| [shop/checkout-validation.ts](../../lib/shop/checkout-validation.ts) | 283 | 8 | Pure validation for the public storefront checkout (createStorefrontOrder). |
| [shop/one-click.ts](../../lib/shop/one-click.ts) | 227 | 6 | Pure helpers for the one-click ("Купити в 1 клік") purchase flow. |

## staff-bot

**Telegram-бот для сотрудников.** Меню бота: заказы, чат, товары, отзывы, корзины, промокоды, отчёты, состояние магазина, настройки, ежедневный итог. Действует с правами сотрудника (lib/staff-context.ts).

- Читает: analytics_events, chat_operators, chat_telegram_messages, chat_threads, cron_jobs, error_logs, ip_bans, notification_outbox, order_items, orders, product_questions, product_reviews, product_variants, products
- Пишет: chat_operators, chat_telegram_messages, order_history
- Зависит от: db, chat, auth, ui, i18n, settings, shared, system, feeds, orders, delivery, promotions, analytics, notifications, cart, payments, storefront, catalog, reviews, cron
- Используется в: auth, notifications, chat, cron, reviews, settings

| Файл | Строк | Функций | Описание |
|---|--:|--:|---|
| [components/my-bot-card.tsx](../../components/my-bot-card.tsx) | 72 | 1 |  |
| [settings/telegram-setup.tsx](../../components/settings/telegram-setup.tsx) | 214 | 1 |  |
| [components/telegram-link.tsx](../../components/telegram-link.tsx) | 78 | 1 |  |
| [bot/access.ts](../../lib/bot/access.ts) | 83 | 9 |  |
| [bot/api.ts](../../lib/bot/api.ts) | 41 | 3 |  |
| [bot/chats.ts](../../lib/bot/chats.ts) | 89 | 6 |  |
| [bot/marketing.ts](../../lib/bot/marketing.ts) | 122 | 8 |  |
| [bot/notify.ts](../../lib/bot/notify.ts) | 75 | 6 |  |
| [bot/orders.ts](../../lib/bot/orders.ts) | 165 | 14 |  |
| [bot/products.ts](../../lib/bot/products.ts) | 114 | 6 |  |
| [bot/reviews.ts](../../lib/bot/reviews.ts) | 101 | 4 |  |
| [bot/router.ts](../../lib/bot/router.ts) | 227 | 17 |  |
| [bot/sections.ts](../../lib/bot/sections.ts) | 11 | 1 |  |
| [bot/settings.ts](../../lib/bot/settings.ts) | 136 | 7 |  |
| [bot/stats.ts](../../lib/bot/stats.ts) | 111 | 7 |  |
| [bot/system.ts](../../lib/bot/system.ts) | 83 | 3 |  |
| [bot/ui.ts](../../lib/bot/ui.ts) | 66 | 11 |  |
| [lib/staff-context.ts](../../lib/staff-context.ts) | 13 | 2 |  |

## chat

**Онлайн-чат.** Переписка с посетителями витрины, операторы, ответы из Telegram через webhook бота.

- Читает: chat_messages, chat_operators, chat_threads, user
- Пишет: chat_messages, chat_operators, chat_telegram_messages, chat_threads, store_settings
- Зависит от: shared, ui, staff-bot, settings, i18n, db, system, auth, security, notifications, feeds
- Используется в: storefront, notifications, i18n, settings, admin, staff-bot

| Файл | Строк | Функций | Описание |
|---|--:|--:|---|
| [actions/chat.ts](../../app/actions/chat.ts) | 136 | 14 |  |
| [chat/page.tsx](../../app/admin/chat/page.tsx) | 14 | 1 |  |
| [chat/route.ts](../../app/api/admin/chat/route.ts) | 24 | 2 |  |
| [chat/route.ts](../../app/api/chat/route.ts) | 81 | 5 |  |
| [chat/route.ts](../../app/api/telegram/chat/route.ts) | 26 | 1 |  |
| [chat/chat-alert.tsx](../../components/chat/chat-alert.tsx) | 45 | 1 |  |
| [chat/chat-manager.tsx](../../components/chat/chat-manager.tsx) | 229 | 1 |  |
| [settings/chat-tab.tsx](../../components/settings/chat-tab.tsx) | 183 | 1 |  |
| [shop/chat-panel.tsx](../../components/shop/chat-panel.tsx) | 200 | 4 |  |
| [lib/beep.ts](../../lib/beep.ts) | 20 | 1 | A short sound for the open admin page. |
| [chat/hours.ts](../../lib/chat/hours.ts) | 33 | 2 |  |
| [chat/public.ts](../../lib/chat/public.ts) | 22 | 1 |  |
| [chat/store.ts](../../lib/chat/store.ts) | 130 | 13 |  |
| [chat/telegram.ts](../../lib/chat/telegram.ts) | 90 | 5 |  |
| [chat/types.ts](../../lib/chat/types.ts) | 28 | 0 |  |
| [chat/webhook.ts](../../lib/chat/webhook.ts) | 112 | 4 |  |

## design

**Конструктор витрины.** Блоки главной и других страниц, оформление поверх шаблона, шапка, меню, телефон, рулетка, свой CSS, черновик, предпросмотр, версии (design_versions) и свои шаблоны (design_templates), расписание (design_plans), свои шрифты (design_fonts), статистика блоков (design_clicks), страница товара и каталог изнутри.

- Читает: design_clicks, design_fonts, design_plans, design_templates, design_versions, pages, product_reviews, products, store_settings
- Пишет: design_clicks, design_fonts, design_plans, design_templates, design_versions, store_settings
- Зависит от: i18n, storefront, ui, shared, db, promotions, security, auth, settings, media, customers, catalog, content, system, notifications, analytics
- Используется в: content, customers, promotions, auth, cart, catalog, storefront, notifications, cron, security, feeds

| Файл | Строк | Функций | Описание |
|---|--:|--:|---|
| [(shop)/blocks.css](../../app/%28shop%29/blocks.css) | 300 | 0 |  |
| [(shop)/page-parts.css](../../app/%28shop%29/page-parts.css) | 47 | 0 |  |
| [actions/design.ts](../../app/actions/design.ts) | 272 | 22 |  |
| [design/page.tsx](../../app/admin/design/page.tsx) | 8 | 1 |  |
| [design-font/route.ts](../../app/api/admin/design-font/route.ts) | 28 | 2 |  |
| [[id]/route.ts](../../app/api/design-font/%5Bid%5D/route.ts) | 17 | 1 |  |
| [design-stat/route.ts](../../app/api/design-stat/route.ts) | 29 | 1 |  |
| [design/block-form.tsx](../../components/design/block-form.tsx) | 84 | 1 |  |
| [design/block-list.tsx](../../components/design/block-list.tsx) | 194 | 4 |  |
| [design/code-form.tsx](../../components/design/code-form.tsx) | 90 | 1 |  |
| [design/editor.tsx](../../components/design/editor.tsx) | 403 | 1 |  |
| [design/fonts-box.tsx](../../components/design/fonts-box.tsx) | 55 | 1 |  |
| [design/inputs.tsx](../../components/design/inputs.tsx) | 337 | 9 |  |
| [design/item-button.tsx](../../components/design/item-button.tsx) | 19 | 1 |  |
| [design/letter-sample.tsx](../../components/design/letter-sample.tsx) | 31 | 1 |  |
| [design/menu-form.tsx](../../components/design/menu-form.tsx) | 73 | 3 |  |
| [design/page-options.tsx](../../components/design/page-options.tsx) | 10 | 1 |  |
| [design/plans-box.tsx](../../components/design/plans-box.tsx) | 82 | 1 |  |
| [design/preview-pane.tsx](../../components/design/preview-pane.tsx) | 125 | 2 |  |
| [design/templates-tab.tsx](../../components/design/templates-tab.tsx) | 137 | 1 |  |
| [design/theme-form.tsx](../../components/design/theme-form.tsx) | 104 | 2 |  |
| [design/unsaved.ts](../../components/design/unsaved.ts) | 24 | 2 |  |
| [design/use-history.ts](../../components/design/use-history.ts) | 30 | 1 |  |
| [blocks/announcement-bar.tsx](../../components/shop/blocks/announcement-bar.tsx) | 23 | 1 |  |
| [blocks/block-stats.tsx](../../components/shop/blocks/block-stats.tsx) | 68 | 1 |  |
| [blocks/countdown.tsx](../../components/shop/blocks/countdown.tsx) | 44 | 1 |  |
| [blocks/frame.tsx](../../components/shop/blocks/frame.tsx) | 61 | 2 |  |
| [blocks/index.tsx](../../components/shop/blocks/index.tsx) | 48 | 1 |  |
| [blocks/media-blocks.tsx](../../components/shop/blocks/media-blocks.tsx) | 141 | 9 |  |
| [blocks/page-blocks.tsx](../../components/shop/blocks/page-blocks.tsx) | 22 | 1 |  |
| [blocks/parts.tsx](../../components/shop/blocks/parts.tsx) | 86 | 7 |  |
| [blocks/preview-bridge.tsx](../../components/shop/blocks/preview-bridge.tsx) | 83 | 1 |  |
| [blocks/recent-products.tsx](../../components/shop/blocks/recent-products.tsx) | 32 | 1 |  |
| [blocks/shop-blocks.tsx](../../components/shop/blocks/shop-blocks.tsx) | 90 | 4 |  |
| [blocks/text-blocks.tsx](../../components/shop/blocks/text-blocks.tsx) | 142 | 9 |  |
| [blocks/trust-blocks.tsx](../../components/shop/blocks/trust-blocks.tsx) | 151 | 6 |  |
| [blocks/video-player.tsx](../../components/shop/blocks/video-player.tsx) | 29 | 1 |  |
| [design/blocks.ts](../../lib/design/blocks.ts) | 442 | 17 |  |
| [design/clicks.ts](../../lib/design/clicks.ts) | 35 | 3 |  |
| [design/code.ts](../../lib/design/code.ts) | 62 | 6 | CSS written by the owner. It goes to the page as it is, so what could leave the style sheet or call another site is refused, not repaired: the owner sees the reason in the editor and the shop keeps w… |
| [design/color.ts](../../lib/design/color.ts) | 72 | 11 | Colour maths of the constructor: every colour the owner picks must stay readable. |
| [design/config.ts](../../lib/design/config.ts) | 85 | 2 |  |
| [design/current-letter.ts](../../lib/design/current-letter.ts) | 14 | 1 |  |
| [design/current.ts](../../lib/design/current.ts) | 75 | 1 |  |
| [design/fields.ts](../../lib/design/fields.ts) | 170 | 10 |  |
| [design/font-file.ts](../../lib/design/font-file.ts) | 60 | 6 | What a font file is, by its own bytes: the name and the type sent by the browser prove nothing. |
| [design/font-value.ts](../../lib/design/font-value.ts) | 2 | 1 | How a theme names an uploaded font, see OWN_FONT in fields.ts. |
| [design/fonts.ts](../../lib/design/fonts.ts) | 34 | 4 |  |
| [design/letter-look.ts](../../lib/design/letter-look.ts) | 38 | 2 |  |
| [design/pages.ts](../../lib/design/pages.ts) | 62 | 11 |  |
| [design/plan-days.ts](../../lib/design/plan-days.ts) | 15 | 2 |  |
| [design/plans.ts](../../lib/design/plans.ts) | 42 | 5 |  |
| [design/presets.ts](../../lib/design/presets.ts) | 149 | 8 |  |
| [design/preview.ts](../../lib/design/preview.ts) | 15 | 2 | Preview of the draft inside the constructor; shared by the proxy, the shop and the editor. |
| [design/reviews.ts](../../lib/design/reviews.ts) | 27 | 1 |  |
| [design/settle-plans.ts](../../lib/design/settle-plans.ts) | 28 | 1 |  |
| [design/shop-fields.ts](../../lib/design/shop-fields.ts) | 122 | 7 |  |
| [design/store.ts](../../lib/design/store.ts) | 193 | 17 |  |
| [design/theme-extra.ts](../../lib/design/theme-extra.ts) | 200 | 5 |  |
| [design/theme.ts](../../lib/design/theme.ts) | 336 | 15 |  |
| [design/video.ts](../../lib/design/video.ts) | 17 | 1 | Video id from any form of a YouTube address; null for everything else. |

## orders

**Заказы.** Создание, статусы, состав, история, склад при заказе, публичная страница заказа.

- Читает: analytics_events, customers, fiscal_refunds, notification_outbox, order_history, order_items, orders, payment_events, payment_gateways, payment_methods, payments, product_reviews, product_variants, products, promotion_usages, stock_movements
- Пишет: abandoned_carts, analytics_events, customers, order_history, order_items, orders, payments, product_questions, product_reviews, product_variants, products, stock_movements
- Зависит от: shared, i18n, ui, storefront, db, security, delivery, payments, auth, customers, system, notifications, promotions, settings, analytics, cart, admin, catalog, feeds, reviews
- Используется в: customers, cart, catalog, payments, notifications, i18n, analytics, delivery, reviews, prom, admin, staff-bot

| Файл | Строк | Функций | Описание |
|---|--:|--:|---|
| [[orderNumber]/page.tsx](../../app/%28shop%29/order/%5BorderNumber%5D/page.tsx) | 282 | 2 |  |
| [actions/orders.ts](../../app/actions/orders.ts) | 1006 | 13 |  |
| [actions/shop.ts](../../app/actions/shop.ts) | 1662 | 28 |  |
| [attention/page.tsx](../../app/admin/attention/page.tsx) | 70 | 1 |  |
| [[id]/page.tsx](../../app/admin/orders/%5Bid%5D/page.tsx) | 29 | 1 |  |
| [new/page.tsx](../../app/admin/orders/new/page.tsx) | 11 | 1 |  |
| [orders/page.tsx](../../app/admin/orders/page.tsx) | 41 | 1 |  |
| [orders/route.ts](../../app/api/orders/route.ts) | 70 | 2 |  |
| [[id]/route.ts](../../app/api/v1/me/orders/%5Bid%5D/route.ts) | 71 | 1 |  |
| [orders/route.ts](../../app/api/v1/me/orders/route.ts) | 57 | 1 |  |
| [payment/route.ts](../../app/api/v1/orders/%5Bnumber%5D/payment/route.ts) | 67 | 1 |  |
| [[number]/route.ts](../../app/api/v1/orders/%5Bnumber%5D/route.ts) | 44 | 1 |  |
| [lookup/route.ts](../../app/api/v1/orders/lookup/route.ts) | 41 | 1 |  |
| [orders/route.ts](../../app/api/v1/orders/route.ts) | 257 | 5 |  |
| [orders/delivery-place.tsx](../../components/orders/delivery-place.tsx) | 59 | 3 |  |
| [orders/order-builder.tsx](../../components/orders/order-builder.tsx) | 465 | 2 |  |
| [orders/order-detail.tsx](../../components/orders/order-detail.tsx) | 944 | 3 |  |
| [orders/order-receipt-section.tsx](../../components/orders/order-receipt-section.tsx) | 78 | 1 |  |
| [orders/order-receipt.tsx](../../components/orders/order-receipt.tsx) | 142 | 1 |  |
| [orders/orders-list.tsx](../../components/orders/orders-list.tsx) | 523 | 3 |  |
| [orders/status-badge.tsx](../../components/orders/status-badge.tsx) | 43 | 2 |  |
| [account/order-status-badge.tsx](../../components/shop/account/order-status-badge.tsx) | 52 | 4 |  |
| [account/recent-orders.tsx](../../components/shop/account/recent-orders.tsx) | 77 | 1 |  |
| [shop/order-purchase.tsx](../../components/shop/order-purchase.tsx) | 34 | 1 |  |
| [api/order-lookup.ts](../../lib/api/order-lookup.ts) | 88 | 1 |  |
| [lib/order-status.ts](../../lib/order-status.ts) | 170 | 8 |  |
| [orders/attention.ts](../../lib/orders/attention.ts) | 85 | 2 |  |
| [orders/guest-token.ts](../../lib/orders/guest-token.ts) | 59 | 4 |  |
| [orders/left-cart.ts](../../lib/orders/left-cart.ts) | 48 | 2 |  |
| [orders/order-number.ts](../../lib/orders/order-number.ts) | 35 | 2 |  |
| [shop/order-fulfillment.ts](../../lib/shop/order-fulfillment.ts) | 682 | 14 |  |
| [shop/order-totals.ts](../../lib/shop/order-totals.ts) | 26 | 1 | Single formula for order money so the admin builder and the storefront checkout cannot drift (H7). |
| [shop/stock-ledger.ts](../../lib/shop/stock-ledger.ts) | 52 | 1 |  |
| [scripts/recompute-orders-count.mjs](../../scripts/recompute-orders-count.mjs) | 127 | 3 | One-off re-sync of the denormalized `products.orders_count` with real orders (honest purchase counter, fix #1). |

## customers

**Покупатели и кабинет.** CRM-карточки клиентов, личный кабинет, адреса, избранное.

- Читает: account, customer_contacts, customers, orders, payments, products, user_addresses, user_favorites
- Пишет: customer_contacts, customers, user_addresses, user_favorites
- Зависит от: i18n, storefront, ui, shared, auth, db, orders, design, catalog, delivery, payments, promotions, system, cart, analytics
- Используется в: promotions, cart, catalog, storefront, orders, design

| Файл | Строк | Функций | Описание |
|---|--:|--:|---|
| [addresses/page.tsx](../../app/%28shop%29/account/%28protected%29/addresses/page.tsx) | 18 | 2 |  |
| [favorites/page.tsx](../../app/%28shop%29/account/%28protected%29/favorites/page.tsx) | 30 | 2 |  |
| [(protected)/layout.tsx](../../app/%28shop%29/account/%28protected%29/layout.tsx) | 55 | 1 |  |
| [[id]/page.tsx](../../app/%28shop%29/account/%28protected%29/orders/%5Bid%5D/page.tsx) | 259 | 3 |  |
| [orders/page.tsx](../../app/%28shop%29/account/%28protected%29/orders/page.tsx) | 165 | 2 |  |
| [(protected)/page.tsx](../../app/%28shop%29/account/%28protected%29/page.tsx) | 91 | 2 |  |
| [profile/page.tsx](../../app/%28shop%29/account/%28protected%29/profile/page.tsx) | 48 | 2 |  |
| [account/layout.tsx](../../app/%28shop%29/account/layout.tsx) | 10 | 1 |  |
| [favorites/page.tsx](../../app/%28shop%29/favorites/page.tsx) | 25 | 2 |  |
| [wishlist/page.tsx](../../app/%28shop%29/wishlist/page.tsx) | 8 | 1 |  |
| [actions/addresses.ts](../../app/actions/addresses.ts) | 266 | 5 |  |
| [actions/customers.ts](../../app/actions/customers.ts) | 354 | 10 |  |
| [actions/favorites.ts](../../app/actions/favorites.ts) | 96 | 7 |  |
| [actions/recently-viewed.ts](../../app/actions/recently-viewed.ts) | 18 | 1 |  |
| [customers/page.tsx](../../app/admin/customers/page.tsx) | 22 | 1 |  |
| [customers/customer-dialog.tsx](../../components/customers/customer-dialog.tsx) | 284 | 2 |  |
| [customers/customers-manager.tsx](../../components/customers/customers-manager.tsx) | 485 | 4 |  |
| [shop/account-nav.tsx](../../components/shop/account-nav.tsx) | 124 | 1 |  |
| [account/account-ui.tsx](../../components/shop/account/account-ui.tsx) | 57 | 2 |  |
| [account/quick-links.tsx](../../components/shop/account/quick-links.tsx) | 74 | 1 |  |
| [account/stat-cards.tsx](../../components/shop/account/stat-cards.tsx) | 82 | 2 |  |
| [account/utils.ts](../../components/shop/account/utils.ts) | 25 | 3 | Small shared helpers for the customer account area. |
| [shop/favorite-button.tsx](../../components/shop/favorite-button.tsx) | 43 | 1 |  |
| [shop/favorites-grid.tsx](../../components/shop/favorites-grid.tsx) | 98 | 1 |  |
| [shop/recently-viewed.tsx](../../components/shop/recently-viewed.tsx) | 48 | 1 |  |
| [customers/link.ts](../../lib/customers/link.ts) | 48 | 1 |  |
| [customers/sales.ts](../../lib/customers/sales.ts) | 43 | 1 |  |
| [shop/account-orders.ts](../../lib/shop/account-orders.ts) | 2 | 0 | Orders per page of the account history. |
| [shop/favorites-context.tsx](../../lib/shop/favorites-context.tsx) | 164 | 4 |  |
| [shop/recently-viewed.ts](../../lib/shop/recently-viewed.ts) | 39 | 3 |  |

## reviews

**Отзывы и вопросы.** Модерация, публикация, ответы, публичный API.

- Читает: product_questions, product_reviews, products
- Пишет: product_questions, product_reviews
- Зависит от: shared, security, ui, i18n, storefront, media, db, auth, orders, system, staff-bot, cart, notifications
- Используется в: cart, catalog, payments, storefront, orders, setup, settings, staff-bot

| Файл | Строк | Функций | Описание |
|---|--:|--:|---|
| [actions/feedback.ts](../../app/actions/feedback.ts) | 338 | 18 |  |
| [reviews/page.tsx](../../app/admin/reviews/page.tsx) | 51 | 1 |  |
| [[id]/route.ts](../../app/api/questions/%5Bid%5D/route.ts) | 37 | 2 |  |
| [questions/route.ts](../../app/api/questions/route.ts) | 41 | 2 |  |
| [photos/route.ts](../../app/api/reviews/%5Bid%5D/photos/route.ts) | 62 | 1 |  |
| [[id]/route.ts](../../app/api/reviews/%5Bid%5D/route.ts) | 41 | 2 |  |
| [reviews/route.ts](../../app/api/reviews/route.ts) | 41 | 2 |  |
| [questions/route.ts](../../app/api/v1/products/%5Bslug%5D/questions/route.ts) | 138 | 3 |  |
| [reviews/route.ts](../../app/api/v1/products/%5Bslug%5D/reviews/route.ts) | 147 | 4 |  |
| [feedback/feedback-manager.tsx](../../components/feedback/feedback-manager.tsx) | 615 | 9 |  |
| [shop/google-reviews-optin.tsx](../../components/shop/google-reviews-optin.tsx) | 83 | 2 |  |
| [shop/product-questions.tsx](../../components/shop/product-questions.tsx) | 95 | 1 |  |
| [shop/product-reviews.tsx](../../components/shop/product-reviews.tsx) | 263 | 3 |  |
| [shop/template-preview.tsx](../../components/shop/template-preview.tsx) | 271 | 4 |  |
| [shop/review-photos.ts](../../lib/shop/review-photos.ts) | 7 | 2 |  |
| [shop/review-summary.ts](../../lib/shop/review-summary.ts) | 22 | 1 | How many of the newest approved reviews the product page lists. |

## content

**Контент: страницы и статьи.** Инфостраницы, блог, API для них.

- Читает: article_categories, articles, pages
- Пишет: article_categories, articles, pages
- Зависит от: ui, i18n, shared, db, security, auth, catalog, storefront, design, feeds, media, system, settings
- Используется в: cart, storefront, design

| Файл | Строк | Функций | Описание |
|---|--:|--:|---|
| [[...rest]/page.tsx](../../app/%28shop%29/%5Bslug%5D/%5B...rest%5D/page.tsx) | 6 | 1 |  |
| [[slug]/page.tsx](../../app/%28shop%29/%5Bslug%5D/page.tsx) | 83 | 3 |  |
| [[slug]/page.tsx](../../app/%28shop%29/articles/%5Bslug%5D/page.tsx) | 191 | 2 |  |
| [articles/page.tsx](../../app/%28shop%29/articles/page.tsx) | 124 | 2 |  |
| [[slug]/page.tsx](../../app/%28shop%29/p/%5Bslug%5D/page.tsx) | 57 | 2 |  |
| [actions/articles.ts](../../app/actions/articles.ts) | 303 | 14 |  |
| [actions/pages.ts](../../app/actions/pages.ts) | 248 | 11 |  |
| [articles/page.tsx](../../app/admin/articles/page.tsx) | 32 | 1 |  |
| [pages/page.tsx](../../app/admin/pages/page.tsx) | 28 | 1 |  |
| [[id]/route.ts](../../app/api/articles/%5Bid%5D/route.ts) | 50 | 3 |  |
| [articles/route.ts](../../app/api/articles/route.ts) | 58 | 2 |  |
| [[id]/route.ts](../../app/api/pages/%5Bid%5D/route.ts) | 50 | 3 |  |
| [pages/route.ts](../../app/api/pages/route.ts) | 46 | 2 |  |
| [articles/article-editor-dialog.tsx](../../components/articles/article-editor-dialog.tsx) | 380 | 1 |  |
| [articles/articles-manager.tsx](../../components/articles/articles-manager.tsx) | 372 | 1 |  |
| [pages/page-editor-dialog.tsx](../../components/pages/page-editor-dialog.tsx) | 353 | 1 |  |
| [pages/pages-manager.tsx](../../components/pages/pages-manager.tsx) | 334 | 1 |  |
| [shop/article-card.tsx](../../components/shop/article-card.tsx) | 111 | 1 |  |
| [shop/articles.ts](../../lib/shop/articles.ts) | 168 | 4 |  |
| [shop/pages.ts](../../lib/shop/pages.ts) | 122 | 7 |  |
| [scripts/seed-articles.mjs](../../scripts/seed-articles.mjs) | 297 | 1 | One-off seed: fills article_categories and articles with store-related content. |

## media

**Файлы и изображения.** Загрузка, S3/Blob/локальный диск, прокси картинок.

- Читает: categories, media_library, order_items, products
- Пишет: media_library, order_items, products
- Зависит от: auth, ui, shared, settings, security, db, i18n, system, storefront, prom
- Используется в: content, promotions, cart, catalog, storefront, notifications, analytics, db, design, reviews, prom, settings, feeds

| Файл | Строк | Функций | Описание |
|---|--:|--:|---|
| [actions/media.ts](../../app/actions/media.ts) | 65 | 5 |  |
| [actions/storage.ts](../../app/actions/storage.ts) | 228 | 9 |  |
| [media/page.tsx](../../app/admin/media/page.tsx) | 11 | 1 |  |
| [upload/route.ts](../../app/api/admin/upload/route.ts) | 135 | 3 |  |
| [media/route.ts](../../app/api/media/route.ts) | 13 | 1 |  |
| [[...path]/route.ts](../../app/uploads/%5B...path%5D/route.ts) | 17 | 1 |  |
| [[...path]/serve-local.ts](../../app/uploads/%5B...path%5D/serve-local.ts) | 55 | 2 |  |
| [media/media-manager.tsx](../../components/media/media-manager.tsx) | 215 | 1 |  |
| [media/media-picker.tsx](../../components/media/media-picker.tsx) | 97 | 1 |  |
| [api/blob-url.ts](../../lib/api/blob-url.ts) | 18 | 1 | True only for URLs that actually live in this project's Vercel Blob store. |
| [api/image-kind.ts](../../lib/api/image-kind.ts) | 50 | 3 | Identify an uploaded image from its bytes, never from `File.type` or the original filename. |
| [api/proxy-image.ts](../../lib/api/proxy-image.ts) | 119 | 2 |  |
| [lib/media.ts](../../lib/media.ts) | 91 | 4 | Media library registry: every uploaded photo gets a row with alt texts, |
| [shop/own-image-url.ts](../../lib/shop/own-image-url.ts) | 105 | 10 |  |
| [lib/storage.ts](../../lib/storage.ts) | 327 | 19 | Product-photo storage driver. |
| [scripts/migrate-images-to-blob.mjs](../../scripts/migrate-images-to-blob.mjs) | 85 | 2 | One-off migration: download every external (images.prom.ua) product image, upload it to Vercel Blob and rewrite the URLs in `products.images` and `order_items.image`. |
| [imports/sample_products.csv](../../uploads/imports/sample_products.csv) | 6 | 0 |  |
| [imports/sample_products.xml](../../uploads/imports/sample_products.xml) | 59 | 0 |  |

## catalog

**Каталог и товары.** Товары, варианты, категории, группы, поиск, CSV/XLSX, корзина удалённых.

- Читает: categories, import_tasks, marketplace_categories, order_items, orders, product_category, product_characteristics, product_group_items, product_groups, product_variants, products, promotions, site_groups, stock_movements
- Пишет: categories, import_tasks, product_category, product_characteristics, product_group_items, product_groups, product_variants, products
- Зависит от: ui, i18n, storefront, shared, db, auth, design, media, cart, security, feeds, admin, payments, analytics, customers, prom, reviews, system, settings, orders, rozetka, setup, promotions, notifications
- Используется в: content, customers, promotions, auth, cart, storefront, orders, analytics, design, prom, rozetka, admin, staff-bot

| Файл | Строк | Функций | Описание |
|---|--:|--:|---|
| [catalog/loading.tsx](../../app/%28shop%29/catalog/loading.tsx) | 26 | 2 |  |
| [catalog/page.tsx](../../app/%28shop%29/catalog/page.tsx) | 188 | 3 |  |
| [[slug]/page.tsx](../../app/%28shop%29/category/%5Bslug%5D/page.tsx) | 189 | 3 |  |
| [[slug]/page.tsx](../../app/%28shop%29/product/%5Bslug%5D/page.tsx) | 417 | 6 |  |
| [actions/admin-search.ts](../../app/actions/admin-search.ts) | 62 | 2 |  |
| [actions/catalog.ts](../../app/actions/catalog.ts) | 18 | 1 |  |
| [actions/categories.ts](../../app/actions/categories.ts) | 306 | 12 |  |
| [actions/groups.ts](../../app/actions/groups.ts) | 221 | 10 |  |
| [actions/import.ts](../../app/actions/import.ts) | 391 | 5 |  |
| [actions/products.ts](../../app/actions/products.ts) | 1263 | 31 |  |
| [categories/page.tsx](../../app/admin/categories/page.tsx) | 11 | 1 |  |
| [groups/page.tsx](../../app/admin/groups/page.tsx) | 11 | 1 |  |
| [import/page.tsx](../../app/admin/import/page.tsx) | 23 | 1 |  |
| [edit/page.tsx](../../app/admin/products/%5Bid%5D/edit/page.tsx) | 108 | 1 |  |
| [new/page.tsx](../../app/admin/products/new/page.tsx) | 26 | 1 |  |
| [products/page.tsx](../../app/admin/products/page.tsx) | 46 | 1 |  |
| [trash/page.tsx](../../app/admin/trash/page.tsx) | 11 | 1 |  |
| [export/route.ts](../../app/api/admin/products/export/route.ts) | 155 | 1 |  |
| [search/route.ts](../../app/api/search/route.ts) | 37 | 1 |  |
| [categories/route.ts](../../app/api/v1/categories/route.ts) | 21 | 1 |  |
| [[slug]/route.ts](../../app/api/v1/products/%5Bslug%5D/route.ts) | 60 | 1 |  |
| [products/route.ts](../../app/api/v1/products/route.ts) | 102 | 1 |  |
| [admin/demo-catalog-card.tsx](../../components/admin/demo-catalog-card.tsx) | 81 | 1 |  |
| [admin/global-search.tsx](../../components/admin/global-search.tsx) | 151 | 1 |  |
| [components/categories-manager.tsx](../../components/categories-manager.tsx) | 427 | 1 |  |
| [components/groups-manager.tsx](../../components/groups-manager.tsx) | 365 | 1 |  |
| [components/import-manager.tsx](../../components/import-manager.tsx) | 642 | 6 |  |
| [products/category-cascader.tsx](../../components/products/category-cascader.tsx) | 164 | 1 |  |
| [products/image-uploader.tsx](../../components/products/image-uploader.tsx) | 293 | 4 |  |
| [products/inline-edit-cell.tsx](../../components/products/inline-edit-cell.tsx) | 139 | 3 |  |
| [products/product-form.tsx](../../components/products/product-form.tsx) | 901 | 1 |  |
| [products/product-variants-editor.tsx](../../components/products/product-variants-editor.tsx) | 318 | 3 |  |
| [products/products-table.tsx](../../components/products/products-table.tsx) | 977 | 2 |  |
| [products/stock-history.tsx](../../components/products/stock-history.tsx) | 67 | 1 |  |
| [shop/catalog-categories-mobile.tsx](../../components/shop/catalog-categories-mobile.tsx) | 213 | 1 |  |
| [shop/catalog-toolbar.tsx](../../components/shop/catalog-toolbar.tsx) | 397 | 1 |  |
| [shop/catalog-view.tsx](../../components/shop/catalog-view.tsx) | 67 | 1 |  |
| [shop/category-mega-menu.tsx](../../components/shop/category-mega-menu.tsx) | 215 | 1 |  |
| [shop/infinite-products.tsx](../../components/shop/infinite-products.tsx) | 124 | 1 |  |
| [shop/product-card.tsx](../../components/shop/product-card.tsx) | 307 | 1 |  |
| [shop/product-description.tsx](../../components/shop/product-description.tsx) | 12 | 1 |  |
| [shop/product-dimensions.tsx](../../components/shop/product-dimensions.tsx) | 95 | 2 |  |
| [shop/product-gallery.tsx](../../components/shop/product-gallery.tsx) | 484 | 2 |  |
| [shop/product-purchase-panel.tsx](../../components/shop/product-purchase-panel.tsx) | 402 | 3 |  |
| [shop/product-sticky-buy-bar.tsx](../../components/shop/product-sticky-buy-bar.tsx) | 90 | 1 |  |
| [shop/product-tabs.tsx](../../components/shop/product-tabs.tsx) | 106 | 1 |  |
| [shop/product-variant-selector.tsx](../../components/shop/product-variant-selector.tsx) | 119 | 2 |  |
| [shop/search-box.tsx](../../components/shop/search-box.tsx) | 201 | 2 |  |
| [shop/use-catalog-view.ts](../../components/shop/use-catalog-view.ts) | 17 | 2 |  |
| [components/trash-manager.tsx](../../components/trash-manager.tsx) | 278 | 1 |  |
| [lib/csv.ts](../../lib/csv.ts) | 15 | 1 | Escape a value for CSV: wrap in quotes and double any inner quotes. |
| [lib/import-csv.ts](../../lib/import-csv.ts) | 215 | 5 | CSV parsing for the admin product import. |
| [lib/product-slug.ts](../../lib/product-slug.ts) | 87 | 2 |  |
| [products/bulk-characteristics.ts](../../lib/products/bulk-characteristics.ts) | 72 | 2 | Bulk brand + characteristics editing: normalization and upsert planning. |
| [products/match-variants.ts](../../lib/products/match-variants.ts) | 25 | 1 |  |
| [products/sku-conflict.ts](../../lib/products/sku-conflict.ts) | 37 | 1 |  |
| [products/variant-matrix.ts](../../lib/products/variant-matrix.ts) | 66 | 5 |  |
| [products/variant-sku-match.ts](../../lib/products/variant-sku-match.ts) | 12 | 1 |  |
| [shop/backfill-product-sizes.ts](../../lib/shop/backfill-product-sizes.ts) | 118 | 2 |  |
| [shop/catalog-paging.ts](../../lib/shop/catalog-paging.ts) | 20 | 1 | Pure paging normalization for catalog queries. |
| [shop/catalog-search.ts](../../lib/shop/catalog-search.ts) | 156 | 8 |  |
| [shop/catalog-view.ts](../../lib/shop/catalog-view.ts) | 14 | 2 | Grid or list of the catalog, remembered when the owner lets the visitor choose. |
| [shop/category-aliases.ts](../../lib/shop/category-aliases.ts) | 46 | 4 | Prom.ua breadcrumbs often use a broader caption than the demo tree ("Техніка та електроніка" vs seeded "Електроніка"). |
| [shop/category-trail.ts](../../lib/shop/category-trail.ts) | 16 | 2 |  |
| [shop/hero-products.ts](../../lib/shop/hero-products.ts) | 28 | 2 |  |
| [shop/product-path.ts](../../lib/shop/product-path.ts) | 14 | 1 | Extracts the product slug from a storefront path recorded in analytics, e.g. |
| [shop/purchase-count.ts](../../lib/shop/purchase-count.ts) | 71 | 2 |  |
| [lib/slug.ts](../../lib/slug.ts) | 18 | 1 |  |
| [lib/unique-slug.ts](../../lib/unique-slug.ts) | 27 | 2 |  |
| [lib/xlsx.ts](../../lib/xlsx.ts) | 131 | 5 | Minimal XLSX writer for tabular exports: inline strings + numbers, one |
| [scripts/seed-100-products.mjs](../../scripts/seed-100-products.mjs) | 189 | 7 | Seeds the catalog up to 100 products with full feature coverage: |

## settings

**Настройки магазина.** store_settings: чтение, нормализация, сохранение, вкладки админки.

- Читает: delivery_methods, payment_gateways, payment_methods, store_settings
- Пишет: delivery_methods, payment_methods, store_settings
- Зависит от: ui, shared, i18n, storefront, db, security, auth, delivery, system, notifications, payments, reviews, admin, staff-bot, chat, prom, media
- Используется в: content, promotions, auth, cart, catalog, payments, storefront, orders, notifications, system, analytics, chat, delivery, cron, design, security, media, prom, admin, feeds, staff-bot

| Файл | Строк | Функций | Описание |
|---|--:|--:|---|
| [actions/settings-store.ts](../../app/actions/settings-store.ts) | 420 | 9 |  |
| [actions/settings.ts](../../app/actions/settings.ts) | 259 | 9 |  |
| [settings/page.tsx](../../app/admin/settings/page.tsx) | 16 | 1 |  |
| [store/route.ts](../../app/api/v1/store/route.ts) | 70 | 1 |  |
| [settings/ads-tab.tsx](../../components/settings/ads-tab.tsx) | 229 | 3 |  |
| [settings/branding-tab.tsx](../../components/settings/branding-tab.tsx) | 84 | 1 |  |
| [settings/contacts-tab.tsx](../../components/settings/contacts-tab.tsx) | 190 | 1 |  |
| [settings/design-tab.tsx](../../components/settings/design-tab.tsx) | 266 | 2 |  |
| [settings/email-tab.tsx](../../components/settings/email-tab.tsx) | 255 | 1 |  |
| [settings/general-tab.tsx](../../components/settings/general-tab.tsx) | 161 | 1 |  |
| [settings/google-auth-tab.tsx](../../components/settings/google-auth-tab.tsx) | 167 | 1 |  |
| [settings/homepage-tab.tsx](../../components/settings/homepage-tab.tsx) | 228 | 1 |  |
| [settings/image-field.tsx](../../components/settings/image-field.tsx) | 131 | 1 |  |
| [settings/notifications-tab.tsx](../../components/settings/notifications-tab.tsx) | 64 | 1 |  |
| [settings/secret-clear.tsx](../../components/settings/secret-clear.tsx) | 34 | 1 |  |
| [settings/seo-tab.tsx](../../components/settings/seo-tab.tsx) | 148 | 1 |  |
| [settings/settings-manager.tsx](../../components/settings/settings-manager.tsx) | 277 | 4 |  |
| [settings/settings-types.ts](../../components/settings/settings-types.ts) | 41 | 2 |  |
| [settings/social-tab.tsx](../../components/settings/social-tab.tsx) | 100 | 1 |  |
| [settings/storage-tab.tsx](../../components/settings/storage-tab.tsx) | 305 | 2 |  |
| [settings/system-tab.tsx](../../components/settings/system-tab.tsx) | 97 | 1 |  |
| [settings/widget-tab.tsx](../../components/settings/widget-tab.tsx) | 127 | 1 |  |
| [lib/store-settings-normalize.ts](../../lib/store-settings-normalize.ts) | 861 | 16 | Pure helpers for store_settings rows. |
| [lib/store-settings.ts](../../lib/store-settings.ts) | 148 | 4 | Plain (non-"use server") module for reading store settings. |

## system

**Система: логи, обновления.** Журнал действий, журнал ошибок, проверка версии, healthcheck.

- Читает: admin_logs, error_logs
- Пишет: admin_logs, error_logs
- Зависит от: ui, shared, i18n, db, auth, security, cron, settings
- Используется в: content, customers, promotions, auth, cart, catalog, payments, orders, notifications, analytics, chat, delivery, cron, setup, db, design, reviews, security, media, prom, settings, admin, staff-bot

| Файл | Строк | Функций | Описание |
|---|--:|--:|---|
| [actions/admin-logs.ts](../../app/actions/admin-logs.ts) | 112 | 2 |  |
| [actions/error-logs.ts](../../app/actions/error-logs.ts) | 81 | 4 |  |
| [actions/system-update.ts](../../app/actions/system-update.ts) | 62 | 1 |  |
| [error-logs/page.tsx](../../app/admin/error-logs/page.tsx) | 21 | 1 |  |
| [logs/page.tsx](../../app/admin/logs/page.tsx) | 16 | 1 |  |
| [updates/page.tsx](../../app/admin/updates/page.tsx) | 46 | 2 |  |
| [health/route.ts](../../app/api/health/route.ts) | 44 | 1 |  |
| [admin-logs/logs-viewer.tsx](../../components/admin-logs/logs-viewer.tsx) | 293 | 5 |  |
| [error-logs/error-logs-viewer.tsx](../../components/error-logs/error-logs-viewer.tsx) | 273 | 3 |  |
| [updates/db-schema-panel.tsx](../../components/updates/db-schema-panel.tsx) | 131 | 1 |  |
| [updates/updates-panel.tsx](../../components/updates/updates-panel.tsx) | 152 | 1 |  |
| [lib/app-version.ts](../../lib/app-version.ts) | 12 | 0 |  |
| [lib/audit-log.ts](../../lib/audit-log.ts) | 96 | 4 |  |
| [lib/server-errors.ts](../../lib/server-errors.ts) | 203 | 8 | Centralized server-side error reporting. |
| [lib/version.ts](../../lib/version.ts) | 33 | 3 | Minimal semver-ish helpers for comparing app release versions (tags like `v1.0.14` / `1.0.14`). |
| [scripts/updater.py](../../scripts/updater.py) | 129 | 0 |  |

## storefront

**Витрина: общее.** Макет, главная, шапка и подвал, общие запросы lib/shop/queries.ts, шаблоны оформления.

- Читает: articles, categories, delivery_methods, order_items, orders, pages, payment_gateways, payment_methods, product_category, product_characteristics, product_group_items, product_questions, product_reviews, product_variants, products, promotions, user
- Пишет: order_items
- Зависит от: i18n, shared, ui, design, catalog, promotions, settings, media, auth, cart, feeds, customers, analytics, chat, db, setup, security, content, payments, reviews
- Используется в: content, customers, promotions, auth, cart, catalog, payments, orders, notifications, analytics, delivery, setup, design, reviews, media, prom, settings, admin, feeds, staff-bot

| Файл | Строк | Функций | Описание |
|---|--:|--:|---|
| [(shop)/games.css](../../app/%28shop%29/games.css) | 253 | 0 |  |
| [(shop)/layout.tsx](../../app/%28shop%29/layout.tsx) | 215 | 2 |  |
| [(shop)/not-found.tsx](../../app/%28shop%29/not-found.tsx) | 6 | 1 |  |
| [(shop)/page.tsx](../../app/%28shop%29/page.tsx) | 600 | 2 |  |
| [(shop)/popup-motion.css](../../app/%28shop%29/popup-motion.css) | 227 | 0 |  |
| [(shop)/shop-styles.css](../../app/%28shop%29/shop-styles.css) | 2608 | 0 |  |
| [photo/route.ts](../../app/api/photo/route.ts) | 55 | 2 |  |
| [app/error.tsx](../../app/error.tsx) | 62 | 2 |  |
| [app/global-error.tsx](../../app/global-error.tsx) | 30 | 1 |  |
| [app/globals.css](../../app/globals.css) | 1537 | 0 |  |
| [app/layout.tsx](../../app/layout.tsx) | 142 | 2 |  |
| [app/not-found.tsx](../../app/not-found.tsx) | 18 | 2 |  |
| [shop/addresses-manager.tsx](../../components/shop/addresses-manager.tsx) | 358 | 1 |  |
| [shop/after-locale.tsx](../../components/shop/after-locale.tsx) | 27 | 3 |  |
| [shop/contact-widget.tsx](../../components/shop/contact-widget.tsx) | 188 | 5 |  |
| [shop/copy-requisites.tsx](../../components/shop/copy-requisites.tsx) | 107 | 2 |  |
| [shop/footer-section.tsx](../../components/shop/footer-section.tsx) | 50 | 1 |  |
| [shop/frequently-bought-together.tsx](../../components/shop/frequently-bought-together.tsx) | 189 | 3 |  |
| [shop/header-logo.tsx](../../components/shop/header-logo.tsx) | 37 | 2 |  |
| [shop/home-hero-carousel.tsx](../../components/shop/home-hero-carousel.tsx) | 199 | 1 |  |
| [shop/home-hero.tsx](../../components/shop/home-hero.tsx) | 661 | 28 |  |
| [shop/json-ld.tsx](../../components/shop/json-ld.tsx) | 20 | 1 | Renders a JSON-LD structured-data script for search engines. |
| [shop/loading-image.tsx](../../components/shop/loading-image.tsx) | 61 | 1 |  |
| [shop/locale-modal.tsx](../../components/shop/locale-modal.tsx) | 124 | 2 |  |
| [shop/mobile-bottom-nav.tsx](../../components/shop/mobile-bottom-nav.tsx) | 192 | 1 |  |
| [shop/not-found-message.tsx](../../components/shop/not-found-message.tsx) | 34 | 1 |  |
| [shop/photo-fill.tsx](../../components/shop/photo-fill.tsx) | 96 | 4 |  |
| [shop/profile-form.tsx](../../components/shop/profile-form.tsx) | 553 | 6 |  |
| [shop/session-expired-redirect.tsx](../../components/shop/session-expired-redirect.tsx) | 19 | 1 |  |
| [shop/site-footer.tsx](../../components/shop/site-footer.tsx) | 315 | 6 |  |
| [shop/site-header.tsx](../../components/shop/site-header.tsx) | 235 | 4 |  |
| [shop/styled-header.tsx](../../components/shop/styled-header.tsx) | 198 | 1 |  |
| [shop/action-failed.ts](../../lib/shop/action-failed.ts) | 8 | 2 | For `.catch()` on a server action or a sign-in call: a dropped connection rejects the promise, and the form would keep its spinner for good. |
| [shop/ads-item-id.ts](../../lib/shop/ads-item-id.ts) | 7 | 1 | One id of a product for Google: the feed of Merchant Center and every event of the shop must name it alike, or remarketing cannot find the product it has seen. |
| [shop/after-login.ts](../../lib/shop/after-login.ts) | 14 | 2 |  |
| [arcade/bright-games.ts](../../lib/shop/arcade/bright-games.ts) | 397 | 7 |  |
| [arcade/core.ts](../../lib/shop/arcade/core.ts) | 83 | 9 |  |
| [arcade/winter-games.ts](../../lib/shop/arcade/winter-games.ts) | 653 | 13 |  |
| [shop/browser-keys.ts](../../lib/shop/browser-keys.ts) | 34 | 1 | What the browser of a visitor remembers between pages. |
| [shop/cache.ts](../../lib/shop/cache.ts) | 15 | 1 |  |
| [shop/combine-discounts.ts](../../lib/shop/combine-discounts.ts) | 35 | 2 |  |
| [shop/contact-links.ts](../../lib/shop/contact-links.ts) | 61 | 7 |  |
| [shop/delivery-price.ts](../../lib/shop/delivery-price.ts) | 28 | 3 | The shop's own delivery price, set per method in admin → Доставка and kept in delivery_methods.config as `price` / `freeFrom`. |
| [shop/dimensions.ts](../../lib/shop/dimensions.ts) | 84 | 9 | Sizes of furniture, read from the characteristics of a product. |
| [shop/format.ts](../../lib/shop/format.ts) | 41 | 4 | Pure formatting helpers usable from both server and client components. |
| [shop/hero-inherited.ts](../../lib/shop/hero-inherited.ts) | 44 | 2 |  |
| [shop/hero-text.ts](../../lib/shop/hero-text.ts) | 17 | 1 | Hero texts older versions saved into the settings by themselves; the shop owner never wrote them. |
| [shop/home-hero-slides.ts](../../lib/shop/home-hero-slides.ts) | 141 | 3 |  |
| [shop/home-layout.ts](../../lib/shop/home-layout.ts) | 80 | 5 |  |
| [shop/last-submit.ts](../../lib/shop/last-submit.ts) | 20 | 2 | The last checkout try of this tab, so a repeat finds its order again. |
| [shop/list-memory.ts](../../lib/shop/list-memory.ts) | 36 | 4 | "Show more" lists survive opening a product and going back. |
| [shop/pending-order.ts](../../lib/shop/pending-order.ts) | 27 | 2 | The order this browser went to pay online and what it was made from. |
| [shop/phone-owner.ts](../../lib/shop/phone-owner.ts) | 17 | 1 |  |
| [shop/phone.ts](../../lib/shop/phone.ts) | 52 | 5 | The 9 digits after +380. They never start with 0: that is the 0 of the local form (067…) typed after the prefix, or a number that is not complete yet. |
| [shop/photo-cutout.ts](../../lib/shop/photo-cutout.ts) | 254 | 11 |  |
| [shop/photo-frame.ts](../../lib/shop/photo-frame.ts) | 25 | 3 | Shapes a photo may be asked for; few of them, so the cache stays small. |
| [shop/photo-source.ts](../../lib/shop/photo-source.ts) | 38 | 4 |  |
| [shop/preorder-lines.ts](../../lib/shop/preorder-lines.ts) | 30 | 2 |  |
| [shop/preorder.ts](../../lib/shop/preorder.ts) | 48 | 5 |  |
| [shop/promises.ts](../../lib/shop/promises.ts) | 77 | 5 |  |
| [shop/purchase-limit.ts](../../lib/shop/purchase-limit.ts) | 6 | 1 |  |
| [shop/queries.ts](../../lib/shop/queries.ts) | 2032 | 86 |  |
| [shop/reserved-slugs.ts](../../lib/shop/reserved-slugs.ts) | 20 | 1 | First path segments that already belong to the shop, the admin center or a file route. |
| [shop/row-id.ts](../../lib/shop/row-id.ts) | 10 | 1 | The row id in an old `/product/123` or `/category/123` address, or null. |
| [shop/storefront-ttl.ts](../../lib/shop/storefront-ttl.ts) | 16 | 1 |  |
| [shop/template-copy.ts](../../lib/shop/template-copy.ts) | 496 | 1 |  |
| [shop/template-fonts.ts](../../lib/shop/template-fonts.ts) | 116 | 5 |  |
| [shop/template-layouts.ts](../../lib/shop/template-layouts.ts) | 103 | 1 |  |
| [shop/templates.ts](../../lib/shop/templates.ts) | 848 | 4 |  |
| [shop/tone.ts](../../lib/shop/tone.ts) | 18 | 1 |  |
| [shop/white-sheet.ts](../../lib/shop/white-sheet.ts) | 14 | 1 | Goods on a white sheet: most of the edge of these RGBA pixels is white. |
| [public/dev-perf-patch.js](../../public/dev-perf-patch.js) | 16 | 0 |  |
| [public/dom-patch.js](../../public/dom-patch.js) | 19 | 0 |  |

## admin

**Админка: каркас.** Макет, меню, поиск, темы, горячие клавиши, дашборд.

- Читает: delivery_methods, payment_methods, products
- Зависит от: i18n, auth, ui, shared, catalog, orders, settings, db, chat, analytics, setup, storefront, system, payments
- Используется в: promotions, catalog, orders, settings

| Файл | Строк | Функций | Описание |
|---|--:|--:|---|
| [[...slug]/page.tsx](../../app/admin/%5B...slug%5D/page.tsx) | 6 | 1 |  |
| [admin/layout.tsx](../../app/admin/layout.tsx) | 70 | 3 |  |
| [admin/not-found.tsx](../../app/admin/not-found.tsx) | 30 | 1 |  |
| [admin/page.tsx](../../app/admin/page.tsx) | 400 | 4 |  |
| [components/admin-header.tsx](../../components/admin-header.tsx) | 78 | 1 |  |
| [components/admin-shell.tsx](../../components/admin-shell.tsx) | 52 | 1 |  |
| [components/admin-sidebar.tsx](../../components/admin-sidebar.tsx) | 285 | 2 |  |
| [admin/bulk-action-drawer.tsx](../../components/admin/bulk-action-drawer.tsx) | 77 | 1 |  |
| [admin/column-toggle.tsx](../../components/admin/column-toggle.tsx) | 81 | 2 |  |
| [admin/filter-preset-bar.tsx](../../components/admin/filter-preset-bar.tsx) | 148 | 1 |  |
| [admin/new-order-alert.tsx](../../components/admin/new-order-alert.tsx) | 49 | 1 |  |
| [admin/page-numbers.tsx](../../components/admin/page-numbers.tsx) | 26 | 2 |  |
| [admin/use-admin-hotkeys.ts](../../components/admin/use-admin-hotkeys.ts) | 36 | 1 |  |
| [components/store-mark.tsx](../../components/store-mark.tsx) | 56 | 1 |  |
| [admin/admin-themes.ts](../../lib/admin/admin-themes.ts) | 140 | 3 | Admin panel color themes. Applied on the admin layout wrapper via [data-admin-theme="..."]. |
| [admin/column-visibility.ts](../../lib/admin/column-visibility.ts) | 35 | 2 | Column-visibility helpers for admin tables. |
| [admin/filter-presets.ts](../../lib/admin/filter-presets.ts) | 88 | 6 |  |
| [admin/hotkeys.ts](../../lib/admin/hotkeys.ts) | 49 | 2 | Admin list keyboard shortcuts (orders/products). |
| [admin/local-storage-store.ts](../../lib/admin/local-storage-store.ts) | 91 | 1 | A tiny external store for one localStorage key, built for `useSyncExternalStore`. |

## ui

**UI-кит.** Базовые компоненты shadcn/Radix.

- Зависит от: shared
- Используется в: content, customers, promotions, auth, cart, catalog, payments, storefront, orders, notifications, system, analytics, chat, delivery, cron, setup, design, reviews, security, media, prom, settings, admin, staff-bot

| Файл | Строк | Функций | Описание |
|---|--:|--:|---|
| [ui/alert-dialog.tsx](../../components/ui/alert-dialog.tsx) | 141 | 8 |  |
| [ui/badge.tsx](../../components/ui/badge.tsx) | 36 | 1 |  |
| [ui/button.tsx](../../components/ui/button.tsx) | 56 | 1 |  |
| [ui/card.tsx](../../components/ui/card.tsx) | 79 | 6 |  |
| [ui/dialog.tsx](../../components/ui/dialog.tsx) | 122 | 6 |  |
| [ui/dropdown-menu.tsx](../../components/ui/dropdown-menu.tsx) | 203 | 9 |  |
| [ui/input.tsx](../../components/ui/input.tsx) | 22 | 1 |  |
| [ui/label.tsx](../../components/ui/label.tsx) | 26 | 1 |  |
| [ui/popover.tsx](../../components/ui/popover.tsx) | 31 | 1 |  |
| [ui/radio-group.tsx](../../components/ui/radio-group.tsx) | 44 | 2 |  |
| [ui/select.tsx](../../components/ui/select.tsx) | 160 | 7 |  |
| [ui/sheet.tsx](../../components/ui/sheet.tsx) | 140 | 6 |  |
| [ui/sonner.tsx](../../components/ui/sonner.tsx) | 45 | 1 |  |
| [ui/switch.tsx](../../components/ui/switch.tsx) | 29 | 1 |  |
| [ui/table.tsx](../../components/ui/table.tsx) | 117 | 8 |  |
| [ui/tabs.tsx](../../components/ui/tabs.tsx) | 55 | 3 |  |
| [ui/textarea.tsx](../../components/ui/textarea.tsx) | 22 | 1 |  |

## devops

**Сборка, деплой, скрипты.** Docker, установщик VPS, CI, сиды, конфиги.

- Читает: account, analytics_events, article_categories, customers, orders, products, user
- Пишет: abandoned_carts, account, analytics_events, articles, customers, order_history, order_items, orders, product_questions, product_reviews, products, promotions, stock_movements, user
- Используется в: db

| Файл | Строк | Функций | Описание |
|---|--:|--:|---|
| [.dockerignore](../../.dockerignore) | 15 | 0 |  |
| [.env.example](../../.env.example) | 164 | 0 | ── Universal Magazine — переменные окружения ────────────────────────────── Скопируйте этот файл в .env.local и при необходимости отредактируйте: cp .env.example .env.local Подключение к локальной ба… |
| [.github/dependabot.yml](../../.github/dependabot.yml) | 9 | 0 | Dependabot keeps npm dependencies up to date. |
| [workflows-available/ci.yml](../../.github/workflows-available/ci.yml) | 46 | 0 | Required checks before a release: lint, TypeScript and unit tests. |
| [workflows-available/generator-generic-ossf-slsa3-publish.yml](../../.github/workflows-available/generator-generic-ossf-slsa3-publish.yml) | 66 | 0 | This workflow uses actions that are not certified by GitHub. |
| [workflows-available/release.yml](../../.github/workflows-available/release.yml) | 128 | 0 | Release pipeline with SLSA provenance. |
| [workflows/ci.yml](../../.github/workflows/ci.yml) | 83 | 0 |  |
| [workflows/codeql.yml](../../.github/workflows/codeql.yml) | 103 | 0 | For most projects, this workflow file will not need changing; you simply need to commit it to your repository. |
| [workflows/e2e.yml](../../.github/workflows/e2e.yml) | 81 | 0 |  |
| [workflows/generator-generic-ossf-slsa3-publish.yml](../../.github/workflows/generator-generic-ossf-slsa3-publish.yml) | 70 | 0 | This workflow uses actions that are not certified by GitHub. |
| [workflows/release.yml](../../.github/workflows/release.yml) | 208 | 0 | Release pipeline with SLSA provenance. |
| [.gitignore](../../.gitignore) | 33 | 0 | v0 runtime files |
| [.gitlab-ci.yml](../../.gitlab-ci.yml) | 25 | 0 |  |
| [.npmrc](../../.npmrc) | 1 | 0 |  |
| [.sonarcloud.properties](../../.sonarcloud.properties) | 15 | 0 | SonarCloud Automatic Analysis configuration. |
| [CLAUDE.md](../../CLAUDE.md) | 290 | 0 | CLAUDE.md |
| [components.json](../../components.json) | 21 | 0 |  |
| [docker-compose.yml](../../docker-compose.yml) | 223 | 0 |  |
| [Dockerfile](../../Dockerfile) | 76 | 0 | syntax=docker/dockerfile:1 ── Universal Magazine — production Docker image ───────────────────── Multi-stage build: install deps -> build (Next.js standalone output) -> minimal runtime image. |
| [docs/api-v1.md](../../docs/api-v1.md) | 257 | 0 | Store REST API v1 — документація для Android-додатка |
| [audits/2026-11-11-powerfox-technical-audit.md](../../docs/audits/2026-11-11-powerfox-technical-audit.md) | 47 | 0 | Powerfox technical audit — 2026-11-11 Scope and evidence |
| [audits/2026-12-30-project-audit.md](../../docs/audits/2026-12-30-project-audit.md) | 202 | 0 | Аудит проекта, 2026-12-30 |
| [audits/2026-12-31-admin-audit.md](../../docs/audits/2026-12-31-admin-audit.md) | 118 | 0 | Проверка всей админки по карте и коду — 31.12.2026 |
| [audits/2026-12-31-full-audit.md](../../docs/audits/2026-12-31-full-audit.md) | 643 | 0 | Полный отчёт проверки движка — 31.12.2026 |
| [audits/2026-12-31-map-audit.md](../../docs/audits/2026-12-31-map-audit.md) | 113 | 0 | Проверка по карте 12 ботами — 2026-12-31 |
| [audits/2027-01-01-constructor-check.md](../../docs/audits/2027-01-01-constructor-check.md) | 77 | 0 | Проверка конструктора витрины — 2027-01-01 |
| [audits/2027-01-01-map-study.md](../../docs/audits/2027-01-01-map-study.md) | 37 | 0 | Карта изучена целиком — 2027-01-01 |
| [docs/db-backup.md](../../docs/db-backup.md) | 163 | 0 | Database backups |
| [docs/secret-rotation.md](../../docs/secret-rotation.md) | 74 | 0 | Ротация секретов: BETTER_AUTH_SECRET и APP_ENCRYPTION_KEY Почему два ключа |
| [eslint.config.mjs](../../eslint.config.mjs) | 29 | 0 |  |
| [install.sh](../../install.sh) | 788 | 18 | ───────────────────────────────────────────────────────────────────── Magazine 3.0 — установка готового образа с GHCR в одну команду. |
| [LICENSE](../../LICENSE) | 21 | 0 |  |
| [Makefile](../../Makefile) | 62 | 0 | ───────────────────────────────────────────────────────────────────── Universal Magazine — управление через Docker Использование: make start — запустить магазин (первый раз + последующие) make stop —… |
| [next.config.mjs](../../next.config.mjs) | 91 | 0 | The native part of sharp, which file tracing does not see. |
| [package.json](../../package.json) | 95 | 0 |  |
| [pnpm-lock.yaml](../../pnpm-lock.yaml) | 9286 | 0 |  |
| [pnpm-workspace.yaml](../../pnpm-workspace.yaml) | 26 | 0 |  |
| [postcss.config.mjs](../../postcss.config.mjs) | 11 | 0 | @type {import('postcss-load-config').Config} |
| [README.docker.md](../../README.docker.md) | 265 | 0 | Установка в одну команду (готовый образ из GitHub Container Registry) |
| [README.local.md](../../README.local.md) | 111 | 0 | Universal Magazine — локальный запуск (демо-версия) |
| [README.md](../../README.md) | 383 | 0 | Universal CRM UA — self-hosted CRM і рушій інтернет-магазину для України |
| [scripts/ai-map-find.mjs](../../scripts/ai-map-find.mjs) | 107 | 8 | Lookup over docs/ai-map/ (build it with `pnpm map`). |
| [scripts/ai-map-modules.mjs](../../scripts/ai-map-modules.mjs) | 46 | 1 | Module registry for the AI project map (scripts/ai-map.mjs). |
| [scripts/ai-map.mjs](../../scripts/ai-map.mjs) | 582 | 32 | AI project map: a searchable index of files, functions, tables, routes and how they are connected. |
| [scripts/e2e-bootstrap.mjs](../../scripts/e2e-bootstrap.mjs) | 111 | 3 | Creates a CI/local e2e admin after schema+seed. |
| [scripts/keep-build-files.mjs](../../scripts/keep-build-files.mjs) | 41 | 1 | Keeps the styles and scripts of earlier versions next to the current ones. |
| [scripts/live-engine-check.mjs](../../scripts/live-engine-check.mjs) | 60 | 2 | GitLab live-engine check. Hits the deployed shop and fails the job on regressions. |
| [scripts/seed-demo-content.mjs](../../scripts/seed-demo-content.mjs) | 391 | 6 | Fills the store with realistic demo content: articles, reviews, Q&A, |
| [scripts/seed-galleries.mjs](../../scripts/seed-galleries.mjs) | 65 | 2 | Fills products.images with multi-photo galleries so the lightbox/zoom can be |
| [scripts/setup.sh](../../scripts/setup.sh) | 160 | 4 | ───────────────────────────────────────────────────────────────────── Universal Magazine — one-command local setup. |
| [scripts/vps-install.sh](../../scripts/vps-install.sh) | 326 | 4 | ───────────────────────────────────────────────────────────────────── Universal Magazine — production install on a clean Ubuntu/Debian VPS. |
| [server.js](../../server.js) | 62 | 0 | Файл запуска для хостингов с Phusion Passenger (и любых хостингов, |
| [sonar-project.properties](../../sonar-project.properties) | 12 | 0 |  |
| [start.sh](../../start.sh) | 424 | 14 | ───────────────────────────────────────────────────────────────────── Universal Magazine 3.0 — запуск в одну команду через Docker Использование: chmod +x start.sh ./start.sh ENABLE_FTP=1 ./start.sh —… |
| [tsconfig.json](../../tsconfig.json) | 45 | 0 |  |
| [vercel.json](../../vercel.json) | 59 | 0 |  |

## shared

**Общие утилиты.** Мелкие помощники без привязки к домену.

- Пишет: product_characteristics
- Зависит от: i18n, db
- Используется в: content, customers, promotions, auth, cart, catalog, payments, storefront, orders, notifications, i18n, system, analytics, chat, delivery, cron, setup, db, design, reviews, security, media, prom, rozetka, settings, admin, feeds, staff-bot, ui

| Файл | Строк | Функций | Описание |
|---|--:|--:|---|
| [lib/action-failure.ts](../../lib/action-failure.ts) | 13 | 1 | Why a call of a server function failed, as far as the browser can tell. |
| [lib/admin-toast.ts](../../lib/admin-toast.ts) | 27 | 2 |  |
| [api/helpers.ts](../../lib/api/helpers.ts) | 190 | 15 |  |
| [api/last-page.ts](../../lib/api/last-page.ts) | 22 | 1 |  |
| [api/localized.ts](../../lib/api/localized.ts) | 8 | 1 |  |
| [api/shop-redirect.ts](../../lib/api/shop-redirect.ts) | 12 | 2 | Sends the browser to a page of the shop. |
| [lib/browser-storage.ts](../../lib/browser-storage.ts) | 21 | 2 | localStorage that never throws. |
| [lib/build-file-path.ts](../../lib/build-file-path.ts) | 5 | 1 | Address of a build file as Next spells it: `app/(shop)/product/%5Bslug%5D/page-1.js`. |
| [cache/single-flight.ts](../../lib/cache/single-flight.ts) | 18 | 1 | Single-flight: coalesce concurrent identical async recomputations. |
| [lib/copy-text.ts](../../lib/copy-text.ts) | 19 | 1 | Puts text on the clipboard, throws when the browser refuses. |
| [lib/deleted-files.ts](../../lib/deleted-files.ts) | 14 | 2 | Files of `public/` deleted while the server runs. |
| [hooks/use-admin-transition.ts](../../lib/hooks/use-admin-transition.ts) | 36 | 1 |  |
| [hooks/use-client-only.ts](../../lib/hooks/use-client-only.ts) | 33 | 3 |  |
| [hooks/use-hide-on-scroll.ts](../../lib/hooks/use-hide-on-scroll.ts) | 49 | 1 |  |
| [lib/html-entities.ts](../../lib/html-entities.ts) | 26 | 2 | Decode the HTML entities that show up in Prom.ua titles / product names (`&#x27;`, `&#39;`, `&amp;`, …) without pulling in a full entity library. |
| [lib/import-characteristics.ts](../../lib/import-characteristics.ts) | 19 | 1 |  |
| [lib/import-loop.ts](../../lib/import-loop.ts) | 31 | 2 |  |
| [lib/keep-alive.ts](../../lib/keep-alive.ts) | 16 | 1 |  |
| [lib/pem.ts](../../lib/pem.ts) | 13 | 1 | Rebuilds the line breaks of a PEM key. |
| [lib/secure-cookies.ts](../../lib/secure-cookies.ts) | 7 | 1 | Whether cookies may carry "secure". |
| [lib/stale-version.ts](../../lib/stale-version.ts) | 34 | 4 | A page of the previous version is open: getting a current copy of it. |
| [lib/text.ts](../../lib/text.ts) | 114 | 11 | Linear string helpers — no backtracking regex (Sonar S8786). |
| [lib/tracking-codes.ts](../../lib/tracking-codes.ts) | 5 | 1 | What the owner pastes for Search Console: the code itself or the whole meta tag. |
| [lib/utils.ts](../../lib/utils.ts) | 6 | 1 |  |
| [lib/uuid.ts](../../lib/uuid.ts) | 12 | 1 | A random UUID v4 in the browser. |
