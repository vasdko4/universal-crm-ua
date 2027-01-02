# База данных

<!-- Сгенерировано: pnpm map. Не править руками. -->

Источник: `db/schema.sql` и затем `db/migrate.sql` (установщик применяет оба). 69 таблиц. Полные списки читающих и пишущих функций: `database.json`.

Внешние ключи есть только у части таблиц. Остальные связи логические: их поддерживает код приложения, а не PostgreSQL. Знак «?» — колонка допускает NULL, «ᵐ» — колонка добавлена только в `migrate.sql`.

## Схема связей

Сплошная линия — внешний ключ, пунктир — логическая связь.

```mermaid
flowchart LR
  account["account"] -.->|userId| user["user"]
  admin_logs["admin_logs"] -.->|user_id| user["user"]
  analytics_events["analytics_events"] -.->|product_id| products["products"]
  analytics_events["analytics_events"] -.->|order_id| orders["orders"]
  articles["articles"] -.->|category_id| article_categories["article_categories"]
  categories["categories"] -.->|parent_id| categories["categories"]
  chat_messages["chat_messages"] -->|thread_id| chat_threads["chat_threads"]
  chat_operators["chat_operators"] -->|user_id| user["user"]
  chat_telegram_messages["chat_telegram_messages"] -->|thread_id| chat_threads["chat_threads"]
  customer_contacts["customer_contacts"] -.->|customer_id| customers["customers"]
  fiscal_refunds["fiscal_refunds"] -->|order_id| orders["orders"]
  marketplace_categories["marketplace_categories"] -.->|parent_id| marketplace_categories["marketplace_categories"]
  notification_outbox["notification_outbox"] -.->|order_id| orders["orders"]
  order_history["order_history"] -.->|order_id| orders["orders"]
  order_items["order_items"] -.->|order_id| orders["orders"]
  order_items["order_items"] -.->|product_id| products["products"]
  order_items["order_items"] -.->|variant_id| product_variants["product_variants"]
  orders["orders"] -.->|customer_id| customers["customers"]
  orders["orders"] -.->|user_id| user["user"]
  orders["orders"] -.->|auto_discount_id| promotions["promotions"]
  payment_events["payment_events"] -.->|payment_id| payments["payments"]
  payments["payments"] -.->|order_reference| orders["orders"]
  product_category["product_category"] -.->|product_id| products["products"]
  product_category["product_category"] -.->|category_id| categories["categories"]
  product_characteristics["product_characteristics"] -.->|product_id| products["products"]
  product_group_items["product_group_items"] -.->|product_id| products["products"]
  product_group_items["product_group_items"] -.->|group_id| product_groups["product_groups"]
  product_images["product_images"] -.->|product_id| products["products"]
  product_questions["product_questions"] -.->|product_id| products["products"]
  product_reviews["product_reviews"] -.->|product_id| products["products"]
  product_variants["product_variants"] -->|product_id| products["products"]
  products["products"] -.->|site_group_id| site_groups["site_groups"]
  products["products"] -.->|marketplace_category_id| marketplace_categories["marketplace_categories"]
  promotion_reservations["promotion_reservations"] -->|promotion_id| promotions["promotions"]
  promotion_reservations["promotion_reservations"] -->|order_id| orders["orders"]
  promotion_usages["promotion_usages"] -.->|promotion_id| promotions["promotions"]
  promotion_usages["promotion_usages"] -.->|order_reference| orders["orders"]
  session["session"] -.->|userId| user["user"]
  stock_alerts["stock_alerts"] -->|product_id| products["products"]
  stock_alerts["stock_alerts"] -.->|variant_id| product_variants["product_variants"]
  stock_movements["stock_movements"] -.->|product_id| products["products"]
  stock_movements["stock_movements"] -.->|variant_id| product_variants["product_variants"]
  stock_movements["stock_movements"] -.->|order_id| orders["orders"]
  ttn_attempts["ttn_attempts"] -.->|order_id| orders["orders"]
  user_addresses["user_addresses"] -->|user_id| user["user"]
  user_favorites["user_favorites"] -->|user_id| user["user"]
  user_favorites["user_favorites"] -->|product_id| products["products"]
  wheel_spins["wheel_spins"] -.->|promotion_id| promotions["promotions"]
```

