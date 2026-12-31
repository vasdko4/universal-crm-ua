# Маршруты и серверные действия

<!-- Сгенерировано: pnpm map. Не править руками. -->

Колонка «Проверки» показывает проверки, найденные в самом обработчике и в помощниках того же файла. «**нет**» не означает уязвимость: страница может быть публичной, а проверка может стоять в layout или глубже. Это список мест для просмотра глазами.

## HTTP API

| Метод | URL | Проверки | Пишет | Код |
|---|---|---|---|---|
| GET | /api/admin/np-label | `getAdminUserWithPermission('orders')`, `isRateLimited('admin-np-label')` | — | [np-label/route.ts:15](../../app/api/admin/np-label/route.ts#L15) |
| GET | /api/admin/products/export | `getAdminUserWithPermission('products')`, `isRateLimited('admin-products-export')` | — | [export/route.ts:9](../../app/api/admin/products/export/route.ts#L9) |
| DELETE | /api/admin/upload | `csrfCheck`, `getAdminUser`, `isRateLimited('admin-upload')`, `staffTwoFactorSatisfied` | — | [upload/route.ts:135](../../app/api/admin/upload/route.ts#L135) |
| POST | /api/admin/upload | `csrfCheck`, `getAdminUser`, `isRateLimited('admin-upload')`, `staffTwoFactorSatisfied` | media_library | [upload/route.ts:25](../../app/api/admin/upload/route.ts#L25) |
| GET | /api/articles | **нет** | — | [articles/route.ts:9](../../app/api/articles/route.ts#L9) |
| POST | /api/articles | `csrfCheck`, `getAdminUserWithWritePermission('articles')` | articles | [articles/route.ts:48](../../app/api/articles/route.ts#L48) |
| DELETE | /api/articles/[id] | `csrfCheck`, `getAdminUserWithWritePermission('articles')` | articles | [[id]/route.ts:32](../../app/api/articles/%5Bid%5D/route.ts#L32) |
| GET | /api/articles/[id] | **нет** | — | [[id]/route.ts:6](../../app/api/articles/%5Bid%5D/route.ts#L6) |
| PUT | /api/articles/[id] | `csrfCheck`, `getAdminUserWithWritePermission('articles')` | articles | [[id]/route.ts:15](../../app/api/articles/%5Bid%5D/route.ts#L15) |
| GET | /api/auth/[...all] | **нет** | admin_logs, error_logs | [[...all]/route.ts:5](../../app/api/auth/%5B...all%5D/route.ts#L5) |
| POST | /api/auth/[...all] | **нет** | admin_logs, error_logs | [[...all]/route.ts:10](../../app/api/auth/%5B...all%5D/route.ts#L10) |
| GET | /api/cron/analytics-retention | `authorizeCronRequest` | analytics_events, cron_jobs, error_logs, geo_cache, notification_outbox, rate_limits | [analytics-retention/route.ts:41](../../app/api/cron/analytics-retention/route.ts#L41) |
| GET | /api/cron/anomaly-alert | `authorizeCronRequest` | cron_jobs, error_logs | [anomaly-alert/route.ts:25](../../app/api/cron/anomaly-alert/route.ts#L25) |
| GET | /api/cron/db-backup | `authorizeCronRequest` | cron_jobs, error_logs | [db-backup/route.ts:17](../../app/api/cron/db-backup/route.ts#L17) |
| GET | /api/cron/delivery-sync | `authorizeCronRequest` | cron_jobs, error_logs, notification_outbox, orders | [delivery-sync/route.ts:26](../../app/api/cron/delivery-sync/route.ts#L26) |
| GET | /api/cron/expire-pending | `authorizeCronRequest` | analytics_events, cron_jobs, customers, error_logs, notification_outbox, order_history, orders, payment_events, payments, product_variants, products, promotion_reservations, promotion_usages, promotions, stock_movements | [expire-pending/route.ts:20](../../app/api/cron/expire-pending/route.ts#L20) |
| GET | /api/cron/notification-retry | `authorizeCronRequest` | cron_jobs, error_logs, notification_outbox | [notification-retry/route.ts:18](../../app/api/cron/notification-retry/route.ts#L18) |
| GET | /api/cron/prom-sync | `authorizeCronRequest` | cron_jobs, error_logs, product_characteristics, products, store_settings | [prom-sync/route.ts:21](../../app/api/cron/prom-sync/route.ts#L21) |
| GET | /api/email-image | **нет** | — | [email-image/route.ts:15](../../app/api/email-image/route.ts#L15) |
| GET | /api/health | `isRateLimited('health')` | — | [health/route.ts:14](../../app/api/health/route.ts#L14) |
| GET | /api/media | **нет** | — | [media/route.ts:11](../../app/api/media/route.ts#L11) |
| GET | /api/orders | `getAdminUserWithPermission('orders')` | — | [orders/route.ts:12](../../app/api/orders/route.ts#L12) |
| POST | /api/orders | `csrfCheck`, `getAdminUserWithWritePermission('orders')` | analytics_events, customers, error_logs, order_history, order_items, orders, product_variants, products, promotion_reservations, promotion_usages, promotions, stock_movements | [orders/route.ts:50](../../app/api/orders/route.ts#L50) |
| POST | /api/orders/[id]/message | `csrfCheck`, `getAdminUserWithWritePermission('orders')`, `isRateLimited('order-message')` | error_logs, order_history | [message/route.ts:18](../../app/api/orders/%5Bid%5D/message/route.ts#L18) |
| GET | /api/pages | **нет** | — | [pages/route.ts:8](../../app/api/pages/route.ts#L8) |
| POST | /api/pages | `csrfCheck`, `getAdminUserWithWritePermission('pages')` | pages | [pages/route.ts:38](../../app/api/pages/route.ts#L38) |
| DELETE | /api/pages/[id] | `csrfCheck`, `getAdminUserWithWritePermission('pages')` | pages | [[id]/route.ts:41](../../app/api/pages/%5Bid%5D/route.ts#L41) |
| GET | /api/pages/[id] | **нет** | — | [[id]/route.ts:8](../../app/api/pages/%5Bid%5D/route.ts#L8) |
| PUT | /api/pages/[id] | `csrfCheck`, `getAdminUserWithWritePermission('pages')` | pages | [[id]/route.ts:24](../../app/api/pages/%5Bid%5D/route.ts#L24) |
| GET | /api/payments/liqpay/callback | **нет** | — | [callback/route.ts:14](../../app/api/payments/liqpay/callback/route.ts#L14) |
| POST | /api/payments/liqpay/callback | `isRateLimited('liqpay-webhook-ip')`, `liqpayVerifyCallback` | analytics_events, customers, error_logs, notification_outbox, order_history, orders, payment_events, payments, product_variants, products, promotion_reservations, promotion_usages, promotions, stock_movements | [callback/route.ts:25](../../app/api/payments/liqpay/callback/route.ts#L25) |
| GET | /api/payments/monobank/callback | **нет** | — | [callback/route.ts:15](../../app/api/payments/monobank/callback/route.ts#L15) |
| POST | /api/payments/monobank/callback | `isRateLimited('mono-webhook')`, `isRateLimited('mono-webhook-ip')` | analytics_events, customers, error_logs, notification_outbox, order_history, orders, payment_events, payments, product_variants, products, promotion_reservations, promotion_usages, promotions, stock_movements | [callback/route.ts:26](../../app/api/payments/monobank/callback/route.ts#L26) |
| GET | /api/payments/wayforpay/callback | **нет** | — | [callback/route.ts:16](../../app/api/payments/wayforpay/callback/route.ts#L16) |
| POST | /api/payments/wayforpay/callback | `isRateLimited('wfp-webhook-ip')`, `wayforpayVerifyCallback` | analytics_events, customers, error_logs, notification_outbox, order_history, orders, payment_events, payments, product_variants, products, promotion_reservations, promotion_usages, promotions, stock_movements | [callback/route.ts:41](../../app/api/payments/wayforpay/callback/route.ts#L41) |
| GET | /api/questions | **нет** | — | [questions/route.ts:6](../../app/api/questions/route.ts#L6) |
| POST | /api/questions | `csrfCheck`, `isRateLimited('questions')` | product_questions | [questions/route.ts:25](../../app/api/questions/route.ts#L25) |
| DELETE | /api/questions/[id] | `csrfCheck`, `getAdminUserWithWritePermission('reviews')` | product_questions | [[id]/route.ts:25](../../app/api/questions/%5Bid%5D/route.ts#L25) |
| PATCH | /api/questions/[id] | `csrfCheck`, `getAdminUserWithWritePermission('reviews')` | product_questions | [[id]/route.ts:8](../../app/api/questions/%5Bid%5D/route.ts#L8) |
| GET | /api/reviews | **нет** | — | [reviews/route.ts:6](../../app/api/reviews/route.ts#L6) |
| POST | /api/reviews | `csrfCheck`, `isRateLimited('reviews')` | product_reviews | [reviews/route.ts:25](../../app/api/reviews/route.ts#L25) |
| DELETE | /api/reviews/[id] | `csrfCheck`, `getAdminUserWithWritePermission('reviews')` | product_reviews | [[id]/route.ts:25](../../app/api/reviews/%5Bid%5D/route.ts#L25) |
| PATCH | /api/reviews/[id] | `csrfCheck`, `getAdminUserWithWritePermission('reviews')` | product_reviews | [[id]/route.ts:8](../../app/api/reviews/%5Bid%5D/route.ts#L8) |
| GET | /api/search | `isRateLimited('search')` | — | [search/route.ts:7](../../app/api/search/route.ts#L7) |
| POST | /api/track | `csrfCheck`, `isRateLimited('track')` | analytics_events, geo_cache, products | [track/route.ts:10](../../app/api/track/route.ts#L10) |
| GET | /api/v1/categories | `isRateLimited('v1-categories')` | — | [categories/route.ts:14](../../app/api/v1/categories/route.ts#L14) |
| GET | /api/v1/delivery/nova-poshta/cities | `isRateLimited('v1-np-cities')` | — | [cities/route.ts:16](../../app/api/v1/delivery/nova-poshta/cities/route.ts#L16) |
| GET | /api/v1/delivery/nova-poshta/warehouses | `isRateLimited('v1-np-warehouses')` | — | [warehouses/route.ts:17](../../app/api/v1/delivery/nova-poshta/warehouses/route.ts#L17) |
| GET | /api/v1/me/orders | `getShopUser`, `isRateLimited('api-v1-me-orders')` | — | [orders/route.ts:25](../../app/api/v1/me/orders/route.ts#L25) |
| GET | /api/v1/me/orders/[id] | `getShopUser`, `isRateLimited('api-v1-me-order')` | — | [[id]/route.ts:23](../../app/api/v1/me/orders/%5Bid%5D/route.ts#L23) |
| POST | /api/v1/orders | `csrfCheck`, `isRateLimited` | abandoned_carts, analytics_events, customers, error_logs, notification_outbox, order_history, order_items, orders, payments, product_variants, products, promotion_reservations, promotion_usages, promotions, stock_movements | [orders/route.ts:179](../../app/api/v1/orders/route.ts#L179) |
| GET | /api/v1/orders/[number] | `isRateLimited('api-v1-order-lookup')` | — | [[number]/route.ts:33](../../app/api/v1/orders/%5Bnumber%5D/route.ts#L33) |
| GET | /api/v1/orders/[number]/payment | `isRateLimited('api-v1-order-payment')` | — | [payment/route.ts:35](../../app/api/v1/orders/%5Bnumber%5D/payment/route.ts#L35) |
| POST | /api/v1/orders/lookup | `isRateLimited('api-v1-order-lookup')` | — | [lookup/route.ts:29](../../app/api/v1/orders/lookup/route.ts#L29) |
| POST | /api/v1/orders/one-click | `csrfCheck`, `isRateLimited('api-v1-one-click')` | analytics_events, customers, error_logs, notification_outbox, order_history, order_items, orders, product_variants, products, promotion_reservations, promotion_usages, promotions, stock_movements | [one-click/route.ts:35](../../app/api/v1/orders/one-click/route.ts#L35) |
| GET | /api/v1/products | `isRateLimited('v1-products')` | — | [products/route.ts:25](../../app/api/v1/products/route.ts#L25) |
| GET | /api/v1/products/[slug] | `isRateLimited('v1-product')` | — | [[slug]/route.ts:17](../../app/api/v1/products/%5Bslug%5D/route.ts#L17) |
| GET | /api/v1/products/[slug]/questions | `isRateLimited('api-v1-questions')` | — | [questions/route.ts:44](../../app/api/v1/products/%5Bslug%5D/questions/route.ts#L44) |
| POST | /api/v1/products/[slug]/questions | `csrfCheck`, `isRateLimited('api-v1-questions-post')` | product_questions | [questions/route.ts:90](../../app/api/v1/products/%5Bslug%5D/questions/route.ts#L90) |
| GET | /api/v1/products/[slug]/reviews | `isRateLimited('api-v1-reviews-list')` | — | [reviews/route.ts:62](../../app/api/v1/products/%5Bslug%5D/reviews/route.ts#L62) |
| POST | /api/v1/products/[slug]/reviews | `csrfCheck`, `isRateLimited('api-v1-reviews-submit')` | product_reviews | [reviews/route.ts:105](../../app/api/v1/products/%5Bslug%5D/reviews/route.ts#L105) |
| GET | /api/v1/promotions | `isRateLimited('v1-promotions')` | — | [promotions/route.ts:29](../../app/api/v1/promotions/route.ts#L29) |
| GET | /api/v1/store | `isRateLimited('v1-store')` | — | [store/route.ts:20](../../app/api/v1/store/route.ts#L20) |
| GET | /checkout/return | **нет** | — | [return/route.ts:78](../../app/%28shop%29/checkout/return/route.ts#L78) |
| POST | /checkout/return | **нет** | — | [return/route.ts:73](../../app/%28shop%29/checkout/return/route.ts#L73) |
| GET | /feed/google-merchant.xml | **нет** | — | [google-merchant.xml/route.ts:18](../../app/feed/google-merchant.xml/route.ts#L18) |
| GET | /feed/meta.xml | **нет** | — | [meta.xml/route.ts:9](../../app/feed/meta.xml/route.ts#L9) |
| GET | /feed/tiktok.xml | **нет** | — | [tiktok.xml/route.ts:8](../../app/feed/tiktok.xml/route.ts#L8) |
| GET | /robots.txt | **нет** | — | [app/robots.ts:11](../../app/robots.ts#L11) |
| GET | /sitemap.xml | **нет** | — | [app/sitemap.ts:18](../../app/sitemap.ts#L18) |
| GET | /uploads/[...path] | **нет** | — | [[...path]/route.ts:12](../../app/uploads/%5B...path%5D/route.ts#L12) |

## Страницы

| URL | Проверки | Читает | Код |
|---|---|---|---|
| / | **нет** | categories, order_items, orders, product_category, product_characteristics, product_group_items и ещё 4 | [(shop)/page.tsx:101](../../app/%28shop%29/page.tsx#L101) |
| /[slug] | **нет** | categories, order_items, orders, pages, product_category, product_characteristics и ещё 3 | [[slug]/page.tsx:50](../../app/%28shop%29/%5Bslug%5D/page.tsx#L50) |
| /account | `getShopUser` | order_items, orders, products, promotions | [(protected)/page.tsx:20](../../app/%28shop%29/account/%28protected%29/page.tsx#L20) |
| /account/addresses | **нет** | user_addresses | [addresses/page.tsx:14](../../app/%28shop%29/account/%28protected%29/addresses/page.tsx#L14) |
| /account/favorites | **нет** | — | [favorites/page.tsx:21](../../app/%28shop%29/account/%28protected%29/favorites/page.tsx#L21) |
| /account/forgot-password | **нет** | — | [forgot-password/page.tsx:12](../../app/%28shop%29/account/forgot-password/page.tsx#L12) |
| /account/login | `getShopUser` | store_settings | [login/page.tsx:17](../../app/%28shop%29/account/login/page.tsx#L17) |
| /account/orders | **нет** | order_items, orders, products | [orders/page.tsx:19](../../app/%28shop%29/account/%28protected%29/orders/page.tsx#L19) |
| /account/orders/[id] | **нет** | order_items, orders, products | [[id]/page.tsx:43](../../app/%28shop%29/account/%28protected%29/orders/%5Bid%5D/page.tsx#L43) |
| /account/profile | `getShopUser` | account | [profile/page.tsx:14](../../app/%28shop%29/account/%28protected%29/profile/page.tsx#L14) |
| /account/promocodes | **нет** | orders, promotions | [promocodes/page.tsx:12](../../app/%28shop%29/account/%28protected%29/promocodes/page.tsx#L12) |
| /account/register | `getShopUser` | store_settings | [register/page.tsx:16](../../app/%28shop%29/account/register/page.tsx#L16) |
| /account/verify-email | `getShopUser` | account, error_logs, store_settings, user | [verify-email/page.tsx:11](../../app/%28shop%29/account/%28protected%29/verify-email/page.tsx#L11) |
| /admin | `requirePermission('dashboard')` | analytics_events, delivery_methods, order_items, orders, payment_gateways, payments и ещё 4 | [admin/page.tsx:38](../../app/admin/page.tsx#L38) |
| /admin/[...slug] | **нет** | — | [[...slug]/page.tsx:4](../../app/admin/%5B...slug%5D/page.tsx#L4) |
| /admin/abandoned-carts | `requirePermission('abandoned_carts')` | abandoned_carts | [abandoned-carts/page.tsx:7](../../app/admin/abandoned-carts/page.tsx#L7) |
| /admin/access-denied | `requireAdmin` | — | [access-denied/page.tsx:16](../../app/admin/access-denied/page.tsx#L16) |
| /admin/analytics | **нет** | — | [analytics/page.tsx:6](../../app/admin/analytics/page.tsx#L6) |
| /admin/articles | `requirePermission('articles')` | article_categories, articles | [articles/page.tsx:8](../../app/admin/articles/page.tsx#L8) |
| /admin/bestsellers | **нет** | — | [bestsellers/page.tsx:6](../../app/admin/bestsellers/page.tsx#L6) |
| /admin/categories | `requirePermission('categories')` | categories, product_category | [categories/page.tsx:7](../../app/admin/categories/page.tsx#L7) |
| /admin/cron | `requireOwner('system_cron')` | cron_jobs | [cron/page.tsx:8](../../app/admin/cron/page.tsx#L8) |
| /admin/customers | `requirePermission('customers')` | customer_contacts, customers | [customers/page.tsx:8](../../app/admin/customers/page.tsx#L8) |
| /admin/delivery | `requirePermission('delivery')` | delivery_methods | [delivery/page.tsx:7](../../app/admin/delivery/page.tsx#L7) |
| /admin/error-logs | `requireOwner('logs')` | error_logs | [error-logs/page.tsx:8](../../app/admin/error-logs/page.tsx#L8) |
| /admin/groups | `requirePermission('groups')` | product_group_items, product_groups | [groups/page.tsx:7](../../app/admin/groups/page.tsx#L7) |
| /admin/import | `requirePermission('import')` | import_tasks | [import/page.tsx:8](../../app/admin/import/page.tsx#L8) |
| /admin/logs | `requireOwner('logs')` | admin_logs | [logs/page.tsx:7](../../app/admin/logs/page.tsx#L7) |
| /admin/media | `requirePermission('products')` | media_library | [media/page.tsx:7](../../app/admin/media/page.tsx#L7) |
| /admin/modal-ads | `requirePermission('modal_ads')` | modal_ads | [modal-ads/page.tsx:6](../../app/admin/modal-ads/page.tsx#L6) |
| /admin/orders | `requirePermission('orders')` | orders | [orders/page.tsx:7](../../app/admin/orders/page.tsx#L7) |
| /admin/orders/[id] | `requirePermission('orders')` | order_history, order_items, orders, payments, products, store_settings | [[id]/page.tsx:9](../../app/admin/orders/%5Bid%5D/page.tsx#L9) |
| /admin/orders/new | `requireWritePermission('orders')` | — | [new/page.tsx:6](../../app/admin/orders/new/page.tsx#L6) |
| /admin/pages | `requirePermission('pages')` | pages | [pages/page.tsx:8](../../app/admin/pages/page.tsx#L8) |
| /admin/payments | `requirePermission('payments')` | payment_gateways, payment_methods, payments | [payments/page.tsx:9](../../app/admin/payments/page.tsx#L9) |
| /admin/products | `requirePermission('products')` | categories, product_category, products | [products/page.tsx:17](../../app/admin/products/page.tsx#L17) |
| /admin/products/[id]/edit | `requireWritePermission('products')` | analytics_events, categories, marketplace_categories, order_items, orders, product_category и ещё 7 | [edit/page.tsx:13](../../app/admin/products/%5Bid%5D/edit/page.tsx#L13) |
| /admin/products/new | `requireWritePermission('products')` | categories, marketplace_categories, product_category, product_group_items, product_groups, site_groups | [new/page.tsx:8](../../app/admin/products/new/page.tsx#L8) |
| /admin/promotions | `requirePermission('promotions')` | promotions | [promotions/page.tsx:6](../../app/admin/promotions/page.tsx#L6) |
| /admin/promotions/[id]/edit | `requireWritePermission('promotions')` | product_groups, products, promotions | [edit/page.tsx:8](../../app/admin/promotions/%5Bid%5D/edit/page.tsx#L8) |
| /admin/promotions/new | `requireWritePermission('promotions')` | product_groups, products | [new/page.tsx:5](../../app/admin/promotions/new/page.tsx#L5) |
| /admin/reviews | `requirePermission('reviews')` | product_questions, product_reviews, products | [reviews/page.tsx:13](../../app/admin/reviews/page.tsx#L13) |
| /admin/security | `requireAdmin` | user | [security/page.tsx:8](../../app/admin/security/page.tsx#L8) |
| /admin/settings | `requirePermission('settings')` | store_settings | [settings/page.tsx:7](../../app/admin/settings/page.tsx#L7) |
| /admin/statistics | `getAdminUserWithPermission('settings')`, `requirePermission('statistics')` | abandoned_carts, analytics_events, categories, error_logs, order_items, orders и ещё 4 | [statistics/page.tsx:41](../../app/admin/statistics/page.tsx#L41) |
| /admin/trash | `requirePermission('trash')` | products | [trash/page.tsx:7](../../app/admin/trash/page.tsx#L7) |
| /admin/updates | `requireOwner('system_updates')` | — | [updates/page.tsx:31](../../app/admin/updates/page.tsx#L31) |
| /admin/users | `requirePermission('users')` | roles, user | [users/page.tsx:7](../../app/admin/users/page.tsx#L7) |
| /articles | **нет** | article_categories, articles, store_settings | [articles/page.tsx:25](../../app/%28shop%29/articles/page.tsx#L25) |
| /articles/[slug] | **нет** | article_categories, articles, store_settings | [[slug]/page.tsx:48](../../app/%28shop%29/articles/%5Bslug%5D/page.tsx#L48) |
| /cart | **нет** | store_settings | [cart/page.tsx:18](../../app/%28shop%29/cart/page.tsx#L18) |
| /catalog | **нет** | categories, order_items, orders, product_category, product_characteristics, product_group_items и ещё 4 | [catalog/page.tsx:77](../../app/%28shop%29/catalog/page.tsx#L77) |
| /category/[slug] | **нет** | categories, order_items, orders, product_category, product_characteristics, product_group_items и ещё 3 | [[slug]/page.tsx:65](../../app/%28shop%29/category/%5Bslug%5D/page.tsx#L65) |
| /checkout | `getShopUser` | delivery_methods, payment_gateways, payment_methods, store_settings, user_addresses | [checkout/page.tsx:27](../../app/%28shop%29/checkout/page.tsx#L27) |
| /checkout/pay/[orderNumber] | **нет** | order_items, orders, payments, products | [[orderNumber]/page.tsx:24](../../app/%28shop%29/checkout/pay/%5BorderNumber%5D/page.tsx#L24) |
| /favorites | **нет** | — | [favorites/page.tsx:16](../../app/%28shop%29/favorites/page.tsx#L16) |
| /order/[orderNumber] | **нет** | order_items, orders, payment_methods, payments, products, store_settings | [[orderNumber]/page.tsx:67](../../app/%28shop%29/order/%5BorderNumber%5D/page.tsx#L67) |
| /p/[slug] | **нет** | pages | [[slug]/page.tsx:31](../../app/%28shop%29/p/%5Bslug%5D/page.tsx#L31) |
| /product/[slug] | **нет** | categories, delivery_methods, order_items, orders, payment_gateways, payment_methods и ещё 9 | [[slug]/page.tsx:136](../../app/%28shop%29/product/%5Bslug%5D/page.tsx#L136) |
| /promotions | **нет** | order_items, orders, product_characteristics, product_group_items, product_variants, products и ещё 2 | [promotions/page.tsx:57](../../app/%28shop%29/promotions/page.tsx#L57) |
| /setup | **нет** | user | [setup/page.tsx:16](../../app/setup/page.tsx#L16) |
| /sign-in | `getAdminUser`, `staffTwoFactorSatisfied` | store_settings, user | [sign-in/page.tsx:21](../../app/sign-in/page.tsx#L21) |
| /wishlist | **нет** | — | [wishlist/page.tsx:5](../../app/%28shop%29/wishlist/page.tsx#L5) |

## Серверные действия

Каждая экспортируемая функция файла с `'use server'` доступна извне как POST, поэтому проверять права должна сама.

| Функция | Проверки | Пишет | Код |
|---|---|---|---|
| saveAbandonedCart | `isRateLimited('abandoned-cart')` | abandoned_carts | [actions/abandoned-carts.ts:40](../../app/actions/abandoned-carts.ts#L40) |
| getAbandonedCarts | `assertPermission('abandoned_carts')` | — | [actions/abandoned-carts.ts:112](../../app/actions/abandoned-carts.ts#L112) |
| sendCartReminder | `assertWritePermission('abandoned_carts')` | abandoned_carts | [actions/abandoned-carts.ts:149](../../app/actions/abandoned-carts.ts#L149) |
| dismissAbandonedCarts | `assertWritePermission('abandoned_carts')` | abandoned_carts | [actions/abandoned-carts.ts:304](../../app/actions/abandoned-carts.ts#L304) |
| getUserAddresses | `getShopUser` | — | [actions/addresses.ts:55](../../app/actions/addresses.ts#L55) |
| saveUserAddress | `getShopUser` | user_addresses | [actions/addresses.ts:66](../../app/actions/addresses.ts#L66) |
| deleteUserAddress | `getShopUser` | user_addresses | [actions/addresses.ts:192](../../app/actions/addresses.ts#L192) |
| setDefaultAddress | `getShopUser` | user_addresses | [actions/addresses.ts:201](../../app/actions/addresses.ts#L201) |
| setAdminLocale | `getAdminUser`, `staffTwoFactorSatisfied` | user | [actions/admin-locale.ts:14](../../app/actions/admin-locale.ts#L14) |
| getAdminLogs | `requirePermission('logs')` | — | [actions/admin-logs.ts:26](../../app/actions/admin-logs.ts#L26) |
| clearAdminLogs | `assertWritePermission('logs')` | admin_logs | [actions/admin-logs.ts:83](../../app/actions/admin-logs.ts#L83) |
| adminSearch | `assertPermission('dashboard')` | — | [actions/admin-search.ts:12](../../app/actions/admin-search.ts#L12) |
| latestOrderId | `assertPermission('orders')` | — | [actions/admin-search.ts:42](../../app/actions/admin-search.ts#L42) |
| getBestsellers | `assertPermission('bestsellers')`, `getAdminUser` | — | [actions/analytics.ts:82](../../app/actions/analytics.ts#L82) |
| toggleProductPopular | `assertWritePermission('bestsellers')` | products | [actions/analytics.ts:121](../../app/actions/analytics.ts#L121) |
| getStatsSummary | `getAdminUser`, `staffTwoFactorSatisfied` | — | [actions/analytics.ts:210](../../app/actions/analytics.ts#L210) |
| getTopReferrers | `assertPermission('statistics')` | — | [actions/analytics.ts:377](../../app/actions/analytics.ts#L377) |
| getTimeseries | `assertPermission('statistics')` | — | [actions/analytics.ts:401](../../app/actions/analytics.ts#L401) |
| getTopPaths | `assertPermission('statistics')`, `getAdminUser` | — | [actions/analytics.ts:464](../../app/actions/analytics.ts#L464) |
| getVisitorSplit | `assertPermission('statistics')` | — | [actions/analytics.ts:522](../../app/actions/analytics.ts#L522) |
| getTopBots | `assertPermission('statistics')` | — | [actions/analytics.ts:547](../../app/actions/analytics.ts#L547) |
| getGeoStats | `assertPermission('statistics')` | — | [actions/analytics.ts:582](../../app/actions/analytics.ts#L582) |
| trackEvent | `isRateLimited('analytics-track')` | analytics_events, products | [actions/analytics.ts:642](../../app/actions/analytics.ts#L642) |
| getRevenueTimeseries | `assertPermission('statistics')` | — | [actions/analytics.ts:713](../../app/actions/analytics.ts#L713) |
| getOrderStatusBreakdown | `assertPermission('statistics')` | — | [actions/analytics.ts:761](../../app/actions/analytics.ts#L761) |
| getDeliveryBreakdown | `assertPermission('statistics')` | — | [actions/analytics.ts:777](../../app/actions/analytics.ts#L777) |
| getPaymentBreakdown | `assertPermission('statistics')` | — | [actions/analytics.ts:793](../../app/actions/analytics.ts#L793) |
| getTopProductsPeriod | `assertPermission('statistics')`, `getAdminUser` | — | [actions/analytics.ts:819](../../app/actions/analytics.ts#L819) |
| getCategorySales | `assertPermission('statistics')`, `getAdminUser` | — | [actions/analytics.ts:859](../../app/actions/analytics.ts#L859) |
| getCustomerInsights | `assertPermission('statistics')` | — | [actions/analytics.ts:895](../../app/actions/analytics.ts#L895) |
| getWeekdayActivity | `assertPermission('statistics')` | — | [actions/analytics.ts:961](../../app/actions/analytics.ts#L961) |
| getAbandonedCartStats | `assertPermission('statistics')` | — | [actions/analytics.ts:983](../../app/actions/analytics.ts#L983) |
| resetAnalyticsTraffic | `assertWritePermission('settings')` | analytics_events, geo_cache, products | [actions/analytics.ts:1013](../../app/actions/analytics.ts#L1013) |
| getProductAnalytics | `assertPermission('products')` | — | [actions/analytics.ts:1058](../../app/actions/analytics.ts#L1058) |
| getProductViewCounts | `assertPermission('products')` | — | [actions/analytics.ts:1105](../../app/actions/analytics.ts#L1105) |
| getCampaignReport | `assertPermission('statistics')` | — | [actions/analytics.ts:1180](../../app/actions/analytics.ts#L1180) |
| saveCampaignSpend | `assertWritePermission('statistics')` | store_settings | [actions/analytics.ts:1226](../../app/actions/analytics.ts#L1226) |
| getCheckoutFunnel | `assertPermission('statistics')` | — | [actions/analytics.ts:1260](../../app/actions/analytics.ts#L1260) |
| getArticleCategories | `assertPermission('articles')` | — | [actions/articles.ts:44](../../app/actions/articles.ts#L44) |
| getArticles | `assertPermission('articles')` | — | [actions/articles.ts:55](../../app/actions/articles.ts#L55) |
| getArticleById | `assertPermission('articles')` | — | [actions/articles.ts:77](../../app/actions/articles.ts#L77) |
| getPublicPublishedArticles | **нет** | — | [actions/articles.ts:87](../../app/actions/articles.ts#L87) |
| getPublicPublishedArticleById | **нет** | — | [actions/articles.ts:115](../../app/actions/articles.ts#L115) |
| createArticle | `assertWritePermission('articles')` | articles | [actions/articles.ts:171](../../app/actions/articles.ts#L171) |
| updateArticle | `assertPermission('articles')`, `assertWritePermission('articles')` | articles | [actions/articles.ts:212](../../app/actions/articles.ts#L212) |
| toggleArticleStatus | `assertWritePermission('articles')` | articles | [actions/articles.ts:264](../../app/actions/articles.ts#L264) |
| toggleArticleFeatured | `assertWritePermission('articles')` | articles | [actions/articles.ts:274](../../app/actions/articles.ts#L274) |
| deleteArticle | `assertWritePermission('articles')` | articles | [actions/articles.ts:281](../../app/actions/articles.ts#L281) |
| createArticleCategory | `assertWritePermission('articles')` | article_categories | [actions/articles.ts:298](../../app/actions/articles.ts#L298) |
| loadMoreProducts | **нет** | — | [actions/catalog.ts:10](../../app/actions/catalog.ts#L10) |
| getCategories | `assertPermission('categories')` | — | [actions/categories.ts:18](../../app/actions/categories.ts#L18) |
| createCategory | `assertWritePermission('categories')` | categories | [actions/categories.ts:98](../../app/actions/categories.ts#L98) |
| updateCategory | `assertWritePermission('categories')` | categories | [actions/categories.ts:145](../../app/actions/categories.ts#L145) |
| deleteCategory | `assertWritePermission('categories')` | categories, product_category | [actions/categories.ts:207](../../app/actions/categories.ts#L207) |
| toggleCategoryVisibility | `assertWritePermission('categories')` | categories | [actions/categories.ts:227](../../app/actions/categories.ts#L227) |
| testCheckbox | `assertWritePermission('settings')` | — | [actions/checkbox.ts:27](../../app/actions/checkbox.ts#L27) |
| checkboxShift | `assertWritePermission('settings')` | — | [actions/checkbox.ts:34](../../app/actions/checkbox.ts#L34) |
| fiscalizeOrderAction | `assertWritePermission('orders')` | — | [actions/checkbox.ts:52](../../app/actions/checkbox.ts#L52) |
| getCronJobsAdmin | `assertPermission('system_cron')` | — | [actions/cron.ts:20](../../app/actions/cron.ts#L20) |
| setCronJobEnabledAction | `assertWritePermission('system_cron')` | — | [actions/cron.ts:39](../../app/actions/cron.ts#L39) |
| runCronJobNow | `assertWritePermission('system_cron')`, `isRateLimited('cron-run-now')` | — | [actions/cron.ts:61](../../app/actions/cron.ts#L61) |
| getMyPromocodes | `getShopUser` | — | [actions/customer-promos.ts:24](../../app/actions/customer-promos.ts#L24) |
| getCustomers | `assertPermission('customers')` | — | [actions/customers.ts:43](../../app/actions/customers.ts#L43) |
| createCustomer | `assertWritePermission('customers')` | customer_contacts, customers | [actions/customers.ts:189](../../app/actions/customers.ts#L189) |
| updateCustomer | `assertWritePermission('customers')` | customer_contacts, customers | [actions/customers.ts:225](../../app/actions/customers.ts#L225) |
| deleteCustomer | `assertWritePermission('customers')` | customers | [actions/customers.ts:275](../../app/actions/customers.ts#L275) |
| addCustomerTag | `assertWritePermission('customers')` | customers | [actions/customers.ts:286](../../app/actions/customers.ts#L286) |
| removeCustomerTag | `assertWritePermission('customers')` | customers | [actions/customers.ts:308](../../app/actions/customers.ts#L308) |
| getDatabaseStatus | **нет** | — | [actions/db-config.ts:34](../../app/actions/db-config.ts#L34) |
| saveDatabaseConfig | `authorizeSetupToken` | — | [actions/db-config.ts:61](../../app/actions/db-config.ts#L61) |
| getDbMigrationStatus | `assertPermission('system_updates')` | — | [actions/db-migrate.ts:14](../../app/actions/db-migrate.ts#L14) |
| applyDbMigrations | `assertWritePermission('system_updates')` | — | [actions/db-migrate.ts:19](../../app/actions/db-migrate.ts#L19) |
| loadDemoCatalog | `assertWritePermission('products')` | categories, product_category, products | [actions/demo-catalog.ts:11](../../app/actions/demo-catalog.ts#L11) |
| removeDemoCatalog | `assertWritePermission('products')` | categories, product_category, products | [actions/demo-catalog.ts:74](../../app/actions/demo-catalog.ts#L74) |
| getErrorLogs | `assertPermission('logs')` | — | [actions/error-logs.ts:19](../../app/actions/error-logs.ts#L19) |
| getErrorLogTags | `assertPermission('logs')` | — | [actions/error-logs.ts:58](../../app/actions/error-logs.ts#L58) |
| setErrorLogResolved | `assertWritePermission('logs')` | error_logs | [actions/error-logs.ts:66](../../app/actions/error-logs.ts#L66) |
| clearResolvedErrorLogs | `assertWritePermission('logs')` | error_logs | [actions/error-logs.ts:76](../../app/actions/error-logs.ts#L76) |
| getFavoriteProducts | **нет** | — | [actions/favorites.ts:14](../../app/actions/favorites.ts#L14) |
| getFavoriteIds | `getShopUser` | — | [actions/favorites.ts:26](../../app/actions/favorites.ts#L26) |
| addFavorite | `getShopUser` | user_favorites | [actions/favorites.ts:36](../../app/actions/favorites.ts#L36) |
| removeFavorite | `getShopUser` | user_favorites | [actions/favorites.ts:48](../../app/actions/favorites.ts#L48) |
| mergeFavorites | `getShopUser` | user_favorites | [actions/favorites.ts:60](../../app/actions/favorites.ts#L60) |
| getReviews | `assertPermission('reviews')` | — | [actions/feedback.ts:35](../../app/actions/feedback.ts#L35) |
| getPublicApprovedReviews | **нет** | — | [actions/feedback.ts:55](../../app/actions/feedback.ts#L55) |
| getReviewsStats | `assertPermission('reviews')` | — | [actions/feedback.ts:87](../../app/actions/feedback.ts#L87) |
| createReview | `isRateLimited('feedback-create')` | product_reviews | [actions/feedback.ts:116](../../app/actions/feedback.ts#L116) |
| setReviewStatus | `assertWritePermission('reviews')` | product_reviews | [actions/feedback.ts:156](../../app/actions/feedback.ts#L156) |
| replyToReview | `assertWritePermission('reviews')` | product_reviews | [actions/feedback.ts:164](../../app/actions/feedback.ts#L164) |
| deleteReview | `assertWritePermission('reviews')` | product_reviews | [actions/feedback.ts:172](../../app/actions/feedback.ts#L172) |
| getQuestions | `assertPermission('reviews')` | — | [actions/feedback.ts:188](../../app/actions/feedback.ts#L188) |
| getPublicAnsweredQuestions | **нет** | — | [actions/feedback.ts:206](../../app/actions/feedback.ts#L206) |
| getQuestionsStats | `assertPermission('reviews')` | — | [actions/feedback.ts:235](../../app/actions/feedback.ts#L235) |
| createQuestion | `isRateLimited('feedback-create')` | product_questions | [actions/feedback.ts:249](../../app/actions/feedback.ts#L249) |
| answerQuestion | `assertWritePermission('reviews')` | product_questions | [actions/feedback.ts:277](../../app/actions/feedback.ts#L277) |
| deleteQuestion | `assertWritePermission('reviews')` | product_questions | [actions/feedback.ts:289](../../app/actions/feedback.ts#L289) |
| getGroups | `assertPermission('groups')` | — | [actions/groups.ts:23](../../app/actions/groups.ts#L23) |
| getSiteGroups | `assertPermission('groups')` | — | [actions/groups.ts:39](../../app/actions/groups.ts#L39) |
| getMarketplaceCategories | `assertPermission('groups')` | — | [actions/groups.ts:44](../../app/actions/groups.ts#L44) |
| createGroup | `assertWritePermission('groups')` | product_groups | [actions/groups.ts:100](../../app/actions/groups.ts#L100) |
| updateGroup | `assertWritePermission('groups')` | product_groups | [actions/groups.ts:121](../../app/actions/groups.ts#L121) |
| deleteGroup | `assertWritePermission('groups')` | product_group_items, product_groups | [actions/groups.ts:166](../../app/actions/groups.ts#L166) |
| toggleGroupActive | `assertWritePermission('groups')` | product_groups | [actions/groups.ts:202](../../app/actions/groups.ts#L202) |
| getImportTasks | `assertPermission('import')` | — | [actions/import.ts:26](../../app/actions/import.ts#L26) |
| deleteImportTask | `assertWritePermission('import')` | import_tasks | [actions/import.ts:35](../../app/actions/import.ts#L35) |
| runImport | `assertWritePermission('import')` | import_tasks, products | [actions/import.ts:48](../../app/actions/import.ts#L48) |
| setLocale | **нет** | locale_by_ip | [actions/locale.ts:17](../../app/actions/locale.ts#L17) |
| getLocaleForCurrentIp | **нет** | — | [actions/locale.ts:51](../../app/actions/locale.ts#L51) |
| getMedia | `assertPermission('products')` | — | [actions/media.ts:9](../../app/actions/media.ts#L9) |
| updateMediaAlt | `assertWritePermission('products')` | media_library | [actions/media.ts:14](../../app/actions/media.ts#L14) |
| deleteMedia | `assertWritePermission('products')` | media_library | [actions/media.ts:29](../../app/actions/media.ts#L29) |
| backfillMediaAction | `assertWritePermission('products')` | — | [actions/media.ts:39](../../app/actions/media.ts#L39) |
| getModalAds | `assertPermission('modal_ads')` | — | [actions/modal-ads.ts:131](../../app/actions/modal-ads.ts#L131) |
| createModalAd | `assertWritePermission('modal_ads')` | modal_ads | [actions/modal-ads.ts:161](../../app/actions/modal-ads.ts#L161) |
| updateModalAd | `assertWritePermission('modal_ads')` | modal_ads | [actions/modal-ads.ts:175](../../app/actions/modal-ads.ts#L175) |
| toggleModalAdActive | `assertWritePermission('modal_ads')` | modal_ads | [actions/modal-ads.ts:192](../../app/actions/modal-ads.ts#L192) |
| deleteModalAd | `assertWritePermission('modal_ads')` | modal_ads | [actions/modal-ads.ts:204](../../app/actions/modal-ads.ts#L204) |
| resetModalAdStats | `assertWritePermission('modal_ads')` | modal_ads | [actions/modal-ads.ts:216](../../app/actions/modal-ads.ts#L216) |
| getActiveModalAds | **нет** | — | [actions/modal-ads.ts:255](../../app/actions/modal-ads.ts#L255) |
| trackModalAdEvent | `isRateLimited('modal-ad-track')` | modal_ads | [actions/modal-ads.ts:292](../../app/actions/modal-ads.ts#L292) |
| sendTestTelegram | `assertWritePermission('settings')`, `isRateLimited('telegram-test')` | — | [actions/notifications.ts:23](../../app/actions/notifications.ts#L23) |
| searchCities | `isRateLimited('np-search')` | — | [actions/nova-poshta.ts:53](../../app/actions/nova-poshta.ts#L53) |
| loadNovaPoshtaSender | `assertWritePermission('delivery')` | delivery_methods | [actions/nova-poshta.ts:73](../../app/actions/nova-poshta.ts#L73) |
| searchWarehouses | `isRateLimited('np-search')` | — | [actions/nova-poshta.ts:114](../../app/actions/nova-poshta.ts#L114) |
| listOrders | `assertPermission('orders')` | — | [actions/orders.ts:30](../../app/actions/orders.ts#L30) |
| getOrderStats | `assertPermission('orders')` | — | [actions/orders.ts:120](../../app/actions/orders.ts#L120) |
| getOrder | `assertPermission('orders')` | — | [actions/orders.ts:133](../../app/actions/orders.ts#L133) |
| searchProductsForOrder | `assertPermission('orders')` | — | [actions/orders.ts:155](../../app/actions/orders.ts#L155) |
| getOpsQueue | `assertPermission('dashboard')` | — | [actions/orders.ts:222](../../app/actions/orders.ts#L222) |
| bulkUpdateOrderStatus | `assertWritePermission('orders')`, `getAdminUser` | — | [actions/orders.ts:270](../../app/actions/orders.ts#L270) |
| refundOrder | `assertWritePermission('orders')`, `assertWritePermission('payments')`, `isRateLimited('order-refund')` | — | [actions/orders.ts:295](../../app/actions/orders.ts#L295) |
| createOrder | `assertWritePermission('orders')`, `assertWritePermission('payments')` | order_history, order_items, orders | [actions/orders.ts:327](../../app/actions/orders.ts#L327) |
| updateOrderStatus | `assertWritePermission('orders')`, `getAdminUser` | orders | [actions/orders.ts:543](../../app/actions/orders.ts#L543) |
| updateOrderPayment | `assertWritePermission('orders')`, `assertWritePermission('payments')`, `getAdminUser` | orders, payments | [actions/orders.ts:680](../../app/actions/orders.ts#L680) |
| updateOrderDelivery | `assertWritePermission('orders')`, `getAdminUser` | orders | [actions/orders.ts:795](../../app/actions/orders.ts#L795) |
| updateOrderNote | `assertWritePermission('orders')` | orders | [actions/orders.ts:867](../../app/actions/orders.ts#L867) |
| updateOrderTags | `assertWritePermission('orders')` | orders | [actions/orders.ts:880](../../app/actions/orders.ts#L880) |
| getPages | `assertPermission('pages')` | — | [actions/pages.ts:43](../../app/actions/pages.ts#L43) |
| getPageById | `assertPermission('pages')` | — | [actions/pages.ts:61](../../app/actions/pages.ts#L61) |
| getPublicPublishedPages | **нет** | — | [actions/pages.ts:69](../../app/actions/pages.ts#L69) |
| getPublicPublishedPageById | **нет** | — | [actions/pages.ts:89](../../app/actions/pages.ts#L89) |
| createPage | `assertWritePermission('pages')` | pages | [actions/pages.ts:137](../../app/actions/pages.ts#L137) |
| updatePage | `assertPermission('pages')`, `assertWritePermission('pages')` | pages | [actions/pages.ts:170](../../app/actions/pages.ts#L170) |
| togglePageStatus | `assertWritePermission('pages')` | pages | [actions/pages.ts:214](../../app/actions/pages.ts#L214) |
| deletePage | `assertWritePermission('pages')` | pages | [actions/pages.ts:226](../../app/actions/pages.ts#L226) |
| getGateways | `assertPermission('payments')` | — | [actions/payments.ts:43](../../app/actions/payments.ts#L43) |
| updateGateway | `assertWritePermission('payments')` | payment_gateways | [actions/payments.ts:72](../../app/actions/payments.ts#L72) |
| getPayments | `assertPermission('payments')` | — | [actions/payments.ts:171](../../app/actions/payments.ts#L171) |
| getPaymentEvents | `assertPermission('payments')` | — | [actions/payments.ts:189](../../app/actions/payments.ts#L189) |
| createPayment | `assertWritePermission('payments')`, `isRateLimited('payment-create')` | payments | [actions/payments.ts:218](../../app/actions/payments.ts#L218) |
| refreshPaymentStatus | `assertWritePermission('payments')`, `isRateLimited('payment-status')` | — | [actions/payments.ts:331](../../app/actions/payments.ts#L331) |
| refundPayment | `assertWritePermission('payments')`, `isRateLimited('refund-payment')` | payments | [actions/payments.ts:508](../../app/actions/payments.ts#L508) |
| markPaymentPaid | `assertWritePermission('payments')` | — | [actions/payments.ts:735](../../app/actions/payments.ts#L735) |
| getProducts | `assertPermission('products')` | — | [actions/products.ts:51](../../app/actions/products.ts#L51) |
| getProduct | `assertPermission('products')` | — | [actions/products.ts:124](../../app/actions/products.ts#L124) |
| createProduct | `assertWritePermission('products')` | products | [actions/products.ts:488](../../app/actions/products.ts#L488) |
| updateProduct | `assertWritePermission('products')` | products | [actions/products.ts:532](../../app/actions/products.ts#L532) |
| softDeleteProducts | `assertWritePermission('products')` | products | [actions/products.ts:591](../../app/actions/products.ts#L591) |
| setProductsVisibility | `assertWritePermission('products')` | products | [actions/products.ts:611](../../app/actions/products.ts#L611) |
| bulkSetProductCharacteristics | `assertWritePermission('products')` | product_characteristics, products | [actions/products.ts:630](../../app/actions/products.ts#L630) |
| duplicateProduct | `assertPermission('products')`, `assertWritePermission('products')` | products | [actions/products.ts:691](../../app/actions/products.ts#L691) |
| getTrashedProducts | `assertPermission('trash')` | — | [actions/products.ts:770](../../app/actions/products.ts#L770) |
| restoreProducts | `assertWritePermission('trash')` | products | [actions/products.ts:779](../../app/actions/products.ts#L779) |
| permanentlyDeleteProducts | `assertWritePermission('trash')` | product_category, product_characteristics, product_group_items, products | [actions/products.ts:790](../../app/actions/products.ts#L790) |
| getLowStockProducts | `assertPermission('dashboard')` | — | [actions/products.ts:808](../../app/actions/products.ts#L808) |
| emptyTrash | `assertWritePermission('trash')` | — | [actions/products.ts:833](../../app/actions/products.ts#L833) |
| updateProductPrice | `assertWritePermission('products')` | products | [actions/products.ts:862](../../app/actions/products.ts#L862) |
| updateProductStock | `assertWritePermission('products')` | products | [actions/products.ts:887](../../app/actions/products.ts#L887) |
| bulkSetProductPrice | `assertWritePermission('products')` | products | [actions/products.ts:950](../../app/actions/products.ts#L950) |
| bulkSetProductDiscount | `assertWritePermission('products')` | products | [actions/products.ts:982](../../app/actions/products.ts#L982) |
| bulkAdjustProductStock | `assertWritePermission('products')` | products | [actions/products.ts:1026](../../app/actions/products.ts#L1026) |
| bulkSetProductCategory | `assertWritePermission('products')` | product_category | [actions/products.ts:1094](../../app/actions/products.ts#L1094) |
| getStockMovements | `assertPermission('products')` | — | [actions/products.ts:1115](../../app/actions/products.ts#L1115) |
| startPromImport | `assertWritePermission('import')`, `isRateLimited('prom-import-start')` | import_tasks | [actions/prom-import.ts:71](../../app/actions/prom-import.ts#L71) |
| continuePromImport | `assertWritePermission('import')` | import_tasks, product_category, product_characteristics, product_variants, products | [actions/prom-import.ts:465](../../app/actions/prom-import.ts#L465) |
| getUnfinishedPromImports | `assertPermission('import')` | — | [actions/prom-import.ts:932](../../app/actions/prom-import.ts#L932) |
| triggerPromSync | `assertWritePermission('products')`, `isRateLimited('prom-sync-manual')` | — | [actions/prom.ts:12](../../app/actions/prom.ts#L12) |
| generatePromoCode | `assertWritePermission('promotions')` | — | [actions/promotions.ts:192](../../app/actions/promotions.ts#L192) |
| getPromotions | `assertPermission('promotions')` | — | [actions/promotions.ts:200](../../app/actions/promotions.ts#L200) |
| getPromotionsCount | `assertPermission('promotions')` | — | [actions/promotions.ts:226](../../app/actions/promotions.ts#L226) |
| getPromotionById | `assertPermission('promotions')` | — | [actions/promotions.ts:232](../../app/actions/promotions.ts#L232) |
| getTargetOptions | `assertPermission('promotions')` | — | [actions/promotions.ts:238](../../app/actions/promotions.ts#L238) |
| createPromotion | `assertWritePermission('promotions')` | promotions | [actions/promotions.ts:276](../../app/actions/promotions.ts#L276) |
| updatePromotion | `assertWritePermission('promotions')` | promotions | [actions/promotions.ts:299](../../app/actions/promotions.ts#L299) |
| togglePromotionActive | `assertWritePermission('promotions')` | promotions | [actions/promotions.ts:326](../../app/actions/promotions.ts#L326) |
| deletePromotion | `assertWritePermission('promotions')` | promotion_usages, promotions | [actions/promotions.ts:334](../../app/actions/promotions.ts#L334) |
| evaluatePromoCode | `isRateLimited('promo-eval')` | — | [actions/promotions.ts:442](../../app/actions/promotions.ts#L442) |
| validatePromoCode | `isRateLimited('promo-eval')` | — | [actions/promotions.ts:499](../../app/actions/promotions.ts#L499) |
| findBestAutomaticDiscount | **нет** | — | [actions/promotions.ts:514](../../app/actions/promotions.ts#L514) |
| previewAutomaticDiscount | `isRateLimited('promo-preview')` | — | [actions/promotions.ts:556](../../app/actions/promotions.ts#L556) |
| recordPromotionUsage | `assertPermission('promotions')` | — | [actions/promotions.ts:584](../../app/actions/promotions.ts#L584) |
| getRecentlyViewedProducts | **нет** | — | [actions/recently-viewed.ts:11](../../app/actions/recently-viewed.ts#L11) |
| getStoreSettings | `assertPermission('settings')` | — | [actions/settings-store.ts:60](../../app/actions/settings-store.ts#L60) |
| getPublicStoreSettings | **нет** | — | [actions/settings-store.ts:72](../../app/actions/settings-store.ts#L72) |
| updateStoreSettings | `assertWritePermission('settings')` | — | [actions/settings-store.ts:268](../../app/actions/settings-store.ts#L268) |
| updateAppearance | `assertWritePermission('settings')` | — | [actions/settings-store.ts:314](../../app/actions/settings-store.ts#L314) |
| clearSiteCache | `assertWritePermission('settings')` | — | [actions/settings-store.ts:322](../../app/actions/settings-store.ts#L322) |
| getGoogleAuthEnabled | **нет** | — | [actions/settings-store.ts:344](../../app/actions/settings-store.ts#L344) |
| sendTestEmail | `assertWritePermission('settings')` | — | [actions/settings-store.ts:356](../../app/actions/settings-store.ts#L356) |
| getDeliveryMethods | `assertPermission('delivery')` | — | [actions/settings.ts:46](../../app/actions/settings.ts#L46) |
| updateDeliveryMethod | `assertWritePermission('delivery')` | delivery_methods | [actions/settings.ts:65](../../app/actions/settings.ts#L65) |
| npSearchCities | `assertPermission('delivery')` | — | [actions/settings.ts:125](../../app/actions/settings.ts#L125) |
| npSearchWarehouses | `assertPermission('delivery')` | — | [actions/settings.ts:145](../../app/actions/settings.ts#L145) |
| getPaymentMethods | `assertPermission('payments')` | — | [actions/settings.ts:179](../../app/actions/settings.ts#L179) |
| updatePaymentMethod | `assertWritePermission('payments')` | payment_methods | [actions/settings.ts:184](../../app/actions/settings.ts#L184) |
| isSetupNeeded | **нет** | — | [actions/setup.ts:67](../../app/actions/setup.ts#L67) |
| runSetup | `authorizeSetupToken` | delivery_methods, store_settings, user | [actions/setup.ts:121](../../app/actions/setup.ts#L121) |
| checkPhoneAvailable | `isRateLimited('phone-available')` | — | [actions/shop-auth.ts:73](../../app/actions/shop-auth.ts#L73) |
| finalizeCustomerRole | `getShopUser` | user | [actions/shop-auth.ts:90](../../app/actions/shop-auth.ts#L90) |
| sendEmailVerification | `getShopUser`, `isRateLimited('email-verify-req')` | user, verification | [actions/shop-auth.ts:110](../../app/actions/shop-auth.ts#L110) |
| confirmEmailVerification | `getShopUser`, `isRateLimited('email-verify-confirm')` | user, verification | [actions/shop-auth.ts:156](../../app/actions/shop-auth.ts#L156) |
| saveCustomerPhone | `getShopUser` | user | [actions/shop-auth.ts:193](../../app/actions/shop-auth.ts#L193) |
| updateCustomerProfile | `getShopUser` | user | [actions/shop-auth.ts:211](../../app/actions/shop-auth.ts#L211) |
| getEmailChangeAvailability | `getShopUser` | — | [actions/shop-auth.ts:231](../../app/actions/shop-auth.ts#L231) |
| requestOldEmailChangeCode | `getShopUser`, `isRateLimited('email-change-old-req')` | verification | [actions/shop-auth.ts:246](../../app/actions/shop-auth.ts#L246) |
| requestEmailChange | `getShopUser`, `isRateLimited('email-change-req')` | verification | [actions/shop-auth.ts:288](../../app/actions/shop-auth.ts#L288) |
| confirmEmailChange | `getShopUser`, `isRateLimited('email-change-confirm')` | user, verification | [actions/shop-auth.ts:381](../../app/actions/shop-auth.ts#L381) |
| getProfileSecurity | `getShopUser` | — | [actions/shop-auth.ts:465](../../app/actions/shop-auth.ts#L465) |
| requestPasswordChange | `getShopUser`, `isRateLimited('password-change-req')` | verification | [actions/shop-auth.ts:479](../../app/actions/shop-auth.ts#L479) |
| confirmPasswordChange | `getShopUser`, `isRateLimited('password-change-confirm')` | account, verification | [actions/shop-auth.ts:540](../../app/actions/shop-auth.ts#L540) |
| createStorefrontOrder | `getShopUser`, `isRateLimited('checkout')`, `isRateLimited('checkout-hourly')` | abandoned_carts, customers, order_history, order_items, orders, payments | [actions/shop.ts:349](../../app/actions/shop.ts#L349) |
| createOneClickOrder | `getShopUser`, `isRateLimited('one-click')`, `isRateLimited('one-click-hourly')` | customers, order_history, order_items, orders | [actions/shop.ts:974](../../app/actions/shop.ts#L974) |
| markOrderPaid | **нет** | — | [actions/shop.ts:1263](../../app/actions/shop.ts#L1263) |
| getOrderNumberByGuestToken | **нет** | — | [actions/shop.ts:1289](../../app/actions/shop.ts#L1289) |
| getOrderByNumber | `canAccessGuestOrder`, `getShopUser`, `isRateLimited('order-lookup')` | — | [actions/shop.ts:1299](../../app/actions/shop.ts#L1299) |
| checkOrderPaymentStatus | `canAccessGuestOrder`, `getShopUser`, `isRateLimited('payment-status')` | — | [actions/shop.ts:1317](../../app/actions/shop.ts#L1317) |
| getMyOrders | `getShopUser` | — | [actions/shop.ts:1431](../../app/actions/shop.ts#L1431) |
| getMyOrderSummary | `getShopUser` | — | [actions/shop.ts:1484](../../app/actions/shop.ts#L1484) |
| getMyOrderDetail | `getShopUser` | — | [actions/shop.ts:1501](../../app/actions/shop.ts#L1501) |
| submitReview | `getShopUser`, `isRateLimited` | product_reviews | [actions/shop.ts:1546](../../app/actions/shop.ts#L1546) |
| submitQuestion | `getShopUser`, `isRateLimited` | product_questions | [actions/shop.ts:1586](../../app/actions/shop.ts#L1586) |
| getStaffTwoFactorState | `getAdminUser` | — | [actions/staff-2fa.ts:29](../../app/actions/staff-2fa.ts#L29) |
| beginStaffTwoFactor | `getAdminUser`, `staffTwoFactorSatisfied` | user | [actions/staff-2fa.ts:63](../../app/actions/staff-2fa.ts#L63) |
| confirmStaffTwoFactor | `getAdminUser`, `isRateLimited('staff-2fa')` | user | [actions/staff-2fa.ts:107](../../app/actions/staff-2fa.ts#L107) |
| disableStaffTwoFactor | `getAdminUser`, `isRateLimited('staff-2fa')` | user | [actions/staff-2fa.ts:133](../../app/actions/staff-2fa.ts#L133) |
| verifyStaffTwoFactorLogin | `getAdminUser`, `isRateLimited('staff-2fa')` | — | [actions/staff-2fa.ts:160](../../app/actions/staff-2fa.ts#L160) |
| clearStaffTwoFactorCookie | **нет** | — | [actions/staff-2fa.ts:181](../../app/actions/staff-2fa.ts#L181) |
| currentUserRequiresTwoFactor | `getAdminUser` | — | [actions/staff-2fa.ts:186](../../app/actions/staff-2fa.ts#L186) |
| testStorageConnection | `assertWritePermission('settings')` | — | [actions/storage.ts:21](../../app/actions/storage.ts#L21) |
| getLocalPhotosInfo | `assertWritePermission('settings')` | — | [actions/storage.ts:33](../../app/actions/storage.ts#L33) |
| migrateLocalPhotosToS3 | `assertWritePermission('settings')` | articles, categories, modal_ads, products, store_settings | [actions/storage.ts:46](../../app/actions/storage.ts#L46) |
| triggerSelfUpdate | `assertWritePermission('system_updates')`, `isRateLimited('system-update')` | — | [actions/system-update.ts:17](../../app/actions/system-update.ts#L17) |
| createTtnForOrder | `assertWritePermission('orders')`, `isRateLimited('ttn-create')` | orders, ttn_attempts | [actions/ttn.ts:66](../../app/actions/ttn.ts#L66) |
| printTtnForOrder | `assertWritePermission('orders')`, `isRateLimited('ttn-print')` | — | [actions/ttn.ts:475](../../app/actions/ttn.ts#L475) |
| listUsers | `getAdminUser`, `staffTwoFactorSatisfied` | — | [actions/users.ts:24](../../app/actions/users.ts#L24) |
| createUser | `getAdminUser`, `staffTwoFactorSatisfied` | user | [actions/users.ts:59](../../app/actions/users.ts#L59) |
| updateUserRole | `getAdminUser`, `staffTwoFactorSatisfied` | user | [actions/users.ts:126](../../app/actions/users.ts#L126) |
| setUserActive | `getAdminUser`, `staffTwoFactorSatisfied` | session, user | [actions/users.ts:153](../../app/actions/users.ts#L153) |
| deleteUser | `getAdminUser`, `staffTwoFactorSatisfied` | account, session, user, user_addresses, user_favorites | [actions/users.ts:187](../../app/actions/users.ts#L187) |
| listRoles | `getAdminUser`, `staffTwoFactorSatisfied` | — | [actions/users.ts:233](../../app/actions/users.ts#L233) |
| saveRole | `getAdminUser`, `staffTwoFactorSatisfied` | roles | [actions/users.ts:242](../../app/actions/users.ts#L242) |
| deleteRole | `getAdminUser`, `staffTwoFactorSatisfied` | roles | [actions/users.ts:289](../../app/actions/users.ts#L289) |

## Переменные окружения

| Имя | В .env.example | Где читается |
|---|---|---|
| `APP_ENCRYPTION_KEY` | **нет** | [lib/secrets.ts](../../lib/secrets.ts), [scripts/encrypt-secrets.mjs](../../scripts/encrypt-secrets.mjs) |
| `APP_URL` | **нет** | [api/csrf.ts](../../lib/api/csrf.ts), [lib/auth.ts](../../lib/auth.ts) |
| `BACKUP_DIR` | **нет** | [shop/db-backup.ts](../../lib/shop/db-backup.ts) |
| `BACKUP_ENCRYPTION_KEY` | да | [scripts/db-restore-backup.mjs](../../scripts/db-restore-backup.mjs) |
| `BACKUP_ENCRYPTION_KEY_ID` | да | [scripts/db-restore-backup.mjs](../../scripts/db-restore-backup.mjs) |
| `BETTER_AUTH_SECRET` | да | [actions/staff-2fa.ts](../../app/actions/staff-2fa.ts), [lib/auth.ts](../../lib/auth.ts), [lib/secrets.ts](../../lib/secrets.ts), [lib/session.ts](../../lib/session.ts) и ещё 2 |
| `BETTER_AUTH_URL` | да | [api/csrf.ts](../../lib/api/csrf.ts), [lib/auth.ts](../../lib/auth.ts), [lib/seo.ts](../../lib/seo.ts) |
| `BLOB_READ_WRITE_TOKEN` | да | [upload/route.ts](../../app/api/admin/upload/route.ts), [lib/storage.ts](../../lib/storage.ts), [scripts/db-restore-backup.mjs](../../scripts/db-restore-backup.mjs) |
| `CI` | **нет** | [next.config.mjs](../../next.config.mjs), [playwright.config.ts](../../playwright.config.ts) |
| `CRON_SECRET` | да | [actions/cron.ts](../../app/actions/cron.ts), [analytics-retention/route.ts](../../app/api/cron/analytics-retention/route.ts), [anomaly-alert/route.ts](../../app/api/cron/anomaly-alert/route.ts), [db-backup/route.ts](../../app/api/cron/db-backup/route.ts) и ещё 5 |
| `DATABASE_URL` | да | [db/config.ts](../../lib/db/config.ts), [scripts/db-restore-backup.mjs](../../scripts/db-restore-backup.mjs), [scripts/db-restore.mjs](../../scripts/db-restore.mjs), [scripts/db-setup.mjs](../../scripts/db-setup.mjs) и ещё 10 |
| `DB_POOL_CONNECT_MS` | да | [db/index.ts](../../lib/db/index.ts) |
| `DB_POOL_IDLE_MS` | да | [db/index.ts](../../lib/db/index.ts) |
| `DB_POOL_MAX` | да | [db/index.ts](../../lib/db/index.ts) |
| `DB_POOL_MAX_USES` | да | [db/index.ts](../../lib/db/index.ts) |
| `DB_SSL_CA` | **нет** | [db/config.ts](../../lib/db/config.ts) |
| `DISABLE_SESSION_BINDING` | **нет** | [lib/session.ts](../../lib/session.ts) |
| `DKIM_PRIVATE_KEY` | **нет** | [lib/mailer.ts](../../lib/mailer.ts) |
| `E2E_ADMIN_EMAIL` | **нет** | [scripts/e2e-bootstrap.mjs](../../scripts/e2e-bootstrap.mjs) |
| `E2E_ADMIN_NAME` | **нет** | [scripts/e2e-bootstrap.mjs](../../scripts/e2e-bootstrap.mjs) |
| `E2E_ADMIN_PASSWORD` | **нет** | [scripts/e2e-bootstrap.mjs](../../scripts/e2e-bootstrap.mjs) |
| `E2E_PORT` | **нет** | [playwright.config.ts](../../playwright.config.ts) |
| `GOOGLE_CLIENT_ID` | **нет** | [actions/settings-store.ts](../../app/actions/settings-store.ts), [lib/auth.ts](../../lib/auth.ts) |
| `GOOGLE_CLIENT_SECRET` | **нет** | [actions/settings-store.ts](../../app/actions/settings-store.ts), [lib/auth.ts](../../lib/auth.ts) |
| `LIVE_SHOP_URL` | **нет** | [scripts/live-engine-check.mjs](../../scripts/live-engine-check.mjs) |
| `NEXT_PUBLIC_SITE_URL` | **нет** | [actions/shop.ts](../../app/actions/shop.ts), [lib/notifications.ts](../../lib/notifications.ts), [lib/seo.ts](../../lib/seo.ts) |
| `NEXT_RUNTIME` | **нет** | [instrumentation.ts](../../instrumentation.ts) |
| `NODE_ENV` | **нет** | [actions/shop.ts](../../app/actions/shop.ts), [actions/staff-2fa.ts](../../app/actions/staff-2fa.ts), [app/layout.tsx](../../app/layout.tsx), [setup/page.tsx](../../app/setup/page.tsx) и ещё 3 |
| `NOVA_POSHTA_API_KEY` | да | [actions/nova-poshta.ts](../../app/actions/nova-poshta.ts), [actions/ttn.ts](../../app/actions/ttn.ts), [np-label/route.ts](../../app/api/admin/np-label/route.ts) |
| `PGSSLROOTCERT` | **нет** | [db/config.ts](../../lib/db/config.ts) |
| `PLAYWRIGHT_BASE_URL` | **нет** | [playwright.config.ts](../../playwright.config.ts) |
| `PORT` | **нет** | [actions/cron.ts](../../app/actions/cron.ts), [cron/scheduler.ts](../../lib/cron/scheduler.ts), [server.js](../../server.js) |
| `PROMO_POPUP_ENABLED` | **нет** | [(shop)/layout.tsx](../../app/%28shop%29/layout.tsx) |
| `SETUP_TOKEN` | да | [lib/setup-token.ts](../../lib/setup-token.ts) |
| `TRUSTED_PROXIES` | да | [api/rate-limit.ts](../../lib/api/rate-limit.ts), [lib/auth.ts](../../lib/auth.ts) |
| `UPDATER_SECRET` | да | [actions/system-update.ts](../../app/actions/system-update.ts), [updates/page.tsx](../../app/admin/updates/page.tsx) |
| `UPDATER_URL` | **нет** | [actions/system-update.ts](../../app/actions/system-update.ts), [updates/page.tsx](../../app/admin/updates/page.tsx) |
| `UPLOADS_DIR` | **нет** | [[...path]/serve-local.ts](../../app/uploads/%5B...path%5D/serve-local.ts) |
| `UPSTASH_REDIS_REST_TOKEN` | **нет** | [api/rate-limit.ts](../../lib/api/rate-limit.ts) |
| `UPSTASH_REDIS_REST_URL` | **нет** | [api/rate-limit.ts](../../lib/api/rate-limit.ts) |
| `V0_RUNTIME_URL` | **нет** | [actions/payments.ts](../../app/actions/payments.ts), [actions/shop.ts](../../app/actions/shop.ts), [api/csrf.ts](../../lib/api/csrf.ts), [lib/auth.ts](../../lib/auth.ts) |
| `VERCEL` | **нет** | [db-backup/route.ts](../../app/api/cron/db-backup/route.ts), [[...path]/route.ts](../../app/uploads/%5B...path%5D/route.ts), [api/csrf.ts](../../lib/api/csrf.ts), [api/rate-limit.ts](../../lib/api/rate-limit.ts) и ещё 5 |
| `VERCEL_BRANCH_URL` | **нет** | [api/csrf.ts](../../lib/api/csrf.ts), [lib/auth.ts](../../lib/auth.ts) |
| `VERCEL_PROJECT_PRODUCTION_URL` | **нет** | [actions/shop.ts](../../app/actions/shop.ts), [api/csrf.ts](../../lib/api/csrf.ts), [lib/auth.ts](../../lib/auth.ts), [lib/notifications.ts](../../lib/notifications.ts) |
| `VERCEL_URL` | **нет** | [actions/payments.ts](../../app/actions/payments.ts), [actions/shop.ts](../../app/actions/shop.ts), [api/csrf.ts](../../lib/api/csrf.ts), [lib/auth.ts](../../lib/auth.ts) и ещё 1 |
| `VITEST` | **нет** | [cron/scheduler.ts](../../lib/cron/scheduler.ts), [prom/scheduler.ts](../../lib/prom/scheduler.ts) |
