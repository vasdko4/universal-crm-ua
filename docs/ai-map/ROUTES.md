# Маршруты и серверные действия

<!-- Сгенерировано: pnpm map. Не править руками. -->

Колонка «Проверки» показывает проверки, найденные в самом обработчике и в помощниках того же файла. «**нет**» не означает уязвимость: страница может быть публичной, а проверка может стоять в layout или глубже. Это список мест для просмотра глазами.

## HTTP API

| Метод | URL | Проверки | Пишет | Код |
|---|---|---|---|---|
| GET | /api/admin/chat | `getAdminUserWithPermission('chat')` | chat_threads | [chat/route.ts:14](../../app/api/admin/chat/route.ts#L14) |
| POST | /api/admin/design-font | `csrfCheck`, `getAdminUserWithWritePermission('design')`, `isRateLimited('design-font')` | design_fonts | [design-font/route.ts:11](../../app/api/admin/design-font/route.ts#L11) |
| GET | /api/admin/np-label | `getAdminUserWithPermission('orders')`, `isRateLimited('admin-np-label')` | — | [np-label/route.ts:15](../../app/api/admin/np-label/route.ts#L15) |
| GET | /api/admin/products/export | `getAdminUserWithPermission('products')`, `isRateLimited('admin-products-export')` | — | [export/route.ts:10](../../app/api/admin/products/export/route.ts#L10) |
| POST | /api/admin/upload | `csrfCheck`, `getAdminUserWithWritePermission('design')`, `getAdminUserWithWritePermission('products')`, `getAdminUserWithWritePermission('settings')`, `isRateLimited('admin-upload')` | media_library | [upload/route.ts:23](../../app/api/admin/upload/route.ts#L23) |
| GET | /api/app-icon | **нет** | — | [app-icon/route.ts:11](../../app/api/app-icon/route.ts#L11) |
| GET | /api/articles | **нет** | — | [articles/route.ts:10](../../app/api/articles/route.ts#L10) |
| POST | /api/articles | `csrfCheck`, `getAdminUserWithWritePermission('articles')` | articles | [articles/route.ts:46](../../app/api/articles/route.ts#L46) |
| DELETE | /api/articles/[id] | `csrfCheck`, `getAdminUserWithWritePermission('articles')` | admin_logs, articles | [[id]/route.ts:37](../../app/api/articles/%5Bid%5D/route.ts#L37) |
| GET | /api/articles/[id] | **нет** | — | [[id]/route.ts:9](../../app/api/articles/%5Bid%5D/route.ts#L9) |
| PUT | /api/articles/[id] | `csrfCheck`, `getAdminUserWithWritePermission('articles')` | articles | [[id]/route.ts:20](../../app/api/articles/%5Bid%5D/route.ts#L20) |
| GET | /api/auth/[...all] | **нет** | admin_logs, error_logs, rate_limits | [[...all]/route.ts:5](../../app/api/auth/%5B...all%5D/route.ts#L5) |
| POST | /api/auth/[...all] | **нет** | admin_logs, error_logs, rate_limits | [[...all]/route.ts:10](../../app/api/auth/%5B...all%5D/route.ts#L10) |
| GET | /api/chat | `isRateLimitedHot('chat-read')` | chat_threads | [chat/route.ts:33](../../app/api/chat/route.ts#L33) |
| POST | /api/chat | `csrfCheck`, `getShopUser`, `isRateLimited('chat-new')`, `isRateLimited('chat-send')` | chat_messages, chat_telegram_messages, chat_threads, error_logs | [chat/route.ts:43](../../app/api/chat/route.ts#L43) |
| GET | /api/cron/analytics-retention | `authorizeCronRequest` | analytics_events, cron_jobs, error_logs, geo_cache, notification_outbox, rate_limits | [analytics-retention/route.ts:60](../../app/api/cron/analytics-retention/route.ts#L60) |
| GET | /api/cron/anomaly-alert | `authorizeCronRequest` | cron_jobs, error_logs | [anomaly-alert/route.ts:25](../../app/api/cron/anomaly-alert/route.ts#L25) |
| GET | /api/cron/bot-report | `authorizeCronRequest` | chat_operators, cron_jobs, error_logs | [bot-report/route.ts:12](../../app/api/cron/bot-report/route.ts#L12) |
| GET | /api/cron/db-backup | `authorizeCronRequest` | cron_jobs, error_logs | [db-backup/route.ts:18](../../app/api/cron/db-backup/route.ts#L18) |
| GET | /api/cron/delivery-sync | `authorizeCronRequest` | cron_jobs, error_logs, notification_outbox, order_history, orders | [delivery-sync/route.ts:26](../../app/api/cron/delivery-sync/route.ts#L26) |
| GET | /api/cron/demo-cleanup | `authorizeCronRequest` | admin_logs, categories, cron_jobs, error_logs, order_items, products | [demo-cleanup/route.ts:15](../../app/api/cron/demo-cleanup/route.ts#L15) |
| GET | /api/cron/design-plans | `authorizeCronRequest` | admin_logs, cron_jobs, design_plans, design_versions, error_logs, store_settings | [design-plans/route.ts:17](../../app/api/cron/design-plans/route.ts#L17) |
| GET | /api/cron/expire-pending | `authorizeCronRequest` | abandoned_carts, analytics_events, cron_jobs, customers, error_logs, fiscal_refunds, notification_outbox, order_history, orders, payment_events, payments, product_variants, products, promotion_reservations, promotion_usages, promotions, stock_movements | [expire-pending/route.ts:21](../../app/api/cron/expire-pending/route.ts#L21) |
| GET | /api/cron/notification-retry | `authorizeCronRequest` | cron_jobs, error_logs, notification_outbox | [notification-retry/route.ts:18](../../app/api/cron/notification-retry/route.ts#L18) |
| GET | /api/cron/prom-sync | `authorizeCronRequest` | cron_jobs, product_characteristics, product_variants, products, stock_movements, store_settings | [prom-sync/route.ts:22](../../app/api/cron/prom-sync/route.ts#L22) |
| GET | /api/cron/reminders | `authorizeCronRequest` | abandoned_carts, cron_jobs, orders, products, stock_alerts | [reminders/route.ts:15](../../app/api/cron/reminders/route.ts#L15) |
| GET | /api/design-font/[id] | **нет** | — | [[id]/route.ts:5](../../app/api/design-font/%5Bid%5D/route.ts#L5) |
| POST | /api/design-stat | `csrfCheck`, `isRateLimited('design-stat')` | design_clicks | [design-stat/route.ts:13](../../app/api/design-stat/route.ts#L13) |
| GET | /api/email-image | **нет** | — | [email-image/route.ts:15](../../app/api/email-image/route.ts#L15) |
| GET | /api/health | `isRateLimited('health')` | — | [health/route.ts:14](../../app/api/health/route.ts#L14) |
| GET | /api/media | **нет** | — | [media/route.ts:11](../../app/api/media/route.ts#L11) |
| GET | /api/orders | `getAdminUserWithPermission('orders')` | — | [orders/route.ts:12](../../app/api/orders/route.ts#L12) |
| POST | /api/orders | `csrfCheck`, `getAdminUserWithWritePermission('orders')` | analytics_events, customers, order_history, order_items, orders, product_variants, products, promotion_reservations, promotion_usages, promotions, stock_movements | [orders/route.ts:50](../../app/api/orders/route.ts#L50) |
| POST | /api/orders/[id]/message | `csrfCheck`, `getAdminUserWithWritePermission('orders')`, `isRateLimited('order-message')` | error_logs, order_history | [message/route.ts:21](../../app/api/orders/%5Bid%5D/message/route.ts#L21) |
| GET | /api/pages | **нет** | — | [pages/route.ts:9](../../app/api/pages/route.ts#L9) |
| POST | /api/pages | `csrfCheck`, `getAdminUserWithWritePermission('pages')` | pages | [pages/route.ts:32](../../app/api/pages/route.ts#L32) |
| DELETE | /api/pages/[id] | `csrfCheck`, `getAdminUserWithWritePermission('pages')` | admin_logs, pages | [[id]/route.ts:37](../../app/api/pages/%5Bid%5D/route.ts#L37) |
| GET | /api/pages/[id] | **нет** | — | [[id]/route.ts:9](../../app/api/pages/%5Bid%5D/route.ts#L9) |
| PUT | /api/pages/[id] | `csrfCheck`, `getAdminUserWithWritePermission('pages')` | pages | [[id]/route.ts:20](../../app/api/pages/%5Bid%5D/route.ts#L20) |
| GET | /api/payments/liqpay/callback | **нет** | — | [callback/route.ts:17](../../app/api/payments/liqpay/callback/route.ts#L17) |
| POST | /api/payments/liqpay/callback | `isRateLimited('liqpay-webhook-ip')`, `liqpayVerifyCallback` | abandoned_carts, analytics_events, customers, error_logs, fiscal_refunds, notification_outbox, order_history, orders, payment_events, payments, product_variants, products, promotion_reservations, promotion_usages, promotions, stock_movements | [callback/route.ts:25](../../app/api/payments/liqpay/callback/route.ts#L25) |
| GET | /api/payments/monobank/callback | **нет** | — | [callback/route.ts:18](../../app/api/payments/monobank/callback/route.ts#L18) |
| POST | /api/payments/monobank/callback | `isRateLimited('mono-webhook')`, `isRateLimited('mono-webhook-ip')` | abandoned_carts, analytics_events, customers, error_logs, fiscal_refunds, notification_outbox, order_history, orders, payment_events, payments, product_variants, products, promotion_reservations, promotion_usages, promotions, stock_movements | [callback/route.ts:26](../../app/api/payments/monobank/callback/route.ts#L26) |
| GET | /api/payments/wayforpay/callback | **нет** | — | [callback/route.ts:19](../../app/api/payments/wayforpay/callback/route.ts#L19) |
| POST | /api/payments/wayforpay/callback | `isRateLimited('wfp-webhook-ip')`, `wayforpayVerifyCallback` | abandoned_carts, analytics_events, customers, error_logs, fiscal_refunds, notification_outbox, order_history, orders, payment_events, payments, product_variants, products, promotion_reservations, promotion_usages, promotions, stock_movements | [callback/route.ts:36](../../app/api/payments/wayforpay/callback/route.ts#L36) |
| GET | /api/photo | **нет** | — | [photo/route.ts:34](../../app/api/photo/route.ts#L34) |
| GET | /api/questions | **нет** | — | [questions/route.ts:7](../../app/api/questions/route.ts#L7) |
| POST | /api/questions | `csrfCheck`, `isRateLimited('questions')` | product_questions | [questions/route.ts:27](../../app/api/questions/route.ts#L27) |
| DELETE | /api/questions/[id] | `csrfCheck`, `getAdminUserWithWritePermission('reviews')` | admin_logs, product_questions | [[id]/route.ts:25](../../app/api/questions/%5Bid%5D/route.ts#L25) |
| PATCH | /api/questions/[id] | `csrfCheck`, `getAdminUserWithWritePermission('reviews')` | product_questions | [[id]/route.ts:8](../../app/api/questions/%5Bid%5D/route.ts#L8) |
| GET | /api/reviews | **нет** | — | [reviews/route.ts:7](../../app/api/reviews/route.ts#L7) |
| POST | /api/reviews | `csrfCheck`, `isRateLimited('reviews')` | product_reviews | [reviews/route.ts:27](../../app/api/reviews/route.ts#L27) |
| DELETE | /api/reviews/[id] | `csrfCheck`, `getAdminUserWithWritePermission('reviews')` | admin_logs, product_reviews | [[id]/route.ts:29](../../app/api/reviews/%5Bid%5D/route.ts#L29) |
| PATCH | /api/reviews/[id] | `csrfCheck`, `getAdminUserWithWritePermission('reviews')` | product_reviews | [[id]/route.ts:8](../../app/api/reviews/%5Bid%5D/route.ts#L8) |
| POST | /api/reviews/[id]/photos | `csrfCheck`, `isRateLimited('review-photos')` | product_reviews | [photos/route.ts:18](../../app/api/reviews/%5Bid%5D/photos/route.ts#L18) |
| GET | /api/search | `isRateLimited('search')` | — | [search/route.ts:7](../../app/api/search/route.ts#L7) |
| POST | /api/telegram/chat | **нет** | chat_messages, chat_operators, chat_telegram_messages, chat_threads, error_logs, store_settings | [chat/route.ts:11](../../app/api/telegram/chat/route.ts#L11) |
| POST | /api/track | `csrfCheck`, `isRateLimited('track')` | analytics_events, geo_cache, products | [track/route.ts:10](../../app/api/track/route.ts#L10) |
| GET | /api/v1/categories | `isRateLimited('v1-categories')` | — | [categories/route.ts:14](../../app/api/v1/categories/route.ts#L14) |
| GET | /api/v1/delivery/nova-poshta/cities | `isRateLimited('v1-np-cities')` | — | [cities/route.ts:16](../../app/api/v1/delivery/nova-poshta/cities/route.ts#L16) |
| GET | /api/v1/delivery/nova-poshta/warehouses | `isRateLimited('v1-np-warehouses')` | — | [warehouses/route.ts:18](../../app/api/v1/delivery/nova-poshta/warehouses/route.ts#L18) |
| GET | /api/v1/me/orders | `getShopUser`, `isRateLimited('api-v1-me-orders')` | — | [orders/route.ts:26](../../app/api/v1/me/orders/route.ts#L26) |
| GET | /api/v1/me/orders/[id] | `getShopUser`, `isRateLimited('api-v1-me-order')` | — | [[id]/route.ts:24](../../app/api/v1/me/orders/%5Bid%5D/route.ts#L24) |
| POST | /api/v1/orders | `csrfCheck`, `isRateLimited` | abandoned_carts, analytics_events, customers, fiscal_refunds, order_history, order_items, orders, payment_events, payments, product_variants, products, promotion_reservations, promotion_usages, promotions | [orders/route.ts:187](../../app/api/v1/orders/route.ts#L187) |
| GET | /api/v1/orders/[number] | `isRateLimited('api-v1-order-lookup')` | — | [[number]/route.ts:34](../../app/api/v1/orders/%5Bnumber%5D/route.ts#L34) |
| GET | /api/v1/orders/[number]/payment | `isRateLimited('api-v1-order-payment')` | — | [payment/route.ts:36](../../app/api/v1/orders/%5Bnumber%5D/payment/route.ts#L36) |
| POST | /api/v1/orders/lookup | `isRateLimited('api-v1-order-lookup')` | — | [lookup/route.ts:30](../../app/api/v1/orders/lookup/route.ts#L30) |
| POST | /api/v1/orders/one-click | `csrfCheck`, `isRateLimited('api-v1-one-click')` | analytics_events, customers, notification_outbox, order_history, order_items, orders, product_variants, products, promotion_reservations, promotion_usages, promotions, stock_movements | [one-click/route.ts:36](../../app/api/v1/orders/one-click/route.ts#L36) |
| GET | /api/v1/products | `isRateLimited('v1-products')` | — | [products/route.ts:26](../../app/api/v1/products/route.ts#L26) |
| GET | /api/v1/products/[slug] | `isRateLimited('v1-product')` | — | [[slug]/route.ts:18](../../app/api/v1/products/%5Bslug%5D/route.ts#L18) |
| GET | /api/v1/products/[slug]/questions | `isRateLimited('api-v1-questions')` | — | [questions/route.ts:50](../../app/api/v1/products/%5Bslug%5D/questions/route.ts#L50) |
| POST | /api/v1/products/[slug]/questions | `csrfCheck`, `isRateLimited('api-v1-questions-post')` | product_questions | [questions/route.ts:96](../../app/api/v1/products/%5Bslug%5D/questions/route.ts#L96) |
| GET | /api/v1/products/[slug]/reviews | `isRateLimited('api-v1-reviews-list')` | — | [reviews/route.ts:68](../../app/api/v1/products/%5Bslug%5D/reviews/route.ts#L68) |
| POST | /api/v1/products/[slug]/reviews | `csrfCheck`, `isRateLimited('api-v1-reviews-submit')` | product_reviews | [reviews/route.ts:111](../../app/api/v1/products/%5Bslug%5D/reviews/route.ts#L111) |
| GET | /api/v1/promotions | `isRateLimited('v1-promotions')` | — | [promotions/route.ts:29](../../app/api/v1/promotions/route.ts#L29) |
| GET | /api/v1/store | `isRateLimited('v1-store')` | — | [store/route.ts:21](../../app/api/v1/store/route.ts#L21) |
| GET | /checkout/return | **нет** | — | [return/route.ts:77](../../app/%28shop%29/checkout/return/route.ts#L77) |
| POST | /checkout/return | **нет** | — | [return/route.ts:72](../../app/%28shop%29/checkout/return/route.ts#L72) |
| GET | /feed/google-merchant.xml | **нет** | — | [google-merchant.xml/route.ts:15](../../app/feed/google-merchant.xml/route.ts#L15) |
| GET | /feed/meta.xml | **нет** | — | [meta.xml/route.ts:8](../../app/feed/meta.xml/route.ts#L8) |
| GET | /feed/tiktok.xml | **нет** | — | [tiktok.xml/route.ts:7](../../app/feed/tiktok.xml/route.ts#L7) |
| GET | /manifest.webmanifest | **нет** | — | [manifest.webmanifest/route.ts:11](../../app/manifest.webmanifest/route.ts#L11) |
| GET | /robots.txt | **нет** | — | [app/robots.ts:11](../../app/robots.ts#L11) |
| GET | /sitemap.xml | **нет** | — | [app/sitemap.ts:18](../../app/sitemap.ts#L18) |
| GET | /uploads/[...path] | **нет** | — | [[...path]/route.ts:12](../../app/uploads/%5B...path%5D/route.ts#L12) |

## Страницы

| URL | Проверки | Читает | Код |
|---|---|---|---|
| / | **нет** | categories, delivery_methods, design_plans, design_versions, order_items, orders и ещё 9 | [(shop)/page.tsx:102](../../app/%28shop%29/page.tsx#L102) |
| /[slug] | **нет** | categories, design_plans, design_versions, order_items, orders, pages и ещё 5 | [[slug]/page.tsx:58](../../app/%28shop%29/%5Bslug%5D/page.tsx#L58) |
| /[slug]/[...rest] | **нет** | — | [[...rest]/page.tsx:4](../../app/%28shop%29/%5Bslug%5D/%5B...rest%5D/page.tsx#L4) |
| /account | `getShopUser` | discount_wheel, festive_settings, order_items, orders, products, promotions и ещё 1 | [(protected)/page.tsx:20](../../app/%28shop%29/account/%28protected%29/page.tsx#L20) |
| /account/addresses | **нет** | delivery_methods, user_addresses | [addresses/page.tsx:15](../../app/%28shop%29/account/%28protected%29/addresses/page.tsx#L15) |
| /account/favorites | **нет** | — | [favorites/page.tsx:21](../../app/%28shop%29/account/%28protected%29/favorites/page.tsx#L21) |
| /account/forgot-password | **нет** | — | [forgot-password/page.tsx:12](../../app/%28shop%29/account/forgot-password/page.tsx#L12) |
| /account/login | `getShopUser` | store_settings | [login/page.tsx:17](../../app/%28shop%29/account/login/page.tsx#L17) |
| /account/orders | **нет** | order_items, orders, products | [orders/page.tsx:20](../../app/%28shop%29/account/%28protected%29/orders/page.tsx#L20) |
| /account/orders/[id] | **нет** | order_items, orders, products | [[id]/page.tsx:45](../../app/%28shop%29/account/%28protected%29/orders/%5Bid%5D/page.tsx#L45) |
| /account/profile | `getShopUser` | account | [profile/page.tsx:14](../../app/%28shop%29/account/%28protected%29/profile/page.tsx#L14) |
| /account/promocodes | **нет** | discount_wheel, festive_settings, orders, promotions, wheel_spins | [promocodes/page.tsx:12](../../app/%28shop%29/account/%28protected%29/promocodes/page.tsx#L12) |
| /account/register | `getShopUser` | store_settings | [register/page.tsx:16](../../app/%28shop%29/account/register/page.tsx#L16) |
| /account/verify-email | `getShopUser` | account, design_plans, design_versions, error_logs, store_settings, user | [verify-email/page.tsx:11](../../app/%28shop%29/account/%28protected%29/verify-email/page.tsx#L11) |
| /admin | `requirePermission('dashboard')` | analytics_events, delivery_methods, order_items, orders, payment_gateways, payment_methods и ещё 5 | [admin/page.tsx:41](../../app/admin/page.tsx#L41) |
| /admin/[...slug] | **нет** | — | [[...slug]/page.tsx:4](../../app/admin/%5B...slug%5D/page.tsx#L4) |
| /admin/abandoned-carts | `requirePermission('abandoned_carts')` | abandoned_carts | [abandoned-carts/page.tsx:7](../../app/admin/abandoned-carts/page.tsx#L7) |
| /admin/access-denied | `requireAdmin` | — | [access-denied/page.tsx:16](../../app/admin/access-denied/page.tsx#L16) |
| /admin/analytics | **нет** | — | [analytics/page.tsx:6](../../app/admin/analytics/page.tsx#L6) |
| /admin/articles | `requirePermission('articles')` | article_categories, articles | [articles/page.tsx:9](../../app/admin/articles/page.tsx#L9) |
| /admin/attention | `requirePermission('orders')` | orders | [attention/page.tsx:10](../../app/admin/attention/page.tsx#L10) |
| /admin/bestsellers | **нет** | — | [bestsellers/page.tsx:6](../../app/admin/bestsellers/page.tsx#L6) |
| /admin/categories | `requirePermission('categories')` | categories, product_category, products | [categories/page.tsx:7](../../app/admin/categories/page.tsx#L7) |
| /admin/chat | `requirePermission('chat')` | chat_messages, chat_threads | [chat/page.tsx:7](../../app/admin/chat/page.tsx#L7) |
| /admin/cron | `requireOwner('system_cron')` | cron_jobs, store_settings, user | [cron/page.tsx:9](../../app/admin/cron/page.tsx#L9) |
| /admin/customers | `requirePermission('customers')` | customer_contacts, customers, orders, payments | [customers/page.tsx:9](../../app/admin/customers/page.tsx#L9) |
| /admin/delivery | `requirePermission('delivery')` | delivery_methods, rate_limits | [delivery/page.tsx:7](../../app/admin/delivery/page.tsx#L7) |
| /admin/design | `requirePermission('design')` | categories, design_clicks, design_fonts, design_plans, design_templates, design_versions и ещё 10 | [design/page.tsx:5](../../app/admin/design/page.tsx#L5) |
| /admin/error-logs | `requireOwner('logs')` | error_logs, store_settings, user | [error-logs/page.tsx:8](../../app/admin/error-logs/page.tsx#L8) |
| /admin/groups | `requirePermission('groups')` | product_group_items, product_groups, products | [groups/page.tsx:7](../../app/admin/groups/page.tsx#L7) |
| /admin/import | `requirePermission('import')` | import_tasks | [import/page.tsx:9](../../app/admin/import/page.tsx#L9) |
| /admin/ip-bans | `requireOwner('ip_bans')` | ip_ban_settings, ip_bans, store_settings, user | [ip-bans/page.tsx:8](../../app/admin/ip-bans/page.tsx#L8) |
| /admin/logs | `requireOwner('logs')` | admin_logs, store_settings, user | [logs/page.tsx:7](../../app/admin/logs/page.tsx#L7) |
| /admin/media | `requirePermission('products')` | media_library | [media/page.tsx:7](../../app/admin/media/page.tsx#L7) |
| /admin/modal-ads | `requirePermission('modal_ads')` | modal_ads, store_settings | [modal-ads/page.tsx:9](../../app/admin/modal-ads/page.tsx#L9) |
| /admin/modal-ads/festive | `requirePermission('modal_ads')` | festive_settings, promotions, store_settings, wheel_spins | [festive/page.tsx:12](../../app/admin/modal-ads/festive/page.tsx#L12) |
| /admin/modal-ads/wheel | `requirePermission('modal_ads')` | discount_wheel, promotions, store_settings, wheel_spins | [wheel/page.tsx:9](../../app/admin/modal-ads/wheel/page.tsx#L9) |
| /admin/orders | `requirePermission('orders')` | orders, payments | [orders/page.tsx:8](../../app/admin/orders/page.tsx#L8) |
| /admin/orders/[id] | `requirePermission('orders')` | delivery_methods, fiscal_refunds, order_history, order_items, orders, payments и ещё 2 | [[id]/page.tsx:10](../../app/admin/orders/%5Bid%5D/page.tsx#L10) |
| /admin/orders/new | `requireWritePermission('orders')` | delivery_methods | [new/page.tsx:7](../../app/admin/orders/new/page.tsx#L7) |
| /admin/pages | `requirePermission('pages')` | pages | [pages/page.tsx:9](../../app/admin/pages/page.tsx#L9) |
| /admin/payments | `requirePermission('payments')` | payment_gateways, payment_methods, payments | [payments/page.tsx:10](../../app/admin/payments/page.tsx#L10) |
| /admin/products | `requirePermission('products')` | categories, product_category, product_variants, products | [products/page.tsx:18](../../app/admin/products/page.tsx#L18) |
| /admin/products/[id]/edit | `requireWritePermission('products')` | analytics_events, categories, marketplace_categories, order_items, orders, product_category и ещё 7 | [edit/page.tsx:13](../../app/admin/products/%5Bid%5D/edit/page.tsx#L13) |
| /admin/products/new | `requireWritePermission('products')` | categories, marketplace_categories, product_category, product_group_items, product_groups, products и ещё 1 | [new/page.tsx:8](../../app/admin/products/new/page.tsx#L8) |
| /admin/promotions | `requirePermission('promotions')` | promotions | [promotions/page.tsx:7](../../app/admin/promotions/page.tsx#L7) |
| /admin/promotions/[id]/edit | `requireWritePermission('promotions')` | product_groups, products, promotions | [edit/page.tsx:8](../../app/admin/promotions/%5Bid%5D/edit/page.tsx#L8) |
| /admin/promotions/new | `requireWritePermission('promotions')` | product_groups, products | [new/page.tsx:5](../../app/admin/promotions/new/page.tsx#L5) |
| /admin/reviews | `requirePermission('reviews')` | product_questions, product_reviews, products | [reviews/page.tsx:14](../../app/admin/reviews/page.tsx#L14) |
| /admin/security | `requireAdmin` | store_settings, user | [security/page.tsx:9](../../app/admin/security/page.tsx#L9) |
| /admin/settings | `requirePermission('settings')` | store_settings | [settings/page.tsx:7](../../app/admin/settings/page.tsx#L7) |
| /admin/statistics | `getAdminUserWithWritePermission('settings')`, `requirePermission('statistics')` | abandoned_carts, analytics_events, categories, order_items, orders, payments и ещё 4 | [statistics/page.tsx:41](../../app/admin/statistics/page.tsx#L41) |
| /admin/trash | `requirePermission('trash')` | products | [trash/page.tsx:7](../../app/admin/trash/page.tsx#L7) |
| /admin/updates | `requireOwner('system_updates')` | — | [updates/page.tsx:31](../../app/admin/updates/page.tsx#L31) |
| /admin/users | `requireOwner('users')` | roles, store_settings, user | [users/page.tsx:7](../../app/admin/users/page.tsx#L7) |
| /articles | **нет** | article_categories, articles, design_plans, design_versions, store_settings | [articles/page.tsx:26](../../app/%28shop%29/articles/page.tsx#L26) |
| /articles/[slug] | **нет** | article_categories, articles, store_settings | [[slug]/page.tsx:48](../../app/%28shop%29/articles/%5Bslug%5D/page.tsx#L48) |
| /cart | **нет** | delivery_methods, design_plans, design_versions, store_settings | [cart/page.tsx:22](../../app/%28shop%29/cart/page.tsx#L22) |
| /catalog | **нет** | categories, design_plans, design_versions, order_items, orders, product_category и ещё 6 | [catalog/page.tsx:78](../../app/%28shop%29/catalog/page.tsx#L78) |
| /category/[slug] | **нет** | categories, design_plans, design_versions, order_items, orders, product_category и ещё 5 | [[slug]/page.tsx:70](../../app/%28shop%29/category/%5Bslug%5D/page.tsx#L70) |
| /checkout | `getShopUser` | delivery_methods, design_plans, design_versions, pages, payment_gateways, payment_methods и ещё 2 | [checkout/page.tsx:39](../../app/%28shop%29/checkout/page.tsx#L39) |
| /checkout/pay/[orderNumber] | **нет** | order_items, orders, payments, products, store_settings | [[orderNumber]/page.tsx:28](../../app/%28shop%29/checkout/pay/%5BorderNumber%5D/page.tsx#L28) |
| /favorites | **нет** | — | [favorites/page.tsx:16](../../app/%28shop%29/favorites/page.tsx#L16) |
| /order/[orderNumber] | **нет** | order_items, orders, payment_methods, payments, products, store_settings | [[orderNumber]/page.tsx:75](../../app/%28shop%29/order/%5BorderNumber%5D/page.tsx#L75) |
| /p/[slug] | **нет** | pages | [[slug]/page.tsx:31](../../app/%28shop%29/p/%5Bslug%5D/page.tsx#L31) |
| /product/[slug] | **нет** | categories, delivery_methods, design_plans, design_versions, order_items, orders и ещё 11 | [[slug]/page.tsx:148](../../app/%28shop%29/product/%5Bslug%5D/page.tsx#L148) |
| /promotions | **нет** | design_plans, design_versions, order_items, orders, product_characteristics, product_group_items и ещё 4 | [promotions/page.tsx:60](../../app/%28shop%29/promotions/page.tsx#L60) |
| /setup | **нет** | user | [setup/page.tsx:16](../../app/setup/page.tsx#L16) |
| /sign-in | `getAdminUser`, `staffTwoFactorSatisfied` | store_settings, user | [sign-in/page.tsx:21](../../app/sign-in/page.tsx#L21) |
| /unsubscribe | **нет** | — | [unsubscribe/page.tsx:10](../../app/%28shop%29/unsubscribe/page.tsx#L10) |
| /wishlist | **нет** | — | [wishlist/page.tsx:5](../../app/%28shop%29/wishlist/page.tsx#L5) |

## Серверные действия

Каждая экспортируемая функция файла с `'use server'` доступна извне как POST, поэтому проверять права должна сама.

| Функция | Проверки | Пишет | Код |
|---|---|---|---|
| saveAbandonedCart | `isRateLimited('abandoned-cart')` | abandoned_carts | [actions/abandoned-carts.ts:31](../../app/actions/abandoned-carts.ts#L31) |
| getAbandonedCarts | `assertPermission('abandoned_carts')` | — | [actions/abandoned-carts.ts:108](../../app/actions/abandoned-carts.ts#L108) |
| sendCartReminder | `assertWritePermission('abandoned_carts')` | abandoned_carts | [actions/abandoned-carts.ts:145](../../app/actions/abandoned-carts.ts#L145) |
| dismissAbandonedCarts | `assertWritePermission('abandoned_carts')` | abandoned_carts | [actions/abandoned-carts.ts:179](../../app/actions/abandoned-carts.ts#L179) |
| getUserAddresses | `getShopUser` | — | [actions/addresses.ts:58](../../app/actions/addresses.ts#L58) |
| saveUserAddress | `getShopUser` | user_addresses | [actions/addresses.ts:69](../../app/actions/addresses.ts#L69) |
| deleteUserAddress | `getShopUser` | user_addresses | [actions/addresses.ts:221](../../app/actions/addresses.ts#L221) |
| setDefaultAddress | `getShopUser` | user_addresses | [actions/addresses.ts:237](../../app/actions/addresses.ts#L237) |
| setAdminLocale | `getAdminUser`, `staffTwoFactorSatisfied` | user | [actions/admin-locale.ts:14](../../app/actions/admin-locale.ts#L14) |
| getAdminLogs | **нет** | — | [actions/admin-logs.ts:26](../../app/actions/admin-logs.ts#L26) |
| clearAdminLogs | **нет** | admin_logs | [actions/admin-logs.ts:83](../../app/actions/admin-logs.ts#L83) |
| adminSearch | `assertPermission('dashboard')` | — | [actions/admin-search.ts:14](../../app/actions/admin-search.ts#L14) |
| activeOrdersState | `assertPermission('orders')` | — | [actions/admin-search.ts:56](../../app/actions/admin-search.ts#L56) |
| getBestsellers | `assertPermission('statistics')`, `getAdminUser` | — | [actions/analytics.ts:89](../../app/actions/analytics.ts#L89) |
| toggleProductPopular | `assertWritePermission('products')` | products | [actions/analytics.ts:129](../../app/actions/analytics.ts#L129) |
| getStatsSummary | `getAdminUser`, `staffTwoFactorSatisfied` | — | [actions/analytics.ts:221](../../app/actions/analytics.ts#L221) |
| getTopReferrers | `assertPermission('statistics')` | — | [actions/analytics.ts:377](../../app/actions/analytics.ts#L377) |
| getTimeseries | `assertPermission('statistics')` | — | [actions/analytics.ts:401](../../app/actions/analytics.ts#L401) |
| getTopPaths | `assertPermission('statistics')`, `getAdminUser` | — | [actions/analytics.ts:464](../../app/actions/analytics.ts#L464) |
| getVisitorSplit | `assertPermission('statistics')` | — | [actions/analytics.ts:522](../../app/actions/analytics.ts#L522) |
| getTopBots | `assertPermission('statistics')` | — | [actions/analytics.ts:547](../../app/actions/analytics.ts#L547) |
| getGeoStats | `assertPermission('statistics')` | — | [actions/analytics.ts:582](../../app/actions/analytics.ts#L582) |
| trackEvent | `isRateLimited('analytics-track')` | analytics_events, products | [actions/analytics.ts:642](../../app/actions/analytics.ts#L642) |
| getRevenueTimeseries | `assertPermission('statistics')` | — | [actions/analytics.ts:713](../../app/actions/analytics.ts#L713) |
| getOrderStatusBreakdown | `assertPermission('statistics')` | — | [actions/analytics.ts:758](../../app/actions/analytics.ts#L758) |
| getDeliveryBreakdown | `assertPermission('statistics')` | — | [actions/analytics.ts:774](../../app/actions/analytics.ts#L774) |
| getPaymentBreakdown | `assertPermission('statistics')` | — | [actions/analytics.ts:790](../../app/actions/analytics.ts#L790) |
| getTopProductsPeriod | `assertPermission('statistics')`, `getAdminUser` | — | [actions/analytics.ts:816](../../app/actions/analytics.ts#L816) |
| getCategorySales | `assertPermission('statistics')`, `getAdminUser` | — | [actions/analytics.ts:856](../../app/actions/analytics.ts#L856) |
| getCustomerInsights | `assertPermission('statistics')` | — | [actions/analytics.ts:892](../../app/actions/analytics.ts#L892) |
| getWeekdayActivity | `assertPermission('statistics')` | — | [actions/analytics.ts:962](../../app/actions/analytics.ts#L962) |
| getAbandonedCartStats | `assertPermission('statistics')` | — | [actions/analytics.ts:984](../../app/actions/analytics.ts#L984) |
| resetAnalyticsTraffic | `assertWritePermission('settings')` | analytics_events, geo_cache, products | [actions/analytics.ts:1015](../../app/actions/analytics.ts#L1015) |
| getProductAnalytics | `assertPermission('products')` | — | [actions/analytics.ts:1062](../../app/actions/analytics.ts#L1062) |
| getProductViewCounts | `assertPermission('products')` | — | [actions/analytics.ts:1110](../../app/actions/analytics.ts#L1110) |
| getCampaignReport | `assertPermission('statistics')` | — | [actions/analytics.ts:1185](../../app/actions/analytics.ts#L1185) |
| saveCampaignSpend | `assertWritePermission('statistics')` | store_settings | [actions/analytics.ts:1232](../../app/actions/analytics.ts#L1232) |
| getCheckoutFunnel | `assertPermission('statistics')` | — | [actions/analytics.ts:1271](../../app/actions/analytics.ts#L1271) |
| getArticleCategories | `assertPermission('articles')` | — | [actions/articles.ts:49](../../app/actions/articles.ts#L49) |
| getArticles | `assertPermission('articles')` | — | [actions/articles.ts:60](../../app/actions/articles.ts#L60) |
| getArticleById | `assertPermission('articles')` | — | [actions/articles.ts:82](../../app/actions/articles.ts#L82) |
| getPublicPublishedArticles | **нет** | — | [actions/articles.ts:92](../../app/actions/articles.ts#L92) |
| getPublicPublishedArticleById | **нет** | — | [actions/articles.ts:120](../../app/actions/articles.ts#L120) |
| createArticle | `assertWritePermission('articles')` | articles | [actions/articles.ts:176](../../app/actions/articles.ts#L176) |
| updateArticle | `assertPermission('articles')`, `assertWritePermission('articles')` | articles | [actions/articles.ts:217](../../app/actions/articles.ts#L217) |
| toggleArticleStatus | `assertWritePermission('articles')` | articles | [actions/articles.ts:270](../../app/actions/articles.ts#L270) |
| toggleArticleFeatured | `assertWritePermission('articles')` | articles | [actions/articles.ts:287](../../app/actions/articles.ts#L287) |
| deleteArticle | `assertWritePermission('articles')` | articles | [actions/articles.ts:296](../../app/actions/articles.ts#L296) |
| getFreshCartLines | `isRateLimited('cart-refresh')` | — | [actions/cart.ts:22](../../app/actions/cart.ts#L22) |
| loadMoreProducts | `isRateLimited('catalog-more')` | — | [actions/catalog.ts:14](../../app/actions/catalog.ts#L14) |
| getCategories | `assertPermission('categories')`, `assertPermission('products')` | — | [actions/categories.ts:19](../../app/actions/categories.ts#L19) |
| createCategory | `assertWritePermission('categories')` | categories | [actions/categories.ts:108](../../app/actions/categories.ts#L108) |
| updateCategory | `assertWritePermission('categories')` | categories | [actions/categories.ts:216](../../app/actions/categories.ts#L216) |
| deleteCategory | `assertWritePermission('categories')` | categories, product_category | [actions/categories.ts:272](../../app/actions/categories.ts#L272) |
| toggleCategoryVisibility | `assertWritePermission('categories')` | categories | [actions/categories.ts:295](../../app/actions/categories.ts#L295) |
| replyInChat | `assertWritePermission('chat')` | — | [actions/chat.ts:16](../../app/actions/chat.ts#L16) |
| closeChat | `assertWritePermission('chat')` | — | [actions/chat.ts:25](../../app/actions/chat.ts#L25) |
| deleteChat | `assertWritePermission('chat')` | chat_threads | [actions/chat.ts:30](../../app/actions/chat.ts#L30) |
| getChatSetup | `assertPermission('settings')`, `assertWritePermission('settings')` | — | [actions/chat.ts:39](../../app/actions/chat.ts#L39) |
| connectChatBot | `assertWritePermission('settings')` | — | [actions/chat.ts:63](../../app/actions/chat.ts#L63) |
| addChatOperator | `assertWritePermission('settings')` | chat_operators | [actions/chat.ts:68](../../app/actions/chat.ts#L68) |
| setChatOperatorActive | `assertWritePermission('settings')` | chat_operators | [actions/chat.ts:79](../../app/actions/chat.ts#L79) |
| removeChatOperator | `assertWritePermission('settings')` | chat_operators | [actions/chat.ts:84](../../app/actions/chat.ts#L84) |
| getMyBot | `getAdminUser`, `staffTwoFactorSatisfied` | — | [actions/chat.ts:100](../../app/actions/chat.ts#L100) |
| linkMyBot | `assertWritePermission('settings')`, `getAdminUser`, `staffTwoFactorSatisfied` | chat_operators | [actions/chat.ts:114](../../app/actions/chat.ts#L114) |
| isMyLinkUsed | `getAdminUser`, `staffTwoFactorSatisfied` | — | [actions/chat.ts:128](../../app/actions/chat.ts#L128) |
| unlinkMyBot | `getAdminUser`, `staffTwoFactorSatisfied` | chat_operators | [actions/chat.ts:133](../../app/actions/chat.ts#L133) |
| testCheckbox | `assertWritePermission('settings')` | — | [actions/checkbox.ts:28](../../app/actions/checkbox.ts#L28) |
| checkboxShift | `assertWritePermission('settings')` | — | [actions/checkbox.ts:35](../../app/actions/checkbox.ts#L35) |
| fiscalizeOrderAction | `assertWritePermission('orders')` | — | [actions/checkbox.ts:53](../../app/actions/checkbox.ts#L53) |
| fiscalizeRefundAction | `assertWritePermission('orders')` | — | [actions/checkbox.ts:62](../../app/actions/checkbox.ts#L62) |
| searchCourierAddress | **нет** | — | [actions/courier.ts:21](../../app/actions/courier.ts#L21) |
| searchStreets | `isRateLimited('np-street')` | — | [actions/courier.ts:28](../../app/actions/courier.ts#L28) |
| checkCourierZone | `isRateLimited('courier-zone')` | — | [actions/courier.ts:34](../../app/actions/courier.ts#L34) |
| findCourierStart | `assertWritePermission('delivery')` | — | [actions/courier.ts:42](../../app/actions/courier.ts#L42) |
| checkCourierKey | `assertWritePermission('delivery')` | — | [actions/courier.ts:49](../../app/actions/courier.ts#L49) |
| getCronJobsAdmin | **нет** | — | [actions/cron.ts:21](../../app/actions/cron.ts#L21) |
| setCronJobEnabledAction | **нет** | — | [actions/cron.ts:40](../../app/actions/cron.ts#L40) |
| runCronJobNow | `isRateLimited('cron-run-now')` | — | [actions/cron.ts:66](../../app/actions/cron.ts#L66) |
| getMyPromocodes | `getShopUser` | — | [actions/customer-promos.ts:25](../../app/actions/customer-promos.ts#L25) |
| getCustomers | `assertPermission('customers')` | — | [actions/customers.ts:46](../../app/actions/customers.ts#L46) |
| createCustomer | `assertWritePermission('customers')` | customer_contacts, customers | [actions/customers.ts:212](../../app/actions/customers.ts#L212) |
| updateCustomer | `assertWritePermission('customers')` | customer_contacts, customers | [actions/customers.ts:250](../../app/actions/customers.ts#L250) |
| deleteCustomer | `assertWritePermission('customers')` | customers | [actions/customers.ts:304](../../app/actions/customers.ts#L304) |
| addCustomerTag | `assertWritePermission('customers')` | customers | [actions/customers.ts:316](../../app/actions/customers.ts#L316) |
| removeCustomerTag | `assertWritePermission('customers')` | customers | [actions/customers.ts:339](../../app/actions/customers.ts#L339) |
| getDatabaseStatus | **нет** | — | [actions/db-config.ts:35](../../app/actions/db-config.ts#L35) |
| saveDatabaseConfig | `authorizeSetupToken` | — | [actions/db-config.ts:62](../../app/actions/db-config.ts#L62) |
| getDbMigrationStatus | **нет** | — | [actions/db-migrate.ts:15](../../app/actions/db-migrate.ts#L15) |
| applyDbMigrations | **нет** | — | [actions/db-migrate.ts:20](../../app/actions/db-migrate.ts#L20) |
| loadDemoCatalog | `assertWritePermission('products')` | categories, product_category, products | [actions/demo-catalog.ts:14](../../app/actions/demo-catalog.ts#L14) |
| countDemoProducts | `assertPermission('dashboard')` | — | [actions/demo-catalog.ts:77](../../app/actions/demo-catalog.ts#L77) |
| removeDemoCatalog | `assertWritePermission('products')` | — | [actions/demo-catalog.ts:83](../../app/actions/demo-catalog.ts#L83) |
| getDesignAdmin | `assertPermission('design')` | — | [actions/design.ts:50](../../app/actions/design.ts#L50) |
| saveDesignDraft | `getAdminUserWithWritePermission('design')` | — | [actions/design.ts:98](../../app/actions/design.ts#L98) |
| reloadDesignDraft | `assertPermission('design')` | — | [actions/design.ts:111](../../app/actions/design.ts#L111) |
| setDesignOff | `assertWritePermission('design')` | — | [actions/design.ts:129](../../app/actions/design.ts#L129) |
| saveDesignTemplate | `assertWritePermission('design')` | — | [actions/design.ts:138](../../app/actions/design.ts#L138) |
| getDesignTemplate | `assertPermission('design')` | — | [actions/design.ts:147](../../app/actions/design.ts#L147) |
| deleteDesignTemplate | `assertWritePermission('design')` | — | [actions/design.ts:152](../../app/actions/design.ts#L152) |
| publishDesignDraft | `assertWritePermission('design')` | — | [actions/design.ts:165](../../app/actions/design.ts#L165) |
| addDesignPlan | `assertWritePermission('design')` | — | [actions/design.ts:178](../../app/actions/design.ts#L178) |
| removeDesignPlan | `assertWritePermission('design')` | — | [actions/design.ts:192](../../app/actions/design.ts#L192) |
| getDesignPlan | `assertPermission('design')` | — | [actions/design.ts:202](../../app/actions/design.ts#L202) |
| deleteDesignFont | `assertWritePermission('design')` | — | [actions/design.ts:207](../../app/actions/design.ts#L207) |
| previewDesignLetter | `assertPermission('design')` | — | [actions/design.ts:214](../../app/actions/design.ts#L214) |
| discardDesignDraft | `assertWritePermission('design')` | — | [actions/design.ts:233](../../app/actions/design.ts#L233) |
| openDesignVersion | `assertWritePermission('design')` | — | [actions/design.ts:241](../../app/actions/design.ts#L241) |
| findDesignProducts | `assertPermission('design')` | — | [actions/design.ts:248](../../app/actions/design.ts#L248) |
| getDesignProducts | `assertPermission('design')` | — | [actions/design.ts:257](../../app/actions/design.ts#L257) |
| refreshDesignPreview | `assertPermission('design')` | — | [actions/design.ts:269](../../app/actions/design.ts#L269) |
| getErrorLogs | **нет** | — | [actions/error-logs.ts:19](../../app/actions/error-logs.ts#L19) |
| getErrorLogTags | **нет** | — | [actions/error-logs.ts:58](../../app/actions/error-logs.ts#L58) |
| setErrorLogResolved | **нет** | error_logs | [actions/error-logs.ts:66](../../app/actions/error-logs.ts#L66) |
| clearResolvedErrorLogs | **нет** | error_logs | [actions/error-logs.ts:76](../../app/actions/error-logs.ts#L76) |
| getFavoriteProducts | **нет** | — | [actions/favorites.ts:17](../../app/actions/favorites.ts#L17) |
| getFavoriteIds | `getShopUser` | — | [actions/favorites.ts:29](../../app/actions/favorites.ts#L29) |
| addFavorite | `getShopUser` | user_favorites | [actions/favorites.ts:42](../../app/actions/favorites.ts#L42) |
| removeFavorite | `getShopUser` | user_favorites | [actions/favorites.ts:55](../../app/actions/favorites.ts#L55) |
| getUnavailableFavoriteIds | **нет** | — | [actions/favorites.ts:66](../../app/actions/favorites.ts#L66) |
| mergeFavorites | `getShopUser` | user_favorites | [actions/favorites.ts:79](../../app/actions/favorites.ts#L79) |
| getReviews | `assertPermission('reviews')` | — | [actions/feedback.ts:43](../../app/actions/feedback.ts#L43) |
| getPublicApprovedReviews | **нет** | — | [actions/feedback.ts:63](../../app/actions/feedback.ts#L63) |
| getReviewsStats | `assertPermission('reviews')` | — | [actions/feedback.ts:96](../../app/actions/feedback.ts#L96) |
| createReview | `isRateLimited('feedback-create')` | product_reviews | [actions/feedback.ts:125](../../app/actions/feedback.ts#L125) |
| setReviewStatus | `assertWritePermission('reviews')` | product_reviews | [actions/feedback.ts:166](../../app/actions/feedback.ts#L166) |
| replyToReview | `assertWritePermission('reviews')` | product_reviews | [actions/feedback.ts:176](../../app/actions/feedback.ts#L176) |
| removeReviewPhoto | `assertWritePermission('reviews')` | product_reviews | [actions/feedback.ts:196](../../app/actions/feedback.ts#L196) |
| deleteReview | `assertWritePermission('reviews')` | product_reviews | [actions/feedback.ts:209](../../app/actions/feedback.ts#L209) |
| getQuestions | `assertPermission('reviews')` | — | [actions/feedback.ts:227](../../app/actions/feedback.ts#L227) |
| getPublicAnsweredQuestions | **нет** | — | [actions/feedback.ts:245](../../app/actions/feedback.ts#L245) |
| getQuestionsStats | `assertPermission('reviews')` | — | [actions/feedback.ts:274](../../app/actions/feedback.ts#L274) |
| createQuestion | `isRateLimited('feedback-create')` | product_questions | [actions/feedback.ts:288](../../app/actions/feedback.ts#L288) |
| answerQuestion | `assertWritePermission('reviews')` | product_questions | [actions/feedback.ts:317](../../app/actions/feedback.ts#L317) |
| deleteQuestion | `assertWritePermission('reviews')` | product_questions | [actions/feedback.ts:331](../../app/actions/feedback.ts#L331) |
| getPublicFestive | **нет** | — | [actions/festive.ts:28](../../app/actions/festive.ts#L28) |
| playGame | **нет** | — | [actions/festive.ts:55](../../app/actions/festive.ts#L55) |
| getFestiveAdmin | `assertPermission('modal_ads')` | — | [actions/festive.ts:72](../../app/actions/festive.ts#L72) |
| saveEffects | `assertWritePermission('modal_ads')` | — | [actions/festive.ts:97](../../app/actions/festive.ts#L97) |
| saveGame | `assertWritePermission('modal_ads')` | — | [actions/festive.ts:110](../../app/actions/festive.ts#L110) |
| getGroups | `assertPermission('groups')`, `assertPermission('products')` | — | [actions/groups.ts:30](../../app/actions/groups.ts#L30) |
| getSiteGroups | `assertPermission('groups')`, `assertPermission('products')` | — | [actions/groups.ts:47](../../app/actions/groups.ts#L47) |
| getMarketplaceCategories | `assertPermission('groups')`, `assertPermission('products')` | — | [actions/groups.ts:52](../../app/actions/groups.ts#L52) |
| createGroup | `assertWritePermission('groups')` | product_groups | [actions/groups.ts:108](../../app/actions/groups.ts#L108) |
| updateGroup | `assertWritePermission('groups')` | product_groups | [actions/groups.ts:129](../../app/actions/groups.ts#L129) |
| deleteGroup | `assertWritePermission('groups')` | product_group_items, product_groups | [actions/groups.ts:174](../../app/actions/groups.ts#L174) |
| toggleGroupActive | `assertWritePermission('groups')` | product_groups | [actions/groups.ts:211](../../app/actions/groups.ts#L211) |
| getImportTasks | `assertPermission('import')` | — | [actions/import.ts:32](../../app/actions/import.ts#L32) |
| deleteImportTask | `assertWritePermission('import')` | import_tasks | [actions/import.ts:41](../../app/actions/import.ts#L41) |
| runImport | `assertWritePermission('import')` | import_tasks, products | [actions/import.ts:113](../../app/actions/import.ts#L113) |
| getIpBansAdmin | **нет** | — | [actions/ip-bans.ts:25](../../app/actions/ip-bans.ts#L25) |
| addIpBanAction | **нет** | — | [actions/ip-bans.ts:32](../../app/actions/ip-bans.ts#L32) |
| removeIpBanAction | **нет** | — | [actions/ip-bans.ts:57](../../app/actions/ip-bans.ts#L57) |
| saveIpBanSettingsAction | **нет** | — | [actions/ip-bans.ts:74](../../app/actions/ip-bans.ts#L74) |
| setLocale | `isRateLimited('set-locale')` | locale_by_ip | [actions/locale.ts:18](../../app/actions/locale.ts#L18) |
| getLocaleForCurrentIp | **нет** | — | [actions/locale.ts:54](../../app/actions/locale.ts#L54) |
| getMedia | `assertPermission('products')` | — | [actions/media.ts:11](../../app/actions/media.ts#L11) |
| updateMediaAlt | `assertWritePermission('products')` | media_library | [actions/media.ts:17](../../app/actions/media.ts#L17) |
| deleteMedia | `assertWritePermission('products')` | media_library | [actions/media.ts:32](../../app/actions/media.ts#L32) |
| backfillMediaAction | `assertWritePermission('products')` | — | [actions/media.ts:51](../../app/actions/media.ts#L51) |
| getModalAds | `assertPermission('modal_ads')` | — | [actions/modal-ads.ts:147](../../app/actions/modal-ads.ts#L147) |
| createModalAd | `assertWritePermission('modal_ads')` | modal_ads | [actions/modal-ads.ts:177](../../app/actions/modal-ads.ts#L177) |
| updateModalAd | `assertWritePermission('modal_ads')` | modal_ads | [actions/modal-ads.ts:191](../../app/actions/modal-ads.ts#L191) |
| toggleModalAdActive | `assertWritePermission('modal_ads')` | modal_ads | [actions/modal-ads.ts:210](../../app/actions/modal-ads.ts#L210) |
| deleteModalAd | `assertWritePermission('modal_ads')` | modal_ads | [actions/modal-ads.ts:224](../../app/actions/modal-ads.ts#L224) |
| resetModalAdStats | `assertWritePermission('modal_ads')` | modal_ads | [actions/modal-ads.ts:236](../../app/actions/modal-ads.ts#L236) |
| getActiveModalAds | **нет** | — | [actions/modal-ads.ts:275](../../app/actions/modal-ads.ts#L275) |
| trackModalAdEvent | `isRateLimited('modal-ad-track')` | modal_ads | [actions/modal-ads.ts:312](../../app/actions/modal-ads.ts#L312) |
| sendTestTelegram | `assertWritePermission('settings')`, `isRateLimited('telegram-test')` | — | [actions/notifications.ts:28](../../app/actions/notifications.ts#L28) |
| getTelegramSetup | `assertPermission('settings')` | — | [actions/notifications.ts:67](../../app/actions/notifications.ts#L67) |
| connectTelegramBot | `assertWritePermission('settings')`, `isRateLimited('telegram-connect')` | — | [actions/notifications.ts:75](../../app/actions/notifications.ts#L75) |
| searchCities | `isRateLimited('np-search')` | — | [actions/nova-poshta.ts:54](../../app/actions/nova-poshta.ts#L54) |
| loadNovaPoshtaSender | `assertWritePermission('delivery')` | delivery_methods | [actions/nova-poshta.ts:76](../../app/actions/nova-poshta.ts#L76) |
| searchWarehouses | `isRateLimited('np-search')` | — | [actions/nova-poshta.ts:117](../../app/actions/nova-poshta.ts#L117) |
| listOrders | `assertPermission('orders')` | — | [actions/orders.ts:38](../../app/actions/orders.ts#L38) |
| getOrderStats | `assertPermission('orders')` | — | [actions/orders.ts:130](../../app/actions/orders.ts#L130) |
| getOrder | `assertPermission('orders')` | — | [actions/orders.ts:143](../../app/actions/orders.ts#L143) |
| searchProductsForOrder | `assertPermission('orders')` | — | [actions/orders.ts:180](../../app/actions/orders.ts#L180) |
| getOpsQueue | `assertPermission('dashboard')` | — | [actions/orders.ts:253](../../app/actions/orders.ts#L253) |
| bulkUpdateOrderStatus | `assertWritePermission('orders')`, `getAdminUser` | — | [actions/orders.ts:309](../../app/actions/orders.ts#L309) |
| refundOrder | `assertWritePermission('orders')`, `assertWritePermission('payments')`, `isRateLimited('order-refund')` | — | [actions/orders.ts:338](../../app/actions/orders.ts#L338) |
| createOrder | `assertWritePermission('orders')`, `assertWritePermission('payments')` | order_history, order_items, orders | [actions/orders.ts:369](../../app/actions/orders.ts#L369) |
| updateOrderStatus | `assertWritePermission('orders')`, `getAdminUser` | orders | [actions/orders.ts:611](../../app/actions/orders.ts#L611) |
| updateOrderPayment | `assertWritePermission('orders')`, `assertWritePermission('payments')`, `getAdminUser` | orders, payments | [actions/orders.ts:763](../../app/actions/orders.ts#L763) |
| updateOrderDelivery | `assertWritePermission('orders')`, `getAdminUser` | orders | [actions/orders.ts:905](../../app/actions/orders.ts#L905) |
| updateOrderNote | `assertWritePermission('orders')` | orders | [actions/orders.ts:995](../../app/actions/orders.ts#L995) |
| getPages | `assertPermission('pages')` | — | [actions/pages.ts:50](../../app/actions/pages.ts#L50) |
| getPageById | `assertPermission('pages')` | — | [actions/pages.ts:68](../../app/actions/pages.ts#L68) |
| getPublicPublishedPages | **нет** | — | [actions/pages.ts:76](../../app/actions/pages.ts#L76) |
| getPublicPublishedPageById | **нет** | — | [actions/pages.ts:96](../../app/actions/pages.ts#L96) |
| createPage | `assertWritePermission('pages')` | pages | [actions/pages.ts:146](../../app/actions/pages.ts#L146) |
| updatePage | `assertPermission('pages')`, `assertWritePermission('pages')` | pages | [actions/pages.ts:179](../../app/actions/pages.ts#L179) |
| togglePageStatus | `assertWritePermission('pages')` | pages | [actions/pages.ts:224](../../app/actions/pages.ts#L224) |
| deletePage | `assertWritePermission('pages')` | pages | [actions/pages.ts:241](../../app/actions/pages.ts#L241) |
| getGateways | `assertPermission('payments')` | — | [actions/payments.ts:45](../../app/actions/payments.ts#L45) |
| updateGateway | `assertWritePermission('payments')` | payment_gateways | [actions/payments.ts:74](../../app/actions/payments.ts#L74) |
| getPayments | `assertPermission('payments')` | — | [actions/payments.ts:183](../../app/actions/payments.ts#L183) |
| getPaymentEvents | `assertPermission('payments')` | — | [actions/payments.ts:217](../../app/actions/payments.ts#L217) |
| createPayment | `assertWritePermission('payments')`, `isRateLimited('payment-create')` | payments | [actions/payments.ts:246](../../app/actions/payments.ts#L246) |
| refreshPaymentStatus | `assertWritePermission('payments')`, `isRateLimited('payment-status')` | — | [actions/payments.ts:363](../../app/actions/payments.ts#L363) |
| refundPayment | `assertWritePermission('payments')`, `isRateLimited('refund-payment')` | — | [actions/payments.ts:549](../../app/actions/payments.ts#L549) |
| resolvePendingRefund | `assertWritePermission('payments')` | — | [actions/payments.ts:579](../../app/actions/payments.ts#L579) |
| markPaymentPaid | `assertWritePermission('payments')` | — | [actions/payments.ts:870](../../app/actions/payments.ts#L870) |
| getProducts | `assertPermission('products')` | — | [actions/products.ts:57](../../app/actions/products.ts#L57) |
| getProduct | `assertPermission('products')` | — | [actions/products.ts:134](../../app/actions/products.ts#L134) |
| createProduct | `assertWritePermission('products')` | products | [actions/products.ts:557](../../app/actions/products.ts#L557) |
| updateProduct | `assertWritePermission('products')` | products | [actions/products.ts:601](../../app/actions/products.ts#L601) |
| softDeleteProducts | `assertWritePermission('products')` | products | [actions/products.ts:673](../../app/actions/products.ts#L673) |
| setProductsVisibility | `assertWritePermission('products')` | products | [actions/products.ts:693](../../app/actions/products.ts#L693) |
| bulkSetProductCharacteristics | `assertWritePermission('products')` | product_characteristics, products | [actions/products.ts:712](../../app/actions/products.ts#L712) |
| duplicateProduct | `assertPermission('products')`, `assertWritePermission('products')` | products | [actions/products.ts:778](../../app/actions/products.ts#L778) |
| getTrashedProducts | `assertPermission('trash')` | — | [actions/products.ts:867](../../app/actions/products.ts#L867) |
| restoreProducts | `assertWritePermission('trash')` | products | [actions/products.ts:876](../../app/actions/products.ts#L876) |
| permanentlyDeleteProducts | `assertWritePermission('trash')` | — | [actions/products.ts:906](../../app/actions/products.ts#L906) |
| getLowStockProducts | `assertPermission('dashboard')` | — | [actions/products.ts:922](../../app/actions/products.ts#L922) |
| emptyTrash | `assertWritePermission('trash')` | — | [actions/products.ts:949](../../app/actions/products.ts#L949) |
| updateProductPrice | `assertWritePermission('products')` | products | [actions/products.ts:986](../../app/actions/products.ts#L986) |
| updateProductStock | `assertWritePermission('products')` | products | [actions/products.ts:1011](../../app/actions/products.ts#L1011) |
| bulkSetProductPrice | `assertWritePermission('products')` | products | [actions/products.ts:1073](../../app/actions/products.ts#L1073) |
| bulkSetProductDiscount | `assertWritePermission('products')` | products | [actions/products.ts:1107](../../app/actions/products.ts#L1107) |
| bulkAdjustProductStock | `assertWritePermission('products')` | products | [actions/products.ts:1151](../../app/actions/products.ts#L1151) |
| bulkSetProductCategory | `assertWritePermission('products')` | product_category | [actions/products.ts:1218](../../app/actions/products.ts#L1218) |
| getStockMovements | `assertPermission('products')` | — | [actions/products.ts:1239](../../app/actions/products.ts#L1239) |
| startPromImport | `assertWritePermission('import')`, `isRateLimited('prom-import-start')` | import_tasks | [actions/prom-import.ts:93](../../app/actions/prom-import.ts#L93) |
| continuePromImport | `assertWritePermission('import')` | — | [actions/prom-import.ts:602](../../app/actions/prom-import.ts#L602) |
| getUnfinishedPromImports | `assertPermission('import')` | — | [actions/prom-import.ts:1117](../../app/actions/prom-import.ts#L1117) |
| triggerPromSync | `assertWritePermission('products')`, `isRateLimited('prom-sync-manual')` | — | [actions/prom.ts:13](../../app/actions/prom.ts#L13) |
| generatePromoCode | `assertWritePermission('promotions')` | — | [actions/promotions.ts:191](../../app/actions/promotions.ts#L191) |
| getPromotions | `assertPermission('promotions')` | — | [actions/promotions.ts:199](../../app/actions/promotions.ts#L199) |
| getPromotionsCount | `assertPermission('promotions')` | — | [actions/promotions.ts:228](../../app/actions/promotions.ts#L228) |
| getPromotionById | `assertPermission('promotions')` | — | [actions/promotions.ts:234](../../app/actions/promotions.ts#L234) |
| getTargetOptions | `assertPermission('promotions')` | — | [actions/promotions.ts:246](../../app/actions/promotions.ts#L246) |
| searchTargetProducts | `assertPermission('promotions')` | — | [actions/promotions.ts:270](../../app/actions/promotions.ts#L270) |
| createPromotion | `assertWritePermission('promotions')` | promotions | [actions/promotions.ts:309](../../app/actions/promotions.ts#L309) |
| updatePromotion | `assertWritePermission('promotions')` | promotions | [actions/promotions.ts:333](../../app/actions/promotions.ts#L333) |
| togglePromotionActive | `assertWritePermission('promotions')` | promotions | [actions/promotions.ts:364](../../app/actions/promotions.ts#L364) |
| deletePromotion | `assertWritePermission('promotions')` | promotions | [actions/promotions.ts:379](../../app/actions/promotions.ts#L379) |
| evaluatePromoCode | `isRateLimited('promo-eval')` | — | [actions/promotions.ts:502](../../app/actions/promotions.ts#L502) |
| validatePromoCode | `isRateLimited('promo-eval')` | — | [actions/promotions.ts:559](../../app/actions/promotions.ts#L559) |
| findBestAutomaticDiscount | **нет** | — | [actions/promotions.ts:574](../../app/actions/promotions.ts#L574) |
| previewAutomaticDiscount | `isRateLimited('promo-preview')` | — | [actions/promotions.ts:616](../../app/actions/promotions.ts#L616) |
| getRecentlyViewedProducts | **нет** | — | [actions/recently-viewed.ts:11](../../app/actions/recently-viewed.ts#L11) |
| requestStockAlert | `isRateLimited('stock-alert')` | stock_alerts | [actions/reminders.ts:16](../../app/actions/reminders.ts#L16) |
| unsubscribe | **нет** | — | [actions/reminders.ts:51](../../app/actions/reminders.ts#L51) |
| startRozetkaImport | `assertWritePermission('import')`, `isRateLimited('rozetka-import-start')` | import_tasks | [actions/rozetka-import.ts:71](../../app/actions/rozetka-import.ts#L71) |
| continueRozetkaImport | `assertWritePermission('import')` | — | [actions/rozetka-import.ts:215](../../app/actions/rozetka-import.ts#L215) |
| getUnfinishedRozetkaImports | `assertPermission('import')` | — | [actions/rozetka-import.ts:489](../../app/actions/rozetka-import.ts#L489) |
| getStoreSettings | `assertPermission('settings')` | — | [actions/settings-store.ts:62](../../app/actions/settings-store.ts#L62) |
| getPublicStoreSettings | **нет** | — | [actions/settings-store.ts:74](../../app/actions/settings-store.ts#L74) |
| updateStoreSettings | `assertWritePermission('settings')` | — | [actions/settings-store.ts:292](../../app/actions/settings-store.ts#L292) |
| clearSiteCache | `assertWritePermission('settings')` | — | [actions/settings-store.ts:362](../../app/actions/settings-store.ts#L362) |
| getGoogleAuthEnabled | **нет** | — | [actions/settings-store.ts:384](../../app/actions/settings-store.ts#L384) |
| sendTestEmail | `assertWritePermission('settings')` | — | [actions/settings-store.ts:396](../../app/actions/settings-store.ts#L396) |
| getDeliveryMethods | `assertPermission('delivery')` | — | [actions/settings.ts:51](../../app/actions/settings.ts#L51) |
| updateDeliveryMethod | `assertWritePermission('delivery')` | delivery_methods | [actions/settings.ts:73](../../app/actions/settings.ts#L73) |
| npSearchCities | `assertPermission('delivery')` | — | [actions/settings.ts:151](../../app/actions/settings.ts#L151) |
| npSearchWarehouses | `assertPermission('delivery')` | — | [actions/settings.ts:171](../../app/actions/settings.ts#L171) |
| getPaymentMethods | `assertPermission('payments')` | — | [actions/settings.ts:205](../../app/actions/settings.ts#L205) |
| updatePaymentMethod | `assertWritePermission('payments')` | payment_methods | [actions/settings.ts:220](../../app/actions/settings.ts#L220) |
| isSetupNeeded | **нет** | — | [actions/setup.ts:71](../../app/actions/setup.ts#L71) |
| runSetup | `authorizeSetupToken` | delivery_methods, store_settings, user | [actions/setup.ts:126](../../app/actions/setup.ts#L126) |
| checkPhoneAvailable | `isRateLimited('phone-available')` | — | [actions/shop-auth.ts:71](../../app/actions/shop-auth.ts#L71) |
| finalizeCustomerRole | `getShopUser` | user | [actions/shop-auth.ts:88](../../app/actions/shop-auth.ts#L88) |
| sendEmailVerification | `getShopUser`, `isRateLimited('email-verify-req')` | user, verification | [actions/shop-auth.ts:112](../../app/actions/shop-auth.ts#L112) |
| confirmEmailVerification | `getShopUser`, `isRateLimited('email-verify-confirm')` | user, verification | [actions/shop-auth.ts:159](../../app/actions/shop-auth.ts#L159) |
| saveCustomerPhone | `getShopUser` | user | [actions/shop-auth.ts:196](../../app/actions/shop-auth.ts#L196) |
| updateCustomerProfile | `getShopUser` | user | [actions/shop-auth.ts:214](../../app/actions/shop-auth.ts#L214) |
| getEmailChangeAvailability | `getShopUser` | — | [actions/shop-auth.ts:234](../../app/actions/shop-auth.ts#L234) |
| requestOldEmailChangeCode | `getShopUser`, `isRateLimited('email-change-old-req')` | verification | [actions/shop-auth.ts:249](../../app/actions/shop-auth.ts#L249) |
| requestEmailChange | `getShopUser`, `isRateLimited('email-change-req')` | verification | [actions/shop-auth.ts:291](../../app/actions/shop-auth.ts#L291) |
| confirmEmailChange | `getShopUser`, `isRateLimited('email-change-confirm')` | user, verification | [actions/shop-auth.ts:387](../../app/actions/shop-auth.ts#L387) |
| getProfileSecurity | `getShopUser` | — | [actions/shop-auth.ts:471](../../app/actions/shop-auth.ts#L471) |
| requestPasswordChange | `getShopUser`, `isRateLimited('password-change-req')` | verification | [actions/shop-auth.ts:485](../../app/actions/shop-auth.ts#L485) |
| confirmPasswordChange | `getShopUser`, `isRateLimited('password-change-confirm')` | account, verification | [actions/shop-auth.ts:546](../../app/actions/shop-auth.ts#L546) |
| createStorefrontOrder | `getShopUser`, `isRateLimited('checkout')`, `isRateLimited('checkout-hourly')` | order_history, order_items, orders, payments | [actions/shop.ts:399](../../app/actions/shop.ts#L399) |
| createOneClickOrder | `getShopUser`, `isRateLimited('one-click')`, `isRateLimited('one-click-hourly')` | order_history, order_items, orders | [actions/shop.ts:1023](../../app/actions/shop.ts#L1023) |
| getOrderNumberByGuestToken | **нет** | — | [actions/shop.ts:1341](../../app/actions/shop.ts#L1341) |
| getOrderByNumber | `canAccessGuestOrder`, `getShopUser`, `isRateLimited('order-lookup')` | — | [actions/shop.ts:1351](../../app/actions/shop.ts#L1351) |
| checkOrderPaymentStatus | `canAccessGuestOrder`, `getShopUser`, `isRateLimited('payment-status')` | — | [actions/shop.ts:1369](../../app/actions/shop.ts#L1369) |
| getMyOrders | `getShopUser` | — | [actions/shop.ts:1470](../../app/actions/shop.ts#L1470) |
| getMyOrderSummary | `getShopUser` | — | [actions/shop.ts:1523](../../app/actions/shop.ts#L1523) |
| getMyOrderDetail | `getShopUser` | — | [actions/shop.ts:1540](../../app/actions/shop.ts#L1540) |
| submitReview | `getShopUser`, `isRateLimited` | product_reviews | [actions/shop.ts:1585](../../app/actions/shop.ts#L1585) |
| submitQuestion | `getShopUser`, `isRateLimited` | product_questions | [actions/shop.ts:1629](../../app/actions/shop.ts#L1629) |
| getStaffTwoFactorState | `getAdminUser` | — | [actions/staff-2fa.ts:84](../../app/actions/staff-2fa.ts#L84) |
| beginStaffTwoFactor | `getAdminUser`, `staffTwoFactorSatisfied` | user | [actions/staff-2fa.ts:130](../../app/actions/staff-2fa.ts#L130) |
| confirmStaffTwoFactor | `getAdminUser`, `isRateLimited('staff-2fa')` | user | [actions/staff-2fa.ts:174](../../app/actions/staff-2fa.ts#L174) |
| disableStaffTwoFactor | `getAdminUser`, `isRateLimited('staff-2fa')` | user | [actions/staff-2fa.ts:207](../../app/actions/staff-2fa.ts#L207) |
| verifyStaffTwoFactorLogin | `getAdminUser`, `isRateLimited('staff-2fa')` | — | [actions/staff-2fa.ts:237](../../app/actions/staff-2fa.ts#L237) |
| clearStaffTwoFactorCookie | **нет** | — | [actions/staff-2fa.ts:259](../../app/actions/staff-2fa.ts#L259) |
| currentUserRequiresTwoFactor | `getAdminUser` | — | [actions/staff-2fa.ts:264](../../app/actions/staff-2fa.ts#L264) |
| regenerateRecoveryCodes | `getAdminUser`, `isRateLimited('staff-2fa')`, `staffTwoFactorSatisfied` | user | [actions/staff-2fa.ts:279](../../app/actions/staff-2fa.ts#L279) |
| setStaffTwoFactorRequired | **нет** | store_settings | [actions/staff-2fa.ts:304](../../app/actions/staff-2fa.ts#L304) |
| testStorageConnection | `assertWritePermission('settings')` | — | [actions/storage.ts:24](../../app/actions/storage.ts#L24) |
| getLocalPhotosInfo | `assertWritePermission('settings')` | — | [actions/storage.ts:36](../../app/actions/storage.ts#L36) |
| migrateLocalPhotosToS3 | `assertWritePermission('settings')` | — | [actions/storage.ts:59](../../app/actions/storage.ts#L59) |
| getUnusedLocalPhotosInfo | `assertWritePermission('settings')` | — | [actions/storage.ts:190](../../app/actions/storage.ts#L190) |
| deleteUnusedLocalPhotos | `assertWritePermission('settings')` | — | [actions/storage.ts:211](../../app/actions/storage.ts#L211) |
| triggerSelfUpdate | `isRateLimited('system-update')` | — | [actions/system-update.ts:22](../../app/actions/system-update.ts#L22) |
| getDefaultTtnPayer | `assertPermission('orders')` | — | [actions/ttn.ts:81](../../app/actions/ttn.ts#L81) |
| createTtnForOrder | `assertWritePermission('orders')`, `isRateLimited('ttn-create')` | orders, ttn_attempts | [actions/ttn.ts:88](../../app/actions/ttn.ts#L88) |
| printTtnForOrder | `assertPermission('orders')`, `isRateLimited('ttn-print')` | — | [actions/ttn.ts:531](../../app/actions/ttn.ts#L531) |
| listUsers | `getAdminUser`, `staffTwoFactorSatisfied` | — | [actions/users.ts:25](../../app/actions/users.ts#L25) |
| createUser | `getAdminUser`, `staffTwoFactorSatisfied` | user | [actions/users.ts:61](../../app/actions/users.ts#L61) |
| updateUserRole | `getAdminUser`, `staffTwoFactorSatisfied` | user | [actions/users.ts:121](../../app/actions/users.ts#L121) |
| setUserActive | `getAdminUser`, `staffTwoFactorSatisfied` | session, user | [actions/users.ts:144](../../app/actions/users.ts#L144) |
| deleteUser | `getAdminUser`, `staffTwoFactorSatisfied` | account, session, user, user_addresses, user_favorites | [actions/users.ts:178](../../app/actions/users.ts#L178) |
| listRoles | `getAdminUser`, `staffTwoFactorSatisfied` | — | [actions/users.ts:224](../../app/actions/users.ts#L224) |
| saveRole | `getAdminUser`, `staffTwoFactorSatisfied` | roles | [actions/users.ts:233](../../app/actions/users.ts#L233) |
| deleteRole | `getAdminUser`, `staffTwoFactorSatisfied` | roles | [actions/users.ts:299](../../app/actions/users.ts#L299) |
| getPublicWheel | **нет** | — | [actions/wheel.ts:20](../../app/actions/wheel.ts#L20) |
| spinWheel | **нет** | — | [actions/wheel.ts:41](../../app/actions/wheel.ts#L41) |
| getWheelAdmin | `assertPermission('modal_ads')` | — | [actions/wheel.ts:52](../../app/actions/wheel.ts#L52) |
| saveWheel | `assertWritePermission('modal_ads')` | discount_wheel | [actions/wheel.ts:66](../../app/actions/wheel.ts#L66) |

## Переменные окружения

| Имя | В .env.example | Где читается |
|---|---|---|
| `APP_ENCRYPTION_KEY` | да | [lib/secrets.ts](../../lib/secrets.ts), [scripts/encrypt-secrets.mjs](../../scripts/encrypt-secrets.mjs) |
| `APP_URL` | да | [api/csrf.ts](../../lib/api/csrf.ts), [lib/auth.ts](../../lib/auth.ts) |
| `BACKUP_DIR` | да | [shop/db-backup.ts](../../lib/shop/db-backup.ts), [scripts/db-restore-backup.mjs](../../scripts/db-restore-backup.mjs), [scripts/db-setup.mjs](../../scripts/db-setup.mjs) |
| `BACKUP_ENCRYPTION_KEY` | да | [scripts/db-restore-backup.mjs](../../scripts/db-restore-backup.mjs) |
| `BACKUP_ENCRYPTION_KEY_ID` | да | [scripts/db-restore-backup.mjs](../../scripts/db-restore-backup.mjs) |
| `BACKUP_S3_BUCKET` | да | [lib/storage.ts](../../lib/storage.ts) |
| `BETTER_AUTH_SECRET` | да | [actions/staff-2fa.ts](../../app/actions/staff-2fa.ts), [lib/auth.ts](../../lib/auth.ts), [reminders/optout.ts](../../lib/reminders/optout.ts), [lib/secrets.ts](../../lib/secrets.ts) и ещё 4 |
| `BETTER_AUTH_URL` | да | [api/csrf.ts](../../lib/api/csrf.ts), [lib/auth.ts](../../lib/auth.ts), [lib/notifications.ts](../../lib/notifications.ts), [lib/secure-cookies.ts](../../lib/secure-cookies.ts) и ещё 2 |
| `BLOB_READ_WRITE_TOKEN` | да | [upload/route.ts](../../app/api/admin/upload/route.ts), [lib/storage.ts](../../lib/storage.ts), [scripts/db-restore-backup.mjs](../../scripts/db-restore-backup.mjs) |
| `CI` | **нет** | [next.config.mjs](../../next.config.mjs), [playwright.config.ts](../../playwright.config.ts) |
| `CRON_SECRET` | да | [actions/cron.ts](../../app/actions/cron.ts), [analytics-retention/route.ts](../../app/api/cron/analytics-retention/route.ts), [anomaly-alert/route.ts](../../app/api/cron/anomaly-alert/route.ts), [bot-report/route.ts](../../app/api/cron/bot-report/route.ts) и ещё 10 |
| `DATABASE_URL` | да | [db/config.ts](../../lib/db/config.ts), [scripts/db-restore-backup.mjs](../../scripts/db-restore-backup.mjs), [scripts/db-restore.mjs](../../scripts/db-restore.mjs), [scripts/db-setup.mjs](../../scripts/db-setup.mjs) и ещё 10 |
| `DB_POOL_CONNECT_MS` | да | [db/index.ts](../../lib/db/index.ts) |
| `DB_POOL_IDLE_MS` | да | [db/index.ts](../../lib/db/index.ts) |
| `DB_POOL_MAX` | да | [db/index.ts](../../lib/db/index.ts) |
| `DB_POOL_MAX_USES` | да | [db/index.ts](../../lib/db/index.ts) |
| `DB_SSL_CA` | да | [db/config.ts](../../lib/db/config.ts) |
| `DISABLE_SESSION_BINDING` | да | [lib/session.ts](../../lib/session.ts) |
| `DKIM_PRIVATE_KEY` | да | [lib/mailer.ts](../../lib/mailer.ts) |
| `E2E_ADMIN_EMAIL` | **нет** | [scripts/e2e-bootstrap.mjs](../../scripts/e2e-bootstrap.mjs) |
| `E2E_ADMIN_NAME` | **нет** | [scripts/e2e-bootstrap.mjs](../../scripts/e2e-bootstrap.mjs) |
| `E2E_ADMIN_PASSWORD` | **нет** | [scripts/e2e-bootstrap.mjs](../../scripts/e2e-bootstrap.mjs) |
| `E2E_PORT` | **нет** | [playwright.config.ts](../../playwright.config.ts) |
| `GOOGLE_CLIENT_ID` | да | [actions/settings-store.ts](../../app/actions/settings-store.ts), [lib/auth.ts](../../lib/auth.ts) |
| `GOOGLE_CLIENT_SECRET` | да | [actions/settings-store.ts](../../app/actions/settings-store.ts), [lib/auth.ts](../../lib/auth.ts) |
| `LIVE_SHOP_URL` | **нет** | [scripts/live-engine-check.mjs](../../scripts/live-engine-check.mjs) |
| `NEXT_PUBLIC_SITE_URL` | да | [actions/shop.ts](../../app/actions/shop.ts), [lib/notifications.ts](../../lib/notifications.ts), [lib/seo.ts](../../lib/seo.ts) |
| `NEXT_RUNTIME` | **нет** | [instrumentation.ts](../../instrumentation.ts) |
| `NODE_ENV` | **нет** | [actions/staff-2fa.ts](../../app/actions/staff-2fa.ts), [app/layout.tsx](../../app/layout.tsx), [setup/page.tsx](../../app/setup/page.tsx), [lib/auth.ts](../../lib/auth.ts) и ещё 4 |
| `NOVA_POSHTA_API_KEY` | да | [actions/nova-poshta.ts](../../app/actions/nova-poshta.ts), [actions/settings.ts](../../app/actions/settings.ts), [actions/ttn.ts](../../app/actions/ttn.ts), [admin/page.tsx](../../app/admin/page.tsx) и ещё 2 |
| `PGSSLROOTCERT` | **нет** | [db/config.ts](../../lib/db/config.ts) |
| `PLAYWRIGHT_BASE_URL` | **нет** | [playwright.config.ts](../../playwright.config.ts) |
| `PORT` | да | [actions/cron.ts](../../app/actions/cron.ts), [cron/scheduler.ts](../../lib/cron/scheduler.ts), [prom/scheduler.ts](../../lib/prom/scheduler.ts), [server.js](../../server.js) |
| `PROMO_POPUP_ENABLED` | да | [(shop)/layout.tsx](../../app/%28shop%29/layout.tsx) |
| `SETUP_TOKEN` | да | [lib/setup-token.ts](../../lib/setup-token.ts) |
| `SMTP_PASSWORD` | да | [lib/mailer.ts](../../lib/mailer.ts) |
| `TRUSTED_PROXIES` | да | [api/rate-limit.ts](../../lib/api/rate-limit.ts), [lib/auth.ts](../../lib/auth.ts) |
| `UPDATER_SECRET` | да | [actions/system-update.ts](../../app/actions/system-update.ts), [updates/page.tsx](../../app/admin/updates/page.tsx) |
| `UPDATER_URL` | да | [actions/system-update.ts](../../app/actions/system-update.ts), [updates/page.tsx](../../app/admin/updates/page.tsx) |
| `UPLOADS_DIR` | да | [[...path]/serve-local.ts](../../app/uploads/%5B...path%5D/serve-local.ts) |
| `UPSTASH_REDIS_REST_TOKEN` | да | [api/rate-limit.ts](../../lib/api/rate-limit.ts) |
| `UPSTASH_REDIS_REST_URL` | да | [api/rate-limit.ts](../../lib/api/rate-limit.ts) |
| `V0_RUNTIME_URL` | **нет** | [actions/shop.ts](../../app/actions/shop.ts), [api/csrf.ts](../../lib/api/csrf.ts), [lib/auth.ts](../../lib/auth.ts) |
| `VERCEL` | **нет** | [db-backup/route.ts](../../app/api/cron/db-backup/route.ts), [[...path]/route.ts](../../app/uploads/%5B...path%5D/route.ts), [api/csrf.ts](../../lib/api/csrf.ts), [api/rate-limit.ts](../../lib/api/rate-limit.ts) и ещё 8 |
| `VERCEL_BRANCH_URL` | **нет** | [api/csrf.ts](../../lib/api/csrf.ts), [lib/auth.ts](../../lib/auth.ts) |
| `VERCEL_PROJECT_PRODUCTION_URL` | **нет** | [actions/shop.ts](../../app/actions/shop.ts), [api/csrf.ts](../../lib/api/csrf.ts), [lib/auth.ts](../../lib/auth.ts), [lib/notifications.ts](../../lib/notifications.ts) |
| `VERCEL_URL` | **нет** | [actions/shop.ts](../../app/actions/shop.ts), [api/csrf.ts](../../lib/api/csrf.ts), [lib/auth.ts](../../lib/auth.ts), [lib/seo.ts](../../lib/seo.ts) |
| `VITEST` | **нет** | [cron/scheduler.ts](../../lib/cron/scheduler.ts), [prom/scheduler.ts](../../lib/prom/scheduler.ts) |