| Таблица | Drizzle | Колонок | Читают | Пишут |
|---|---|--:|--:|--:|
| [abandoned_carts](#abandoned_carts) | abandonedCarts | 13 | 4 | 7 |
| [account](#account) | — (сырой SQL) | 13 | 7 | 3 |
| [admin_logs](#admin_logs) | adminLogs | 10 | 2 | 3 |
| [analytics_events](#analytics_events) | analyticsEvents | 14 | 14 | 5 |
| [article_categories](#article_categories) | articleCategories | 6 | 8 | 1 |
| [articles](#articles) | articles | 21 | 10 | 8 |
| [categories](#categories) | categories | 13 | 22 | 8 |
| [chat_messages](#chat_messages) | — (сырой SQL) | 7 | 4 | 2 |
| [chat_operators](#chat_operators) | — (сырой SQL) | 12 | 8 | 12 |
| [chat_telegram_messages](#chat_telegram_messages) | — (сырой SQL) | 3 | 1 | 2 |
| [chat_threads](#chat_threads) | — (сырой SQL) | 11 | 6 | 7 |
| [cron_jobs](#cron_jobs) | — (сырой SQL) | 6 | 5 | 4 |
| [customer_contacts](#customer_contacts) | customerContacts | 6 | 1 | 2 |
| [customers](#customers) | customers | 14 | 6 | 8 |
| [delivery_methods](#delivery_methods) | deliveryMethods | 9 | 12 | 5 |
| [design_clicks](#design_clicks) | designClicks | 4 | 1 | 1 |
| [design_fonts](#design_fonts) | designFonts | 6 | 3 | 2 |
| [design_plans](#design_plans) | designPlans | 7 | 5 | 2 |
| [design_templates](#design_templates) | designTemplates | 5 | 3 | 2 |
| [design_versions](#design_versions) | designVersions | 5 | 7 | 4 |
| [discount_wheel](#discount_wheel) | discountWheel | 12 | 2 | 1 |
| [discounts](#discounts) | — (сырой SQL) | 10 | 0 | 0 |
| [error_logs](#error_logs) | — (сырой SQL) | 9 | 5 | 3 |
| [festive_settings](#festive_settings) | festiveSettings | 3 | 2 | 1 |
| [fiscal_refunds](#fiscal_refunds) | — (сырой SQL) | 10 | 4 | 4 |
| [geo_cache](#geo_cache) | geoCache | 5 | 1 | 3 |
| [import_tasks](#import_tasks) | importTasks | 15 | 9 | 6 |
| [ip_ban_settings](#ip_ban_settings) | ipBanSettings | 7 | 1 | 1 |
| [ip_bans](#ip_bans) | ipBans | 8 | 4 | 3 |
| [locale_by_ip](#locale_by_ip) | localeByIp | 3 | 1 | 1 |
| [mail_optouts](#mail_optouts) | mailOptouts | 2 | 2 | 1 |
| [marketplace_categories](#marketplace_categories) | marketplaceCategories | 7 | 1 | 0 |
| [media_library](#media_library) | mediaLibrary | 5 | 2 | 4 |
| [modal_ads](#modal_ads) | modalAds | 23 | 2 | 6 |
| [notification_outbox](#notification_outbox) | — (сырой SQL) | 10 | 3 | 5 |
| [order_history](#order_history) | orderHistory | 6 | 3 | 16 |
| [order_items](#order_items) | orderItems | 14 | 26 | 6 |
| [orders](#orders) | orders | 49 | 72 | 25 |
| [pages](#pages) | pages | 20 | 11 | 4 |
| [payment_events](#payment_events) | paymentEvents | 8 | 1 | 2 |
| [payment_gateways](#payment_gateways) | paymentGateways | 9 | 12 | 2 |
| [payment_methods](#payment_methods) | paymentMethods | 8 | 8 | 1 |
| [payments](#payments) | payments | 19 | 19 | 10 |
| [product_category](#product_category) | productCategory | 4 | 13 | 9 |
| [product_characteristics](#product_characteristics) | productCharacteristics | 7 | 13 | 6 |
| [product_group_items](#product_group_items) | productGroupItems | 5 | 7 | 3 |
| [product_groups](#product_groups) | productGroups | 10 | 6 | 4 |
| [product_images](#product_images) | — (сырой SQL) | 6 | 0 | 0 |
| [product_questions](#product_questions) | productQuestions | 10 | 6 | 5 |
| [product_reviews](#product_reviews) | productReviews | 16 | 11 | 8 |
| [product_variants](#product_variants) | productVariants | 11 | 26 | 8 |
| [products](#products) | products | 50 | 89 | 33 |
| [promotion_reservations](#promotion_reservations) | promotionReservations | 9 | 4 | 4 |
| [promotion_usages](#promotion_usages) | promotionUsages | 6 | 2 | 2 |
| [promotions](#promotions) | promotions | 21 | 16 | 10 |
| [rate_limits](#rate_limits) | — (сырой SQL) | 3 | 2 | 3 |
| [roles](#roles) | roles | 8 | 6 | 2 |
| [schema_migrations](#schema_migrations) | schemaMigrations | 3 | 2 | 2 |
| [session](#session) | — (сырой SQL) | 8 | 0 | 5 |
| [site_groups](#site_groups) | siteGroups | 8 | 1 | 0 |
| [stock_alerts](#stock_alerts) | stockAlerts | 7 | 2 | 3 |
| [stock_movements](#stock_movements) | stockMovements | 10 | 3 | 2 |
| [store_settings](#store_settings) | storeSettings | 30 | 10 | 8 |
| [ttn_attempts](#ttn_attempts) | — (сырой SQL) | 7 | 1 | 1 |
| [user](#user) | — (сырой SQL) | 16 | 31 | 19 |
| [user_addresses](#user_addresses) | userAddresses | 15 | 3 | 4 |
| [user_favorites](#user_favorites) | userFavorites | 4 | 1 | 4 |
| [verification](#verification) | — (сырой SQL) | 6 | 1 | 7 |
| [wheel_spins](#wheel_spins) | wheelSpins | 7 | 4 | 1 |

### abandoned_carts

[db/schema.sql:895](../../db/schema.sql#L895)

- Колонки: `id` serial, `token` varchar(64), `customer_name` varchar(255)?, `customer_phone` varchar(50)?, `customer_email` varchar(255)?, `items` jsonb, `items_total` numeric(12,2), `items_count` integer, `status` varchar(20), `reminded_at` timestamptz?, `recovered_order_number` varchar(100)?, `created_at` timestamptz?, `updated_at` timestamptz?
- Индексы: `token (inline)` UNIQUE (token); `abandoned_carts_status_idx` (status, updated_at DESC)
- Пишут: `app/actions/abandoned-carts.ts#saveAbandonedCart`, `app/actions/abandoned-carts.ts#sendCartReminder`, `app/actions/abandoned-carts.ts#dismissAbandonedCarts`, `lib/orders/left-cart.ts#closeLeftCart`, `lib/orders/left-cart.ts#reopenCartOfUnpaidOrder`, `lib/reminders/carts.ts#remindCarts`, `scripts/seed-demo-content.mjs#main`
- Читают: `app/actions/abandoned-carts.ts#getAbandonedCarts`, `app/actions/abandoned-carts.ts#sendCartReminder`, `app/actions/analytics.ts#getAbandonedCartStats`, `lib/reminders/carts.ts#remindCarts`

### account

[db/schema.sql:6](../../db/schema.sql#L6)

- Колонки: `id` text, `accountId` text, `providerId` text, `userId` text, `accessToken` text?, `refreshToken` text?, `idToken` text?, `accessTokenExpiresAt` timestamptz?, `refreshTokenExpiresAt` timestamptz?, `scope` text?, `password` text?, `createdAt` timestamptz, `updatedAt` timestamptz
- Логические связи: userId → user.id
- Пишут: `app/actions/shop-auth.ts#confirmPasswordChange`, `app/actions/users.ts#deleteUser`, `scripts/e2e-bootstrap.mjs#main`
- Читают: `app/(shop)/account/(protected)/profile/page.tsx#AccountProfilePage`, `app/actions/shop-auth.ts#isGoogleLinked`, `app/actions/shop-auth.ts#requestEmailChange`, `app/actions/shop-auth.ts#hasCredentialPassword`, `components/shop/auth/email-verify-banner.tsx#EmailVerifyBanner`, `lib/auth.ts#buildAuth`, `scripts/e2e-bootstrap.mjs#main`

### admin_logs

[db/schema.sql:523](../../db/schema.sql#L523)

- Колонки: `id` serial, `user_id` text?, `user_name` varchar(255)?, `user_email` varchar(255)?, `action` varchar(30), `entity` varchar(50), `entity_id` varchar(100)?, `details` text?, `ip` varchar(100)?, `created_at` timestamptz?
- Логические связи: user_id → user.id
- Индексы: `admin_logs_created_at_idx` (created_at DESC); `admin_logs_entity_idx` (entity)
- Пишут: `app/actions/admin-logs.ts#clearAdminLogs`, `lib/audit-log.ts#writeAuditLog`, `lib/auth.ts#buildAuth`
- Читают: `app/actions/admin-logs.ts#getAdminLogs`, `lib/security/login-guard.ts#usedNetworks`

### analytics_events

[db/schema.sql:24](../../db/schema.sql#L24)

- Колонки: `id` serial, `type` varchar(30), `path` varchar(500)?, `product_id` integer?, `order_id` integer?, `amount` numeric(12,2)?, `session_id` varchar(80)?, `referrer` varchar(300)?, `created_at` timestamptz?, `user_agent` text?, `is_bot` boolean, `country` varchar(2)?, `region` varchar(120)?, `city` varchar(120)?
- Логические связи: product_id → products.id, order_id → orders.id
- Индексы: `idx_analytics_events_created_at` (created_at); `idx_analytics_events_type_created` (type, created_at); `idx_ae_product_type_created` (product_id, type, created_at); `idx_ae_type_created` (type, created_at); `idx_analytics_events_is_bot` (is_bot); `idx_analytics_events_country` (country); `idx_analytics_events_region` (region)
- Пишут: `app/actions/analytics.ts#trackEvent`, `app/actions/analytics.ts#resetAnalyticsTraffic`, `app/api/cron/analytics-retention/route.ts#GET`, `lib/shop/order-fulfillment.ts#applyOrderFulfillment`, `scripts/seed-demo-content.mjs#main`
- Читают: `app/actions/analytics.ts#getStatsSummary`, `app/actions/analytics.ts#getTopReferrers`, `app/actions/analytics.ts#getTimeseries`, `app/actions/analytics.ts#getTopPaths`, `app/actions/analytics.ts#getVisitorSplit`, `app/actions/analytics.ts#getTopBots`, `app/actions/analytics.ts#getGeoStats`, `app/actions/analytics.ts#getProductAnalytics` и ещё 6

### article_categories

[db/schema.sql:40](../../db/schema.sql#L40)

- Колонки: `id` serial, `name` varchar(150), `slug` varchar(150), `description` text?, `sort_order` integer, `created_at` timestamptz?
- Индексы: `article_categories_slug_key` UNIQUE (slug)
- Пишут: `scripts/seed-articles.mjs#main`
- Читают: `app/actions/articles.ts#listArticleCategories`, `app/actions/articles.ts#createArticle`, `app/actions/articles.ts#updateArticle`, `lib/shop/articles.ts#getPublishedArticleCategories`, `lib/shop/articles.ts#getPublishedArticles`, `lib/shop/articles.ts#getArticleBySlug`, `lib/shop/articles.ts#getRelatedArticles`, `scripts/seed-demo-content.mjs#main`

### articles

[db/schema.sql:52](../../db/schema.sql#L52)

- Колонки: `id` serial, `title` varchar(255), `title_ru` varchar(255)?, `slug` varchar(255), `category_id` integer?, `excerpt` text?, `excerpt_ru` text?, `content` text?, `content_ru` text?, `cover_image` varchar(500)?, `author` varchar(150)?, `tags` jsonb, `status` varchar(20), `is_featured` boolean, `views_count` integer, `reading_minutes` integer, `meta_title` varchar(255)?, `meta_description` text?, `published_at` timestamptz?, `created_at` timestamptz?, `updated_at` timestamptz?
- Логические связи: category_id → article_categories.id
- Индексы: `articles_slug_key` UNIQUE (slug)
- Пишут: `app/actions/articles.ts#createArticle`, `app/actions/articles.ts#updateArticle`, `app/actions/articles.ts#toggleArticleStatus`, `app/actions/articles.ts#toggleArticleFeatured`, `app/actions/articles.ts#deleteArticle`, `lib/shop/articles.ts#getArticleBySlug`, `scripts/seed-articles.mjs#main`, `scripts/seed-demo-content.mjs#main`
- Читают: `app/actions/articles.ts#getArticles`, `app/actions/articles.ts#getArticleById`, `app/actions/articles.ts#getPublicPublishedArticles`, `app/actions/articles.ts#getPublicPublishedArticleById`, `app/actions/articles.ts#ensureSlug`, `lib/shop/articles.ts#getPublishedArticleCategories`, `lib/shop/articles.ts#getPublishedArticles`, `lib/shop/articles.ts#getArticleBySlug` и ещё 2

### categories

[db/schema.sql:79](../../db/schema.sql#L79)

- Колонки: `id` serial, `name_uk` varchar(255), `name_ru` varchar(255), `slug` varchar(255), `description_uk` text?, `description_ru` text?, `type` varchar(20)?, `parent_id` integer?, `image` varchar(255)?, `is_visible` boolean?, `sort_order` integer?, `created_at` timestamptz?, `updated_at` timestamptz?
- Логические связи: parent_id → categories.id
- Индексы: `idx_categories_parent_id` (parent_id); `idx_categories_slug` UNIQUE (slug)
- Пишут: `app/actions/categories.ts#createCategory`, `app/actions/categories.ts#updateCategory`, `app/actions/categories.ts#deleteCategory`, `app/actions/categories.ts#toggleCategoryVisibility`, `app/actions/demo-catalog.ts#loadDemoCatalog`, `app/actions/prom-import.ts#ensureCategoryLevel`, `app/actions/rozetka-import.ts#ensureCategoryLevel`, `lib/demo-cleanup.ts#deleteDemoRows`
- Читают: `app/actions/analytics.ts#getCategorySales`, `app/actions/categories.ts#getCategories`, `app/actions/categories.ts#assertParentExists`, `app/actions/categories.ts#generateUniqueCategorySlug`, `app/actions/categories.ts#getCategoryAncestorIds`, `app/actions/categories.ts#getCategoryDescendantIds`, `app/actions/categories.ts#updateCategory`, `app/actions/categories.ts#deleteCategory` и ещё 14

### chat_messages

[db/schema.sql:1189](../../db/schema.sql#L1189)

- Колонки: `id` serial, `thread_id` integer, `author` varchar(10), `staff_name` varchar(80)?, `body` text, `telegram_update_id` bigint?, `created_at` timestamptz
- Внешние ключи: thread_id → chat_threads.id (CASCADE)
- Индексы: `telegram_update_id (inline)` UNIQUE (telegram_update_id); `idx_chat_messages_thread` (thread_id, id)
- Пишут: `lib/chat/store.ts#addVisitorMessage`, `lib/chat/store.ts#addStaffMessage`
- Читают: `lib/chat/store.ts#messagesOf`, `lib/chat/store.ts#listThreads`, `lib/chat/store.ts#countUnread`, `lib/chat/store.ts#markStaffRead`

### chat_operators

[db/schema.sql:1201](../../db/schema.sql#L1201)

- Колонки: `id` serial, `name` varchar(80), `link_code` varchar(64)?, `telegram_chat_id` varchar(32)?, `telegram_name` varchar(120)?, `is_active` boolean, `created_at` timestamptz, `user_id` text?, `prefs` jsonb, `pending` jsonb?, `report_on` date?, `link_until` timestamptz?
- Внешние ключи: user_id → user.id (CASCADE)
- Индексы: `link_code (inline)` UNIQUE (link_code); `telegram_chat_id (inline)` UNIQUE (telegram_chat_id); `chat_operators_user_key` UNIQUE (user_id)
- Пишут: `app/actions/chat.ts#addChatOperator`, `app/actions/chat.ts#setChatOperatorActive`, `app/actions/chat.ts#removeChatOperator`, `app/actions/chat.ts#linkMyBot`, `app/actions/chat.ts#unlinkMyBot`, `lib/bot/access.ts#savePrefs`, `lib/bot/notify.ts#sendReports`, `lib/bot/router.ts#askFor`, `lib/bot/router.ts#typed`, `lib/bot/settings.ts#setReport`, `lib/chat/webhook.ts#link`, `lib/chat/webhook.ts#linkGroup`
- Читают: `app/actions/chat.ts#getChatSetup`, `app/actions/chat.ts#addChatOperator`, `app/actions/chat.ts#getMyBot`, `app/actions/chat.ts#isMyLinkUsed`, `lib/bot/access.ts#botUser`, `lib/bot/access.ts#botUsers`, `lib/bot/router.ts#typed`, `lib/chat/webhook.ts#link`

### chat_telegram_messages

[db/schema.sql:1221](../../db/schema.sql#L1221)

- Колонки: `telegram_chat_id` varchar(32), `message_id` bigint, `thread_id` integer
- Внешние ключи: thread_id → chat_threads.id (CASCADE)
- Индексы: `idx_chat_telegram_thread` (thread_id)
- Пишут: `lib/bot/router.ts#remember`, `lib/chat/telegram.ts#toOperators`
- Читают: `lib/bot/router.ts#typed`

### chat_threads

[db/schema.sql:1173](../../db/schema.sql#L1173)

- Колонки: `id` serial, `token_hash` varchar(64), `name` varchar(80)?, `contact` varchar(120)?, `locale` varchar(5), `page` varchar(300)?, `closed_at` timestamptz?, `seen_at` timestamptz, `staff_read_id` integer, `created_at` timestamptz, `updated_at` timestamptz
- Индексы: `token_hash (inline)` UNIQUE (token_hash); `idx_chat_threads_updated` (updated_at DESC)
- Пишут: `app/actions/chat.ts#deleteChat`, `lib/chat/store.ts#createThread`, `lib/chat/store.ts#addVisitorMessage`, `lib/chat/store.ts#addStaffMessage`, `lib/chat/store.ts#markVisitorSeen`, `lib/chat/store.ts#markStaffRead`, `lib/chat/store.ts#closeThread`
- Читают: `lib/bot/router.ts#remember`, `lib/chat/store.ts#findThread`, `lib/chat/store.ts#addStaffMessage`, `lib/chat/store.ts#listThreads`, `lib/chat/store.ts#countUnread`, `lib/chat/store.ts#threadInfo`

### cron_jobs

[db/schema.sql:1007](../../db/schema.sql#L1007)

- Колонки: `id` text, `enabled` boolean, `last_run_at` timestamptz?, `last_status` text?, `last_error` text?, `updated_at` timestamptz
- Пишут: `lib/cron/scheduler.ts#tick`, `lib/cron/store.ts#ensureRows`, `lib/cron/store.ts#setCronJobEnabled`, `lib/cron/store.ts#recordCronRun`
- Читают: `lib/bot/system.ts#state`, `lib/cron/scheduler.ts#tick`, `lib/cron/store.ts#getCronJobStates`, `lib/cron/store.ts#isCronJobEnabled`, `lib/cron/store.ts#cronErrorRecordedSince`

### customer_contacts

[db/schema.sql:97](../../db/schema.sql#L97)

- Колонки: `id` serial, `customer_id` integer, `type` varchar(30), `value` varchar(255), `sort_order` integer?, `created_at` timestamptz?
- Логические связи: customer_id → customers.id
- Пишут: `app/actions/customers.ts#createCustomer`, `app/actions/customers.ts#updateCustomer`
- Читают: `app/actions/customers.ts#getCustomers`

### customers

[db/schema.sql:108](../../db/schema.sql#L108)

- Колонки: `id` serial, `first_name` varchar(150), `last_name` varchar(150)?, `phone` varchar(50), `email` varchar(255)?, `reliability_score` integer, `orders_count` integer, `total_turnover` numeric(12,2), `last_order_date` timestamptz?, `tags` jsonb, `note` text?, `created_at` timestamptz?, `updated_at` timestamptz?, `deleted_at` timestamptz?
- Индексы: `customers_phone_live_unique` UNIQUE (phone) WHERE deleted_at IS NULL
- Пишут: `app/actions/customers.ts#createCustomer`, `app/actions/customers.ts#updateCustomer`, `app/actions/customers.ts#deleteCustomer`, `app/actions/customers.ts#addCustomerTag`, `app/actions/customers.ts#removeCustomerTag`, `lib/customers/link.ts#findOrCreateCustomerByPhone`, `lib/shop/order-fulfillment.ts#applyOrderFulfillment`, `scripts/seed-demo-content.mjs#main`
- Читают: `app/actions/customers.ts#getCustomers`, `app/actions/customers.ts#addCustomerTag`, `app/actions/customers.ts#removeCustomerTag`, `app/actions/orders.ts#createOrder`, `lib/customers/link.ts#findOrCreateCustomerByPhone`, `scripts/seed-demo-content.mjs#main`

### delivery_methods

[db/schema.sql:130](../../db/schema.sql#L130)

- Колонки: `id` serial, `code` varchar(30), `name` varchar(100), `is_active` boolean?, `is_removable` boolean?, `config` jsonb, `sort_order` integer?, `created_at` timestamptz?, `updated_at` timestamptz?
- Индексы: `delivery_methods_code_key` UNIQUE (code)
- Пишут: `app/actions/nova-poshta.ts#loadNovaPoshtaSender`, `app/actions/settings.ts#updateDeliveryMethod`, `app/actions/setup.ts#runSetup`, `app/actions/ttn.ts#persistSenderRefs`, `scripts/encrypt-secrets.mjs#main`
- Читают: `app/actions/courier.ts#checkCourierKey`, `app/actions/nova-poshta.ts#getApiKey`, `app/actions/nova-poshta.ts#loadNovaPoshtaSender`, `app/actions/settings.ts#getDeliveryMethods`, `app/actions/settings.ts#updateDeliveryMethod`, `app/actions/settings.ts#getNovaPoshtaKey`, `app/actions/ttn.ts#npConfig`, `app/admin/page.tsx#DashboardPage` и ещё 4

### design_clicks

[db/schema.sql:637](../../db/schema.sql#L637)

- Колонки: `block_id` varchar(24), `day` date, `views` integer, `clicks` integer
- Пишут: `lib/design/clicks.ts#countBlocks`
- Читают: `lib/design/clicks.ts#readBlockStats`

### design_fonts

[db/schema.sql:627](../../db/schema.sql#L627)

- Колонки: `id` serial, `name` varchar(60), `format` varchar(10), `variable` boolean, `data` text, `created_at` timestamptz
- Пишут: `lib/design/fonts.ts#addFont`, `lib/design/fonts.ts#deleteFont`
- Читают: `lib/design/fonts.ts#listFonts`, `lib/design/fonts.ts#addFont`, `lib/design/fonts.ts#readFontFile`

### design_plans

[db/schema.sql:616](../../db/schema.sql#L616)

- Колонки: `id` serial, `name` varchar(80), `config` jsonb, `starts_on` varchar(10), `ends_on` varchar(10), `author` varchar(120)?, `created_at` timestamptz
- Пишут: `lib/design/plans.ts#addPlan`, `lib/design/plans.ts#deletePlan`
- Читают: `lib/design/plans.ts#readPlanRows`, `lib/design/plans.ts#listPlans`, `lib/design/plans.ts#addPlan`, `lib/design/plans.ts#readPlan`, `lib/design/settle-plans.ts#settlePlans`

### design_templates

[db/schema.sql:607](../../db/schema.sql#L607)

- Колонки: `id` serial, `name` varchar(80), `config` jsonb, `author` varchar(120)?, `updated_at` timestamptz
- Пишут: `lib/design/store.ts#saveOwnTemplate`, `lib/design/store.ts#deleteOwnTemplate`
- Читают: `lib/design/store.ts#listOwnTemplates`, `lib/design/store.ts#saveOwnTemplate`, `lib/design/store.ts#readOwnTemplate`

### design_versions

[db/schema.sql:596](../../db/schema.sql#L596)

- Колонки: `id` serial, `state` varchar(10), `config` jsonb, `author` varchar(120)?, `updated_at` timestamptz
- Индексы: `idx_design_versions_current` UNIQUE (state) WHERE state IN ('draft', 'live')
- Пишут: `lib/design/store.ts#UPSERT`, `lib/design/store.ts#deleteDraft`, `lib/design/store.ts#publishDesign`, `lib/design/store.ts#switchDesign`
- Читают: `lib/design/store.ts#readLiveRow`, `lib/design/store.ts#readDraftDesign`, `lib/design/store.ts#write`, `lib/design/store.ts#publishDesign`, `lib/design/store.ts#listVersions`, `lib/design/store.ts#readVersion`, `lib/design/store.ts#isDesignOff`

### discount_wheel

[db/schema.sql:568](../../db/schema.sql#L568)

- Колонки: `id` integer, `is_active` boolean, `title_uk` varchar(120), `title_ru` varchar(120), `text_uk` varchar(300), `text_ru` varchar(300), `segments` jsonb, `target_pages` jsonb, `auto_open` boolean, `delay_seconds` integer, `repeat_days` integer, `updated_at` timestamptz
- Пишут: `app/actions/wheel.ts#saveWheel`
- Читают: `app/actions/customer-promos.ts#getMyPromocodes`, `app/actions/wheel.ts#readWheel`

### discounts

[db/schema.sql:145](../../db/schema.sql#L145)

- Колонки: `id` serial, `name_uk` varchar(255), `name_ru` varchar(255), `type` varchar(20)?, `value` numeric(10,2), `start_date` timestamptz?, `end_date` timestamptz?, `is_active` boolean?, `created_at` timestamptz?, `updated_at` timestamptz?

### error_logs

[db/schema.sql:1015](../../db/schema.sql#L1015)

- Колонки: `id` serial, `created_at` timestamptz, `tag` text, `message` text, `context` jsonb?, `occurrences` integer, `first_seen` timestamptz, `last_seen` timestamptz, `resolved` boolean
- Индексы: `idx_error_logs_created_at` (created_at DESC); `idx_error_logs_tag` (tag); `idx_error_logs_resolved` (resolved)
- Пишут: `app/actions/error-logs.ts#setErrorLogResolved`, `app/actions/error-logs.ts#clearResolvedErrorLogs`, `lib/server-errors.ts#persistErrorLog`
- Читают: `app/actions/error-logs.ts#getErrorLogs`, `app/actions/error-logs.ts#getErrorLogTags`, `lib/bot/system.ts#state`, `lib/bot/system.ts#errors`, `lib/server-errors.ts#persistErrorLog`

### festive_settings

[db/schema.sql:646](../../db/schema.sql#L646)

- Колонки: `id` varchar(32), `config` jsonb, `updated_at` timestamptz
- Пишут: `app/actions/festive.ts#store`
- Читают: `app/actions/customer-promos.ts#getMyPromocodes`, `app/actions/festive.ts#readFestive`

### fiscal_refunds

[db/schema.sql:1086](../../db/schema.sql#L1086)

- Колонки: `id` serial, `order_id` integer, `receipt_id` varchar(64), `amount` numeric(12,2), `status` varchar(20), `fiscal_code` varchar(64)?, `fiscal_url` varchar(500)?, `attempts` integer, `retry_at` timestamptz?, `created_at` timestamptz
- Внешние ключи: order_id → orders.id (CASCADE)
- Индексы: `receipt_id (inline)` UNIQUE (receipt_id); `fiscal_refunds_order_idx` (order_id); `fiscal_refunds_retry_idx` (retry_at) WHERE retry_at IS NOT NULL
- Пишут: `lib/checkbox-queue.ts#queueRefundReceipts`, `lib/checkbox-queue.ts#runRefundReceipt`, `lib/checkbox-queue.ts#retryDueFiscalReceipts`, `lib/checkbox.ts#fiscalizeRefund`
- Читают: `app/actions/orders.ts#getOrder`, `lib/checkbox-queue.ts#queueRefundReceipts`, `lib/checkbox-queue.ts#retryDueFiscalReceipts`, `lib/checkbox.ts#fiscalizeRefund`

### geo_cache

[db/schema.sql:1000](../../db/schema.sql#L1000)

- Колонки: `ip_hash` varchar(64), `country` varchar(2)?, `region` varchar(120)?, `city` varchar(120)?, `resolved_at` timestamptz
- Пишут: `app/actions/analytics.ts#resetAnalyticsTraffic`, `app/api/cron/analytics-retention/route.ts#GET`, `lib/analytics/visitor.ts#resolveVisitorGeo`
- Читают: `lib/analytics/visitor.ts#resolveVisitorGeo`

### import_tasks

[db/schema.sql:792](../../db/schema.sql#L792)

- Колонки: `id` serial, `file_name` varchar(255), `source_type` varchar(20), `status` varchar(20)?, `total_items` integer?, `processed_items` integer?, `success_items` integer?, `failed_items` integer?, `error_log` text?, `started_at` timestamptz?, `completed_at` timestamptz?, `created_at` timestamptz?, `updated_at` timestamptz?, `source_url` text?, `state` jsonb?
- Пишут: `app/actions/import.ts#deleteImportTask`, `app/actions/import.ts#runImport`, `app/actions/prom-import.ts#startPromImport`, `app/actions/prom-import.ts#runImportBatch`, `app/actions/rozetka-import.ts#startRozetkaImport`, `app/actions/rozetka-import.ts#runImportBatch`
- Читают: `app/actions/import.ts#getImportTasks`, `app/actions/import.ts#deleteImportTask`, `app/actions/import.ts#runImport`, `app/actions/prom-import.ts#continuePromImport`, `app/actions/prom-import.ts#runImportBatch`, `app/actions/prom-import.ts#getUnfinishedPromImports`, `app/actions/rozetka-import.ts#continueRozetkaImport`, `app/actions/rozetka-import.ts#runImportBatch` и ещё 1

### ip_ban_settings

[db/schema.sql:1131](../../db/schema.sql#L1131)

- Колонки: `id` integer, `auto_ban_enabled` boolean, `auto_ban_minutes` integer, `alerts_enabled` boolean, `bot_limit_enabled` boolean, `bot_limit_per_minute` integer, `updated_at` timestamptz
- Пишут: `lib/security/ip-bans.ts#saveIpBanSettings`
- Читают: `lib/security/ip-bans.ts#load`

### ip_bans

[db/schema.sql:1117](../../db/schema.sql#L1117)

- Колонки: `id` serial, `ip` varchar(64), `reason` varchar(200), `source` varchar(16), `banned_until` timestamptz?, `created_at` timestamptz, `created_by` text?, `hits` integer
- Индексы: `ip_bans_ip_key` UNIQUE ("ip")
- Пишут: `lib/security/ip-bans.ts#autoBanIp`, `lib/security/ip-bans.ts#addManualBan`, `lib/security/ip-bans.ts#removeBan`
- Читают: `lib/bot/system.ts#state`, `lib/security/ip-bans.ts#load`, `lib/security/ip-bans.ts#alertOnWave`, `lib/security/ip-bans.ts#listIpBans`

### locale_by_ip

[db/schema.sql:927](../../db/schema.sql#L927)

- Колонки: `ip` varchar(64), `locale` varchar(5), `updated_at` timestamptz
- Пишут: `app/actions/locale.ts#setLocale`
- Читают: `app/actions/locale.ts#getLocaleForCurrentIp`

### mail_optouts

[db/schema.sql:1158](../../db/schema.sql#L1158)

- Колонки: `email` varchar(255), `created_at` timestamptz
- Пишут: `lib/reminders/optout.ts#optOut`
- Читают: `lib/reminders/carts.ts#remindCarts`, `lib/reminders/reviews.ts#requestReviews`

### marketplace_categories

[db/schema.sql:160](../../db/schema.sql#L160)

- Колонки: `id` serial, `name_uk` varchar(255), `name_ru` varchar(255), `parent_id` integer?, `is_active` boolean?, `created_at` timestamptz?, `updated_at` timestamptz?
- Логические связи: parent_id → marketplace_categories.id
- Читают: `app/actions/groups.ts#getMarketplaceCategories`

### media_library

[db/schema.sql:1044](../../db/schema.sql#L1044)

- Колонки: `id` serial, `url` varchar(500), `alt_uk` varchar(500), `alt_ru` varchar(500), `created_at` timestamptz?
- Индексы: `url (inline)` UNIQUE (url)
- Пишут: `app/actions/media.ts#updateMediaAlt`, `app/actions/media.ts#deleteMedia`, `lib/media.ts#registerMedia`, `lib/media.ts#backfillMedia`
- Читают: `app/actions/media.ts#deleteMedia`, `lib/media.ts#listMedia`

### modal_ads

[db/schema.sql:540](../../db/schema.sql#L540)

- Колонки: `id` serial, `name` varchar(255), `title` varchar(255), `body` text?, `image_url` varchar(500)?, `button_text` varchar(120)?, `button_url` varchar(500)?, `button_color` varchar(20), `target_pages` jsonb, `trigger_type` varchar(20), `trigger_value` integer, `frequency` varchar(20), `frequency_days` integer, `size` varchar(20), `theme` varchar(20), `starts_at` timestamptz, `ends_at` timestamptz?, `is_active` boolean, `views_count` integer, `clicks_count` integer, `closes_count` integer, `created_at` timestamptz?, `updated_at` timestamptz?
- Пишут: `app/actions/modal-ads.ts#createModalAd`, `app/actions/modal-ads.ts#updateModalAd`, `app/actions/modal-ads.ts#toggleModalAdActive`, `app/actions/modal-ads.ts#deleteModalAd`, `app/actions/modal-ads.ts#resetModalAdStats`, `app/actions/modal-ads.ts#trackModalAdEvent`
- Читают: `app/actions/modal-ads.ts#getModalAds`, `app/actions/modal-ads.ts#getActiveModalAds`

### notification_outbox

[db/schema.sql:985](../../db/schema.sql#L985)

- Колонки: `id` SERIAL, `kind` TEXT, `channel` TEXT, `order_id` INTEGER, `status` TEXT, `attempts` INTEGER, `next_attempt_at` TIMESTAMPTZ, `last_error` TEXT?, `created_at` TIMESTAMPTZ, `updated_at` TIMESTAMPTZ
- Логические связи: order_id → orders.id
- Индексы: `notification_outbox_due_idx` (status, next_attempt_at); `notification_outbox_pending_unique_idx` UNIQUE (kind, channel, order_id) WHERE status = 'pending'
- Пишут: `app/api/cron/analytics-retention/route.ts#GET`, `lib/delivery/sync-tracking.ts#syncNovaPoshtaTracking`, `lib/notifications.ts#enqueueNotification`, `lib/notifications.ts#reapStaleOutboxClaims`, `lib/notifications.ts#processNotificationOutbox`
- Читают: `lib/bot/system.ts#state`, `lib/notifications.ts#reapStaleOutboxClaims`, `lib/notifications.ts#processNotificationOutbox`

### order_history

[db/schema.sql:172](../../db/schema.sql#L172)

- Колонки: `id` serial, `order_id` integer, `type` varchar(30), `message` text, `actor` varchar(150)?, `created_at` timestamptz?
- Логические связи: order_id → orders.id
- Индексы: `idx_order_history_order_id` (order_id)
- Пишут: `app/actions/orders.ts#addHistory`, `app/actions/orders.ts#createOrder`, `app/actions/payments.ts#completeRefundOrderSideEffects`, `app/actions/shop.ts#createStorefrontOrder`, `app/actions/shop.ts#createOneClickOrder`, `app/api/orders/[id]/message/route.ts#POST`, `lib/checkbox.ts#receiptNote`, `lib/delivery/sync-tracking.ts#syncNovaPoshtaTracking`, `lib/payments/expire-pending.ts#expirePendingPayments`, `lib/payments/settle.ts#settlePayment`, `lib/payments/settle.ts#flagPaidAfterCancel`, `lib/shop/order-fulfillment.ts#noteShortage` и ещё 4
- Читают: `app/actions/orders.ts#getOrder`, `lib/delivery/sync-tracking.ts#syncNovaPoshtaTracking`, `lib/payments/settle.ts#flagPaidAfterCancel`

### order_items

[db/schema.sql:183](../../db/schema.sql#L183)

- Колонки: `id` serial, `order_id` integer, `product_id` integer?, `variant_id` integer?, `variant_label` varchar(255)?, `name` varchar(255), `sku` varchar(100)?, `image` varchar(500)?, `price` numeric(12,2), `quantity` integer, `total` numeric(12,2), `cost_price` numeric(12,2)?, `preorder_days` integer?, `created_at` timestamptz?
- Логические связи: order_id → orders.id, product_id → products.id, variant_id → product_variants.id
- Индексы: `idx_order_items_order_id` (order_id); `idx_order_items_product` (product_id)
- Пишут: `app/actions/orders.ts#createOrder`, `app/actions/shop.ts#createStorefrontOrder`, `app/actions/shop.ts#createOneClickOrder`, `lib/demo-cleanup.ts#deleteDemoRows`, `lib/shop/preorder-lines.ts#markPreorderLines`, `scripts/seed-demo-content.mjs#main`
- Читают: `app/actions/analytics.ts#getBestsellers`, `app/actions/analytics.ts#getStatsSummary`, `app/actions/analytics.ts#getRevenueTimeseries`, `app/actions/analytics.ts#getTopProductsPeriod`, `app/actions/analytics.ts#getCategorySales`, `app/actions/analytics.ts#getProductAnalytics`, `app/actions/orders.ts#getOrder`, `app/actions/shop.ts#getOrderByNumber` и ещё 18

### orders

[db/schema.sql:203](../../db/schema.sql#L203)

- Колонки: `id` serial, `order_number` varchar(30), `status` varchar(20), `customer_id` integer?, `customer_name` varchar(255)?, `customer_phone` varchar(50)?, `customer_email` varchar(255)?, `delivery_method` varchar(40)?, `delivery_city` varchar(255)?, `delivery_city_ref` varchar(64)?, `delivery_branch` varchar(255)?, `delivery_warehouse_ref` varchar(64)?, `delivery_address` text?, `tracking_number` varchar(100)?, `delivery_status` varchar(100)?, `payment_method` varchar(40)?, `payment_status` varchar(20), `items_total` numeric(12,2), `delivery_cost` numeric(12,2), `delivery_free` boolean, `discount_total` numeric(12,2), `total` numeric(12,2), `items_count` integer, `currency` varchar(10), `tags` jsonb, `note` text?, `created_by` text?, `created_at` timestamptz?, `updated_at` timestamptz?, `user_id` text?, `promo_code` varchar(80)?, `auto_discount_id` integer?, `auto_discount_amount` numeric(12,2)?, `stock_restored` boolean, `utm_source` varchar(150)?, `utm_medium` varchar(150)?, `utm_campaign` varchar(150)?, `utm_term` varchar(150)?, `utm_content` varchar(150)?, `idempotency_key` varchar(64)?, `locale` varchar(5)?, `guest_access_token_hash` varchar(64)?, `fiscal_receipt_id` varchar(64)?, `fiscal_status` varchar(20)?, `fiscal_code` varchar(64)?, `fiscal_url` varchar(500)?, `fiscal_attempts` integer, `fiscal_retry_at` timestamptz?, `review_request_at` timestamptz?
- Логические связи: customer_id → customers.id, user_id → user.id, auto_discount_id → promotions.id
- Индексы: `orders_order_number_key` UNIQUE (order_number); `idx_orders_created` (created_at); `idx_orders_status` (status); `idx_orders_payment_status` (payment_status); `idx_orders_user_id` (user_id); `idx_orders_customer_id` (customer_id); `idx_orders_idempotency_key` UNIQUE (idempotency_key) WHERE idempotency_key IS NOT NULL; `idx_orders_tracking_number` UNIQUE (tracking_number)
- Пишут: `app/actions/orders.ts#createOrder`, `app/actions/orders.ts#updateOrderStatus`, `app/actions/orders.ts#updateOrderPayment`, `app/actions/orders.ts#updateOrderDelivery`, `app/actions/orders.ts#updateOrderNote`, `app/actions/payments.ts#completeRefundOrderSideEffects`, `app/actions/shop.ts#cancelUnpaidCheckout`, `app/actions/shop.ts#issueGuestAccessToken`, `app/actions/shop.ts#createStorefrontOrder`, `app/actions/shop.ts#createOneClickOrder`, `app/actions/ttn.ts#createTtnForOrder`, `lib/checkbox-queue.ts#runFiscalReceipt` и ещё 13
- Читают: `app/actions/admin-search.ts#adminSearch`, `app/actions/admin-search.ts#activeOrdersState`, `app/actions/analytics.ts#getBestsellers`, `app/actions/analytics.ts#getStatsSummary`, `app/actions/analytics.ts#getTimeseries`, `app/actions/analytics.ts#getRevenueTimeseries`, `app/actions/analytics.ts#getOrderStatusBreakdown`, `app/actions/analytics.ts#getDeliveryBreakdown` и ещё 64

### pages

[db/schema.sql:264](../../db/schema.sql#L264)

- Колонки: `id` serial, `title` varchar(255), `title_ru` varchar(255)?, `slug` varchar(255), `content` text?, `content_ru` text?, `excerpt` text?, `excerpt_ru` text?, `cover_image` varchar(500)?, `template` varchar(30), `status` varchar(20), `show_in_menu` boolean, `menu_title` varchar(150)?, `sort_order` integer, `meta_title` varchar(255)?, `meta_description` text?, `published_at` timestamptz?, `created_at` timestamptz?, `updated_at` timestamptz?, `show_in_footer` boolean
- Индексы: `pages_slug_key` UNIQUE (slug)
- Пишут: `app/actions/pages.ts#createPage`, `app/actions/pages.ts#updatePage`, `app/actions/pages.ts#togglePageStatus`, `app/actions/pages.ts#deletePage`
- Читают: `app/actions/design.ts#getDesignAdmin`, `app/actions/pages.ts#getPages`, `app/actions/pages.ts#getPageById`, `app/actions/pages.ts#getPublicPublishedPages`, `app/actions/pages.ts#getPublicPublishedPageById`, `app/actions/pages.ts#ensureSlug`, `lib/shop/pages.ts#getPublishedLegalPages`, `lib/shop/pages.ts#getMenuPages` и ещё 3

### payment_events

[db/schema.sql:289](../../db/schema.sql#L289)

- Колонки: `id` serial, `payment_id` integer, `type` varchar(30), `status` varchar(20)?, `amount` numeric(12,2)?, `message` text?, `payload` jsonb?, `created_at` timestamptz?
- Логические связи: payment_id → payments.id
- Пишут: `app/actions/payments.ts#logEvent`, `lib/payments/settle.ts#settlePayment`
- Читают: `app/actions/payments.ts#getPaymentEvents`

### payment_gateways

[db/schema.sql:302](../../db/schema.sql#L302)

- Колонки: `id` serial, `code` varchar(30), `name` varchar(100), `is_active` boolean?, `is_test_mode` boolean?, `config` jsonb, `sort_order` integer?, `created_at` timestamptz?, `updated_at` timestamptz?
- Индексы: `payment_gateways_code_key` UNIQUE (code)
- Пишут: `app/actions/payments.ts#updateGateway`, `scripts/encrypt-secrets.mjs#main`
- Читают: `app/actions/payments.ts#getGateways`, `app/actions/payments.ts#getGateway`, `app/actions/payments.ts#updateGateway`, `app/actions/settings.ts#getActivePaymentMethodCodes`, `app/actions/shop.ts#pickLiveGateway`, `app/actions/shop.ts#checkOrderPaymentStatus`, `app/api/payments/liqpay/callback/route.ts#POST`, `app/api/payments/monobank/callback/route.ts#POST` и ещё 4

### payment_methods

[db/schema.sql:317](../../db/schema.sql#L317)

- Колонки: `id` serial, `code` varchar(30), `name` varchar(100), `is_active` boolean?, `config` jsonb, `sort_order` integer?, `created_at` timestamptz?, `updated_at` timestamptz?
- Индексы: `payment_methods_code_key` UNIQUE (code)
- Пишут: `app/actions/settings.ts#updatePaymentMethod`
- Читают: `app/(shop)/order/[orderNumber]/page.tsx#OrderConfirmationPage`, `app/actions/settings.ts#getPaymentMethods`, `app/actions/settings.ts#getActivePaymentMethodCodes`, `app/actions/settings.ts#updatePaymentMethod`, `app/actions/shop.ts#buildIdempotentCheckoutResult`, `app/actions/shop.ts#createStorefrontOrder`, `app/admin/page.tsx#DashboardPage`, `lib/shop/queries.ts#getActivePaymentMethods`

### payments

[db/schema.sql:331](../../db/schema.sql#L331)

- Колонки: `id` serial, `gateway_code` varchar(30), `order_reference` varchar(100), `invoice_id` varchar(150)?, `amount` numeric(12,2), `currency` varchar(10), `status` varchar(20), `description` text?, `customer_name` varchar(255)?, `customer_email` varchar(255)?, `customer_phone` varchar(50)?, `payment_url` text?, `refunded_amount` numeric(12,2), `raw_response` jsonb?, `created_at` timestamptz?, `updated_at` timestamptz?, `receipt_url` text?, `pending_refund_amount` numeric(12, 2), `pending_refund_at` timestamp?
- Логические связи: order_reference → orders.order_number
- Индексы: `payments_order_reference_key` UNIQUE (order_reference); `idx_payments_invoice_id` (invoice_id)
- Пишут: `app/actions/orders.ts#updateOrderPayment`, `app/actions/payments.ts#createPayment`, `app/actions/payments.ts#finalizeRefundReserve`, `app/actions/payments.ts#clearRefundReserve`, `app/actions/payments.ts#runRefund`, `app/actions/shop.ts#createStorefrontOrder`, `lib/payments/expire-pending.ts#expirePendingPayments`, `lib/payments/expire-pending.ts#postpone`, `lib/payments/settle.ts#settlePayment`, `lib/payments/settle.ts#recordGatewayRefund`
- Читают: `app/actions/orders.ts#refundOrder`, `app/actions/orders.ts#updateOrderPayment`, `app/actions/payments.ts#getPayments`, `app/actions/payments.ts#refreshPaymentStatus`, `app/actions/payments.ts#resolvePendingRefund`, `app/actions/payments.ts#runRefund`, `app/actions/payments.ts#markPaymentPaid`, `app/actions/shop.ts#waitForInvoicePaymentUrl` и ещё 11

### product_category

[db/schema.sql:353](../../db/schema.sql#L353)

- Колонки: `id` serial, `product_id` integer, `category_id` integer, `created_at` timestamptz?
- Логические связи: product_id → products.id, category_id → categories.id
- Индексы: `product_category_product_id_category_id_key` UNIQUE (product_id, category_id); `idx_product_category_category_id` (category_id)
- Пишут: `app/actions/categories.ts#unlinkFormerParents`, `app/actions/categories.ts#deleteCategory`, `app/actions/demo-catalog.ts#loadDemoCatalog`, `app/actions/products.ts#syncRelations`, `app/actions/products.ts#deleteTrashed`, `app/actions/products.ts#bulkSetProductCategory`, `app/actions/prom-import.ts#runImportBatch`, `app/actions/rozetka-import.ts#runImportBatch`, `scripts/seed-100-products.mjs#main`
- Читают: `app/actions/analytics.ts#getCategorySales`, `app/actions/categories.ts#getCategories`, `app/actions/categories.ts#unlinkFormerParents`, `app/actions/products.ts#getProducts`, `app/actions/products.ts#getProduct`, `app/actions/prom-import.ts#runImportBatch`, `app/actions/rozetka-import.ts#runImportBatch`, `app/api/admin/products/export/route.ts#GET` и ещё 5

### product_characteristics

[db/schema.sql:363](../../db/schema.sql#L363)

- Колонки: `id` serial, `product_id` integer, `name` varchar(255), `value` text, `sort_order` integer?, `created_at` timestamptz?, `updated_at` timestamptz?
- Логические связи: product_id → products.id
- Индексы: `idx_product_characteristics_product_id` (product_id)
- Пишут: `app/actions/products.ts#syncRelations`, `app/actions/products.ts#bulkSetProductCharacteristics`, `app/actions/products.ts#deleteTrashed`, `lib/import-characteristics.ts#replaceCharacteristics`, `lib/prom/sync.ts#applyCharacteristics`, `scripts/seed-100-products.mjs#main`
- Читают: `app/actions/products.ts#getProduct`, `app/actions/products.ts#bulkSetProductCharacteristics`, `app/api/admin/products/export/route.ts#GET`, `lib/prom/sync.ts#runSyncPromProducts`, `lib/shop/queries.ts#legacyProductSearchCondition`, `lib/shop/queries.ts#productSearchCondition`, `lib/shop/queries.ts#characteristicFilterCondition`, `lib/shop/queries.ts#withListingSizes` и ещё 5

### product_group_items

[db/schema.sql:375](../../db/schema.sql#L375)

- Колонки: `id` serial, `product_id` integer, `group_id` integer, `sort_order` integer?, `created_at` timestamptz?
- Логические связи: product_id → products.id, group_id → product_groups.id
- Индексы: `product_group_items_product_id_group_id_key` UNIQUE (product_id, group_id)
- Пишут: `app/actions/groups.ts#deleteGroup`, `app/actions/products.ts#syncRelations`, `app/actions/products.ts#deleteTrashed`
- Читают: `app/actions/groups.ts#getGroups`, `app/actions/products.ts#getProduct`, `app/actions/promotions.ts#loadGroupMemberships`, `lib/shop/queries.ts#getProductPromotionDeadline`, `lib/shop/queries.ts#resolvePromoTargetProductIds`, `lib/shop/queries.ts#attachPromoBadges`, `lib/shop/queries.ts#findDealProduct`

### product_groups

[db/schema.sql:386](../../db/schema.sql#L386)

- Колонки: `id` serial, `name_uk` varchar(255), `name_ru` varchar(255), `slug` varchar(255), `description_uk` text?, `description_ru` text?, `sort_order` integer?, `is_active` boolean?, `created_at` timestamptz?, `updated_at` timestamptz?
- Индексы: `idx_product_groups_slug` UNIQUE (slug)
- Пишут: `app/actions/groups.ts#createGroup`, `app/actions/groups.ts#updateGroup`, `app/actions/groups.ts#deleteGroup`, `app/actions/groups.ts#toggleGroupActive`
- Читают: `app/actions/groups.ts#getGroups`, `app/actions/groups.ts#generateUniqueGroupSlug`, `app/actions/groups.ts#updateGroup`, `app/actions/products.ts#syncRelations`, `app/actions/promotions.ts#validateTargets`, `app/actions/promotions.ts#getTargetOptions`

### product_images

[db/schema.sql:401](../../db/schema.sql#L401)

- Колонки: `id` serial, `product_id` integer, `image_url` varchar(500), `is_primary` boolean?, `sort_order` integer?, `created_at` timestamptz?
- Логические связи: product_id → products.id

### product_questions

[db/schema.sql:412](../../db/schema.sql#L412)

- Колонки: `id` serial, `product_id` integer, `author_name` varchar(150), `author_email` varchar(255)?, `question` text, `answer` text?, `status` varchar(20), `answered_at` timestamptz?, `created_at` timestamptz?, `updated_at` timestamptz?
- Логические связи: product_id → products.id
- Индексы: `idx_product_questions_product_status` (product_id, status); `idx_product_questions_status_created` (status, created_at DESC)
- Пишут: `app/actions/feedback.ts#createQuestion`, `app/actions/feedback.ts#answerQuestion`, `app/actions/feedback.ts#deleteQuestion`, `app/actions/shop.ts#submitQuestion`, `scripts/seed-demo-content.mjs#main`
- Читают: `app/actions/feedback.ts#getQuestions`, `app/actions/feedback.ts#getPublicAnsweredQuestions`, `app/actions/feedback.ts#getQuestionsStats`, `lib/bot/reviews.ts#pendingFeedback`, `lib/bot/reviews.ts#questionScreen`, `lib/shop/queries.ts#getAnsweredQuestions`

### product_reviews

[db/schema.sql:427](../../db/schema.sql#L427)

- Колонки: `id` serial, `product_id` integer, `author_name` varchar(150), `author_email` varchar(255)?, `rating` integer, `title` varchar(255)?, `body` text, `pros` text?, `cons` text?, `status` varchar(20), `is_verified_purchase` boolean, `admin_reply` text?, `helpful_count` integer, `created_at` timestamptz?, `updated_at` timestamptz?, `images` jsonb
- Логические связи: product_id → products.id
- Индексы: `idx_product_reviews_product_status` (product_id, status); `idx_product_reviews_status_created` (status, created_at DESC)
- Пишут: `app/actions/feedback.ts#createReview`, `app/actions/feedback.ts#setReviewStatus`, `app/actions/feedback.ts#replyToReview`, `app/actions/feedback.ts#removeReviewPhoto`, `app/actions/feedback.ts#deleteReview`, `app/actions/shop.ts#submitReview`, `app/api/reviews/[id]/photos/route.ts#POST`, `scripts/seed-demo-content.mjs#main`
- Читают: `app/actions/feedback.ts#getReviews`, `app/actions/feedback.ts#getPublicApprovedReviews`, `app/actions/feedback.ts#getReviewsStats`, `app/actions/orders.ts#getOpsQueue`, `app/api/reviews/[id]/photos/route.ts#POST`, `lib/bot/reviews.ts#pendingFeedback`, `lib/bot/reviews.ts#reviewScreen`, `lib/design/reviews.ts#getBestReviews` и ещё 3

### product_variants

[db/schema.sql:506](../../db/schema.sql#L506)

- Колонки: `id` serial, `product_id` integer, `options` jsonb, `sku` varchar(100)?, `price` numeric(10,2), `old_price` numeric(10,2)?, `quantity` integer, `image` varchar(500)?, `is_in_stock` boolean?, `sort_order` integer?, `created_at` timestamptz?
- Внешние ключи: product_id → products.id (CASCADE)
- Индексы: `product_variants_product_id_idx` (product_id)
- Пишут: `app/actions/products.ts#syncRelations`, `app/actions/products.ts#deleteTrashed`, `app/actions/prom-import.ts#saveVariants`, `app/actions/prom-import.ts#mergeSizeIntoProduct`, `lib/prom/sync.ts#runSyncPromProducts`, `lib/shop/order-fulfillment.ts#bumpProductStock`, `lib/shop/order-fulfillment.ts#applyOrderFulfillment`, `scripts/seed-100-products.mjs#main`
- Читают: `app/actions/admin-search.ts#adminSearch`, `app/actions/cart.ts#getFreshCartLines`, `app/actions/import.ts#updateImportedProduct`, `app/actions/orders.ts#searchProductsForOrder`, `app/actions/orders.ts#createOrder`, `app/actions/products.ts#getProduct`, `app/actions/products.ts#resolveStock`, `app/actions/products.ts#syncRelations` и ещё 18

### products

[db/schema.sql:447](../../db/schema.sql#L447)

- Колонки: `id` serial, `name_uk` varchar(255)?, `name_ru` varchar(255)?, `slug` varchar(255)?, `description_uk` text?, `description_ru` text?, `search_vector` tsvector?, `private_notes` text?, `sales_type` varchar(20)?, `sku` varchar(100)?, `barcode` varchar(100)?, `prom_id` bigint?, `price` numeric(10,2), `price_from` boolean?, `currency` varchar(10)?, `old_price` numeric(10,2)?, `cost_price` numeric(10,2)?, `quantity` integer, `unit` varchar(50)?, `stock_status` varchar(50)?, `site_group_id` integer?, `marketplace_category_id` integer?, `width` numeric(10,2)?, `height` numeric(10,2)?, `length` numeric(10,2)?, `weight` numeric(10,3)?, `image` varchar(500)?, `images` jsonb?, `sizes` jsonb?, `options` jsonb?, `variants_enabled` boolean, `is_visible` boolean?, `is_in_stock` boolean?, `availability_mode` varchar(20), `preorder_days` integer?, `is_popular` boolean?, `sort_order` integer?, `views_count` integer?, `orders_count` integer?, `purchases_boost` integer, `meta_title_uk` varchar(255)?, `meta_title_ru` varchar(255)?, `meta_description_uk` text?, `meta_description_ru` text?, `created_at` timestamptz?, `updated_at` timestamptz?, `deleted_at` timestamptz?, `feed_title_uk` varchar(150)?, `feed_title_ru` varchar(150)?, `low_stock_alert_at` timestamptz?
- Логические связи: site_group_id → site_groups.id, marketplace_category_id → marketplace_categories.id
- Индексы: `idx_products_slug` UNIQUE ("slug"); `idx_products_search_vector` USING GIN ("search_vector"); `idx_products_name_uk_trgm` USING GIN ((coalesce("name_uk", '')) gin_trgm_ops); `idx_products_name_ru_trgm` USING GIN ((coalesce("name_ru", '')) gin_trgm_ops); `idx_products_visible` (is_visible) WHERE deleted_at IS NULL
- Пишут: `app/actions/analytics.ts#toggleProductPopular`, `app/actions/analytics.ts#trackEvent`, `app/actions/analytics.ts#resetAnalyticsTraffic`, `app/actions/demo-catalog.ts#loadDemoCatalog`, `app/actions/import.ts#updateImportedProduct`, `app/actions/import.ts#runImport`, `app/actions/products.ts#createProduct`, `app/actions/products.ts#updateProduct`, `app/actions/products.ts#softDeleteProducts`, `app/actions/products.ts#setProductsVisibility`, `app/actions/products.ts#bulkSetProductCharacteristics`, `app/actions/products.ts#duplicateProduct` и ещё 21
- Читают: `app/actions/admin-search.ts#adminSearch`, `app/actions/analytics.ts#getBestsellers`, `app/actions/analytics.ts#getTopPaths`, `app/actions/analytics.ts#getTopProductsPeriod`, `app/actions/cart.ts#getFreshCartLines`, `app/actions/categories.ts#getCategories`, `app/actions/demo-catalog.ts#loadDemoCatalog`, `app/actions/design.ts#getDesignProducts` и ещё 81

### promotion_reservations

[db/schema.sql:1029](../../db/schema.sql#L1029)

- Колонки: `id` serial, `promotion_id` integer, `order_id` integer?, `order_number` varchar(100), `status` varchar(20), `expires_at` timestamptz, `created_at` timestamptz, `consumed_at` timestamptz?, `released_at` timestamptz?
- Внешние ключи: promotion_id → promotions.id (CASCADE), order_id → orders.id (CASCADE)
- Индексы: `promotion_reservations_active_order_idx` UNIQUE (promotion_id, order_number) WHERE status = 'active'; `promotion_reservations_expires_idx` (expires_at) WHERE status = 'active'
- Пишут: `lib/shop/promo-usage.ts#reapExpiredReservationsTx`, `lib/shop/promo-usage.ts#closeHoldTx`, `lib/shop/promo-usage.ts#reserveLegTx`, `lib/shop/promo-usage.ts#consumePromoReservationsTx`
- Читают: `lib/shop/promo-usage.ts#sweepExpiredReservations`, `lib/shop/promo-usage.ts#reserveLegTx`, `lib/shop/promo-usage.ts#releaseStaleReservationsTx`, `lib/shop/promo-usage.ts#releaseReservationsTx`

### promotion_usages

[db/schema.sql:652](../../db/schema.sql#L652)

- Колонки: `id` serial, `promotion_id` integer, `order_reference` varchar(100)?, `order_amount` numeric(12,2), `discount_amount` numeric(12,2), `created_at` timestamptz?
- Логические связи: promotion_id → promotions.id, order_reference → orders.order_number
- Индексы: `idx_promotion_usages_promotion_id` (promotion_id)
- Пишут: `lib/shop/promo-usage.ts#recordPromoLedgerTx`, `lib/shop/promo-usage.ts#releaseWith`
- Читают: `app/actions/orders.ts#updateOrderStatus`, `app/actions/promotions.ts#deletePromotion`

### promotions

[db/schema.sql:663](../../db/schema.sql#L663)

- Колонки: `id` serial, `type` varchar(20), `name` varchar(255), `discount_type` varchar(20), `discount_value` numeric(12,2), `promo_code` varchar(80)?, `target_type` varchar(20), `target_group_ids` jsonb, `target_product_ids` jsonb, `usage_limit` integer?, `min_order_amount` numeric(12,2)?, `no_stacking` boolean, `exclude_wholesale` boolean, `starts_at` timestamptz, `ends_at` timestamptz?, `is_active` boolean, `used_count` integer, `total_orders_amount` numeric(14,2), `total_discount_amount` numeric(14,2), `created_at` timestamptz?, `updated_at` timestamptz?
- Индексы: `promotions_promo_code_unique` UNIQUE (UPPER(promo_code)) WHERE type = 'promocode' AND promo_code IS NOT NULL AND btrim(promo_code) <> ''
- Пишут: `app/actions/promotions.ts#createPromotion`, `app/actions/promotions.ts#updatePromotion`, `app/actions/promotions.ts#togglePromotionActive`, `app/actions/promotions.ts#deletePromotion`, `lib/shop/promo-usage.ts#claimPromoSlotTx`, `lib/shop/promo-usage.ts#recordPromoLedgerTx`, `lib/shop/promo-usage.ts#reapExpiredReservationsTx`, `lib/shop/promo-usage.ts#freePromoSlotTx`, `lib/shop/promo-usage.ts#releaseWith`, `scripts/seed-demo-content.mjs#main`
- Читают: `app/actions/customer-promos.ts#getMyPromocodes`, `app/actions/groups.ts#deleteGroup`, `app/actions/promotions.ts#assertUniquePromoCode`, `app/actions/promotions.ts#getPromotions`, `app/actions/promotions.ts#getPromotionsCount`, `app/actions/promotions.ts#getPromotionById`, `app/actions/promotions.ts#deletePromotion`, `app/actions/promotions.ts#evaluatePromoCode` и ещё 8

### rate_limits

[db/schema.sql:811](../../db/schema.sql#L811)

- Колонки: `key` varchar(200), `count` integer, `reset_at` timestamptz
- Пишут: `app/api/cron/analytics-retention/route.ts#GET`, `lib/api/rate-limit.ts#postgresLimited`, `lib/security/login-guard.ts#countUp`
- Читают: `lib/delivery/google-keys.ts#googleKeysUsed`, `lib/security/login-guard.ts#isLoginGuarded`

### roles

[db/schema.sql:692](../../db/schema.sql#L692)

- Колонки: `id` serial, `code` varchar(40), `name` varchar(120), `description` text?, `permissions` jsonb, `is_system` boolean, `created_at` timestamptz?, `updated_at` timestamptz?
- Индексы: `roles_code_key` UNIQUE (code)
- Пишут: `app/actions/users.ts#saveRole`, `app/actions/users.ts#deleteRole`
- Читают: `app/actions/users.ts#requireExistingRole`, `app/actions/users.ts#updateUserRole`, `app/actions/users.ts#listRoles`, `app/actions/users.ts#saveRole`, `app/actions/users.ts#deleteRole`, `lib/session.ts#toAdminUser`

### schema_migrations

[db/schema.sql:933](../../db/schema.sql#L933)

- Колонки: `id` integer, `migrate_sql_sha256` varchar(64), `applied_at` timestamptz
- Пишут: `lib/db/migrate-runner.ts#applyMigrations`, `scripts/db-setup.mjs#stampMigrationMarker`
- Читают: `lib/db/migrate-runner.ts#getMigrationStatus`, `lib/shop/db-backup.ts#runDatabaseBackup`

### session

[db/schema.sql:706](../../db/schema.sql#L706)

- Колонки: `id` text, `expiresAt` timestamptz, `token` text, `createdAt` timestamptz, `updatedAt` timestamptz, `ipAddress` text?, `userAgent` text?, `userId` text
- Логические связи: userId → user.id
- Индексы: `session_token_key` UNIQUE (token)
- Пишут: `app/actions/shop-auth.ts#revokeOtherSessions`, `app/actions/users.ts#setUserActive`, `app/actions/users.ts#deleteUser`, `lib/session.ts#validateSessionBinding`, `lib/session.ts#killSession`

### site_groups

[db/schema.sql:720](../../db/schema.sql#L720)

- Колонки: `id` serial, `name_uk` varchar(255), `name_ru` varchar(255), `slug` varchar(255), `is_active` boolean?, `sort_order` integer?, `created_at` timestamptz?, `updated_at` timestamptz?
- Читают: `app/actions/groups.ts#getSiteGroups`

### stock_alerts

[db/schema.sql:1144](../../db/schema.sql#L1144)

- Колонки: `id` serial, `product_id` integer, `variant_id` integer?, `email` varchar(255), `locale` varchar(5), `created_at` timestamptz, `sent_at` timestamptz?
- Внешние ключи: product_id → products.id (CASCADE)
- Логические связи: variant_id → product_variants.id
- Индексы: `stock_alerts_waiting_key` UNIQUE (product_id, COALESCE(variant_id, 0), lower(email)) WHERE sent_at IS NULL; `stock_alerts_email_idx` (lower(email))
- Пишут: `app/actions/reminders.ts#requestStockAlert`, `lib/reminders/optout.ts#optOut`, `lib/reminders/stock-alerts.ts#sendStockAlerts`
- Читают: `app/actions/reminders.ts#requestStockAlert`, `lib/reminders/stock-alerts.ts#sendStockAlerts`

### stock_movements

[db/schema.sql:248](../../db/schema.sql#L248)

- Колонки: `id` serial, `product_id` integer, `variant_id` integer?, `delta` integer, `quantity_after` integer?, `reason` varchar(40), `order_id` integer?, `actor` varchar(255)?, `note` text?, `created_at` timestamptz?
- Логические связи: product_id → products.id, variant_id → product_variants.id, order_id → orders.id
- Индексы: `idx_stock_movements_product` (product_id, created_at DESC); `idx_stock_movements_order` (order_id)
- Пишут: `lib/shop/stock-ledger.ts#recordStockMovement`, `scripts/seed-demo-content.mjs#main`
- Читают: `app/actions/products.ts#getStockMovements`, `lib/shop/order-fulfillment.ts#adjustStockForOrder`, `lib/shop/order-fulfillment.ts#neverFulfilled`

### store_settings

[db/schema.sql:733](../../db/schema.sql#L733)

- Колонки: `id` integer, `store_name` varchar(255), `store_description` text?, `logo_url` varchar(500)?, `favicon_url` varchar(500)?, `open_cart_after_add` boolean, `storefront_cache_enabled` boolean, `default_locale` varchar(5), `locale_prompt_mode` varchar(20), `active_template` varchar(30), `admin_theme` varchar(20), `social` jsonb, `google_ads` jsonb, `merchant_feed` jsonb, `email_settings` jsonb, `contact` jsonb, `seo` jsonb, `notifications` jsonb, `google_auth` jsonb, `home_hero` jsonb, `home_benefits` jsonb, `ads_spend` jsonb, `updated_at` timestamptz?, `min_order` jsonb, `prom` jsonb, `session_binding_enabled` boolean, `storage` jsonb, `checkbox` jsonb, `require_staff_2fa` boolean, `chat` jsonb
- Пишут: `app/actions/analytics.ts#saveCampaignSpend`, `app/actions/settings-store.ts#writeStoreSettings`, `app/actions/setup.ts#runSetup`, `app/actions/staff-2fa.ts#setStaffTwoFactorRequired`, `lib/chat/webhook.ts#moveMainChat`, `lib/design/store.ts#publishDesign`, `lib/prom/sync.ts#runSyncPromProducts`, `scripts/encrypt-secrets.mjs#main`
- Читают: `app/actions/analytics.ts#saveCampaignSpend`, `app/actions/settings-store.ts#writeStoreSettings`, `lib/auth.ts#readGoogleCreds`, `lib/design/store.ts#publishDesign`, `lib/net/storage-origin.ts#load`, `lib/prom/scheduler.ts#readSchedule`, `lib/session.ts#validateSessionBinding`, `lib/session.ts#staffTwoFactorRequired` и ещё 2

### ttn_attempts

[db/schema.sql:975](../../db/schema.sql#L975)

- Колонки: `id` SERIAL, `order_id` INTEGER, `status` TEXT, `ttn` TEXT?, `error` TEXT?, `created_at` TIMESTAMPTZ, `updated_at` TIMESTAMPTZ
- Логические связи: order_id → orders.id
- Индексы: `ttn_attempts_order_id_idx` (order_id, created_at DESC)
- Пишут: `app/actions/ttn.ts#createTtnForOrder`
- Читают: `app/actions/ttn.ts#createTtnForOrder`

### user

[db/schema.sql:761](../../db/schema.sql#L761)

- Колонки: `id` text, `name` text, `email` text, `emailVerified` boolean, `image` text?, `role` text, `is_active` boolean, `createdAt` timestamptz, `updatedAt` timestamptz, `phone` varchar(50)?, `locale` varchar(5), `two_factor_secret` varchar(255)?, `two_factor_enabled` boolean, `two_factor_pending_secret` varchar(255)?, `two_factor_last_step` bigint?, `two_factor_recovery_codes` jsonb
- Индексы: `user_email_key` UNIQUE (email)
- Пишут: `app/actions/admin-locale.ts#setAdminLocale`, `app/actions/setup.ts#runSetup`, `app/actions/shop-auth.ts#finalizeCustomerRole`, `app/actions/shop-auth.ts#sendEmailVerification`, `app/actions/shop-auth.ts#confirmEmailVerification`, `app/actions/shop-auth.ts#saveCustomerPhone`, `app/actions/shop-auth.ts#updateCustomerProfile`, `app/actions/shop-auth.ts#confirmEmailChange`, `app/actions/staff-2fa.ts#consumeCode`, `app/actions/staff-2fa.ts#beginStaffTwoFactor`, `app/actions/staff-2fa.ts#confirmStaffTwoFactor`, `app/actions/staff-2fa.ts#disableStaffTwoFactor` и ещё 7
- Читают: `app/(shop)/account/(protected)/verify-email/page.tsx#VerifyEmailPage`, `app/actions/chat.ts#getChatSetup`, `app/actions/db-config.ts#saveDatabaseConfig`, `app/actions/setup.ts#isSetupNeeded`, `app/actions/shop-auth.ts#requireVerifiedCurrentEmail`, `app/actions/shop-auth.ts#sendEmailVerification`, `app/actions/shop-auth.ts#confirmEmailVerification`, `app/actions/shop-auth.ts#requestEmailChange` и ещё 23

### user_addresses

[db/schema.sql:835](../../db/schema.sql#L835)

- Колонки: `id` serial, `user_id` text, `label` varchar(120)?, `first_name` varchar(150), `last_name` varchar(150)?, `phone` varchar(50), `delivery_method` varchar(30), `city` varchar(255)?, `city_ref` varchar(120)?, `branch` varchar(255)?, `branch_type` varchar(20)?, `post_index` varchar(20)?, `is_default` boolean, `created_at` timestamptz, `updated_at` timestamptz
- Внешние ключи: user_id → user.id (CASCADE)
- Индексы: `user_addresses_user_idx` ("user_id"); `idx_user_addresses_one_default_per_user` UNIQUE (user_id) WHERE is_default
- Пишут: `app/actions/addresses.ts#saveUserAddress`, `app/actions/addresses.ts#deleteUserAddress`, `app/actions/addresses.ts#setDefaultAddress`, `app/actions/users.ts#deleteUser`
- Читают: `app/actions/addresses.ts#getUserAddresses`, `app/actions/addresses.ts#saveUserAddress`, `app/actions/addresses.ts#deleteUserAddress`

### user_favorites

[db/schema.sql:820](../../db/schema.sql#L820)

- Колонки: `id` serial, `user_id` text, `product_id` integer, `created_at` timestamptz
- Внешние ключи: user_id → user.id (CASCADE), product_id → products.id (CASCADE)
- Индексы: `user_favorites_user_product_key` UNIQUE ("user_id", "product_id"); `user_favorites_user_idx` ("user_id")
- Пишут: `app/actions/favorites.ts#addFavorite`, `app/actions/favorites.ts#removeFavorite`, `app/actions/favorites.ts#mergeFavorites`, `app/actions/users.ts#deleteUser`
- Читают: `app/actions/favorites.ts#getFavoriteIds`

### verification

[db/schema.sql:781](../../db/schema.sql#L781)

- Колонки: `id` text, `identifier` text, `value` text, `expiresAt` timestamptz, `createdAt` timestamptz, `updatedAt` timestamptz
- Пишут: `app/actions/shop-auth.ts#sendEmailVerification`, `app/actions/shop-auth.ts#confirmEmailVerification`, `app/actions/shop-auth.ts#requestOldEmailChangeCode`, `app/actions/shop-auth.ts#requestEmailChange`, `app/actions/shop-auth.ts#confirmEmailChange`, `app/actions/shop-auth.ts#requestPasswordChange`, `app/actions/shop-auth.ts#confirmPasswordChange`
- Читают: `app/actions/shop-auth.ts#confirmEmailChange`

### wheel_spins

[db/schema.sql:584](../../db/schema.sql#L584)

- Колонки: `id` serial, `visitor_hash` varchar(64), `segment_id` varchar(32), `label` varchar(60), `promotion_id` integer?, `created_at` timestamptz, `game` varchar(32)
- Логические связи: promotion_id → promotions.id
- Индексы: `wheel_spins_visitor_idx` (visitor_hash, created_at DESC)
- Пишут: `lib/shop/prize-draw.ts#drawPrize`
- Читают: `app/actions/customer-promos.ts#getMyPromocodes`, `app/actions/festive.ts#getFestiveAdmin`, `app/actions/wheel.ts#getWheelAdmin`, `lib/shop/prize-draw.ts#drawPrize`
