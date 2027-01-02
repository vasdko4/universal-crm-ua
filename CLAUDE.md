# CLAUDE.md

This file provides guidance to AI coding assistants working with code in this
repository.

> Note: an earlier version of this file described a PHP 8.3/MySQL prototype.
> That prototype was abandoned; nothing in this repo runs PHP or MySQL
> anymore (the leftover `config.php` / `migrate.php` / `includes/*.php` files
> have been removed). This file now describes the actual, shipped app below.

## Project Overview

"Universal Magazine" — a Ukrainian-market e-commerce storefront + admin
CRM built with **Next.js 16 (App Router)**, **PostgreSQL** via **Drizzle ORM**,
and **Better Auth**. TypeScript throughout, Tailwind v4 for styling.

- Storefront: `app/(shop)/` — catalog, product/category pages, cart, checkout,
  articles, account.
- Admin CRM: `app/admin/` — products, orders, customers, promotions, reviews,
  settings (incl. Google Ads, SEO, email, delivery, payments), statistics.
- Server actions in `app/actions/*.ts` are the primary read/write layer (not a
  REST API) — pages and admin UI call them directly.
- A few `app/api/*` routes exist for webhooks/integrations (payments,
  cron, auth, search, health, track).

## Project Map (look here before searching)

`docs/ai-map/` indexes every file, function, table, route and env var with its
relations. Start with `docs/ai-map/README.md`. To find where something lives,
who calls it and which tables it touches:

```bash
pnpm map:find <function | file | table | /route | ENV_VAR>
```

Do not read `*.jsonl` there in full (~1 MB); use `map:find` or `grep`. Run
`pnpm map` after adding, moving or removing functions, files, tables or routes.
Audit and backlog: `docs/audits/2026-12-30-project-audit.md`.

## Local Development

```bash
pnpm run setup   # one-command: env + deps + Docker Postgres + full DB snapshot
pnpm dev         # dev server
pnpm build       # production build
pnpm test        # vitest
```

See `README.local.md` / `README.docker.md` for the full install matrix (Docker,
manual Postgres, or `scripts/vps-install.sh` for a clean production VPS).

## Database

- Schema + queries: `lib/db/schema.ts` (Drizzle table defs), `lib/db/index.ts`
  (pool + drizzle client), `lib/shop/queries.ts` (storefront reads).
- **No ORM migration tool is used** — schema changes are plain SQL:
  - `db/schema.sql` — full schema for a fresh empty install.
  - `db/seed.sql` — optional demo catalog/orders applied by `pnpm db:setup --seed`
    / the setup wizard. There is no committed `db/dump.sql`: `pnpm db:dump`
    writes a local snapshot (gitignored) for `pnpm db:restore`.
  - Demo goods leave on their own: `lib/demo-cleanup.ts` (cron `demo-cleanup`) deletes
    unedited demo products once the shop has its own, and demo pictures nothing refers to.
    When you change `db/seed.sql` or add a picture for it, update the lists in
    `lib/demo-catalog.ts` (tested). Never show a picture from `DEMO_IMAGES` in code.
  - `db/migrate.sql` + `migrations/00N_*.sql` — additive, idempotent
    (`ADD COLUMN IF NOT EXISTS` / `CREATE INDEX IF NOT EXISTS`) changes to
    bring an existing production database up to date without touching data.
  - When you add/change a column or index, update **both** `schema.sql` and a
    new `migrations/00N_*.sql` (+ append to `db/migrate.sql`, then
    `pnpm db:sync-migrate`). `tests/schema-complete.test.ts` fails when
    `schema.sql` alone gives a different schema than both files together.
  - `scripts/db-setup.mjs` runs on every container start, `schema.sql` first: an index there
    on a new column needs its own `ALTER TABLE … ADD COLUMN IF NOT EXISTS` before it. In
    3.4.129 it had none, old shops could not start and answered 502.
- Products, categories, pages, articles etc. store **uk/ru bilingual pairs**
  as separate columns (`name_uk`/`name_ru`, not a JSON blob); UI falls back to
  `uk` when `ru` is missing.
- Soft delete: products use `deleted_at` (never hard-delete in normal flows);
  the admin Trash page restores/empties them.

## Site URL / Domain Resolution (important — past bug)

Two ways to resolve the public origin exist in `lib/seo.ts`:
- `getSiteUrl()` / `absoluteUrl()` — **env vars only** (`NEXT_PUBLIC_SITE_URL` →
  `BETTER_AUTH_URL` → `VERCEL_URL` → localhost).
- `getCanonicalSiteUrl()` / `canonicalUrl()` / `toAbsolute()` — **prefers the
  domain set in admin Настройки → SEO**, falling back to the env-only
  resolution. This is what `sitemap.ts`, `robots.ts` and the root
  `app/layout.tsx` metadataBase use.

**Always use the `canonical*` versions on any page users can visit** (product,
category, catalog, article, home, etc.) so canonical links / JSON-LD / OG data
agree with sitemap.xml and robots.txt. Using the env-only versions caused a
real bug where every shop page pointed at `localhost` while the sitemap
correctly used the admin-configured domain — fixed 2026-07, don't reintroduce it.

## Files of Earlier Versions

`scripts/keep-build-files.mjs`, run by `db-setup.mjs` in the container, keeps `.next/static` of the
last 14 days in the backups volume and puts it back next to the current files. Without it a page
cached by Cloudflare before an update asked for styles that no longer existed and opened bare.

## Pages Kept by a CDN

The owner keeps Cloudflare's "cache everything" rule for the home, catalog, category and product
pages, so one copy is given to everybody. Never read cookies or the session while rendering them
(`tests/shared-page-cache.test.ts`): decide in the browser (`AfterLocale`, `useCatalogView`).
The preview of the constructor opens under a new address each time and refreshes with a POST.

## Storefront Templates

A template = palette + fonts + texts on top of one of 7 art directions
(`style` in `lib/shop/templates.ts`); `classic` is the untouched default.

- Palette: `app/globals.css`, `[data-template='id'], body:has(...)` — the
  `body:has` half feeds dialogs, the cart drawer and the mobile bar, which render
  outside the shop wrapper. Keep swatches in `templates.ts` in sync (tested).
- Look: `app/(shop)/shop-styles.css`, `[data-style='…']` over `tpl-*` hook
  classes in shared components. Never add a rule that matches `classic`.
- Layout per template: `lib/shop/template-layouts.ts` picks a first screen
  (`home-hero.tsx`, 15), header (`styled-header.tsx`, 6) and product card (CSS,
  6). Templates of one style never share a first screen (tested).
- Product photos sit whole in their tiles; never crop them (`photo-cutout.ts` may take a few percent of a room, `mayLose`). Category photos fill their tiles. Outside `classic`
  `ShopPhoto` takes a photo without its empty margins (`/api/photo?f=whole`) and lays it on a blurred copy of itself,
  so a wide photo leaves no white stripes. `HeaderLogo` gives a dark logo a light plate on a dark header.
  The card layout `room` (furniture) fills its 3:2 tiles instead: `/api/photo` cuts
  empty margins, crops a room to the frame and clears a white background (`lib/shop/photo-cutout.ts`; raise
  `VERSION` in `photo-frame.ts` after changing it). Stored files are never touched. Only photos the shop keeps
  itself; others lie whole on a blurred copy. The product page takes the frame from its first photo (`photoFrame`).
  `lib/shop/hero-products.ts` keeps the first screen free of repeated photos.
- Words about delivery and payment (four advantages, footer, built-in slides, cart) come from the methods
  that are switched on: `lib/shop/promises.ts`. Never write "Нова Пошта" or "накладений платіж" into a page by hand.
- `site-header.tsx` is classic only; section order: `lib/shop/home-layout.ts`;
  fonts: `lib/shop/template-fonts.ts`; default texts: `lib/shop/template-copy.ts`
  (admin settings win).
- `tests/templates.test.ts` enforces AA contrast for every palette.

- Constructor (`/admin/design`, permission `design`): everything is described by data
  in `lib/design/` and drawn by one form (`components/design/inputs.tsx`). A new home
  block = its definition in `blocks.ts` + `starterBlock` in `presets.ts` + a component
  in `components/shop/blocks/`. Changes on top of a template: `theme.ts` (`themeCss` is
  empty for an untouched one; colours are shifted to stay AA, tested). `getDesign()` is
  the only way pages read the design. Versions are rows of `design_versions` (`draft`,
  `live`, `old`); the draft is seen only with `?design-preview=<new value>` by staff with the
  permission, and only that answer may be framed (`proxy.ts`). Header, footer, phone and
  wheel settings: `theme-extra.ts`, over hook classes `hd-*`, `ft-*`, `mb-*`. Own CSS per
  template: `code.ts` refuses broken code and other sites. `off` in the live row hides all
  of it from visitors at once. Blocks of other pages: `pages.ts`, printed by `PageBlocks`
  around the page (`content` block); `c:<id>` is one category and wins over its parent
  and over `category`; checkout and account take only quiet blocks (`fitsPage`). Insides of
  the product, catalog, checkout, account pages and letters: `shop-fields.ts` (`config.shop`),
  drawn by the pages themselves and `page-parts.css`. Own templates: table `design_templates`.
  Designs for some days: `design_plans`, chosen on read by `readShownDesign()`, so a plan
  starts and ends without cron; `design-plans` cron only tidies up. Every save of a draft
  carries the stamp it was made from: another one means somebody else saved (`conflict`).
  A draft the server did not take stays in the browser (`components/design/unsaved.ts`); the
  reason comes from `lib/action-failure.ts` and a silent server is asked again by itself.
  Own fonts: `design_fonts`, named `own:<id>` in the theme. Views and presses of blocks:
  `data-stat` + `block-stats.tsx` → `design_clicks`, numbers per day, nothing about people.
- Furniture shop: preset `furniture` in `presets.ts` carries a `kit` (template + `config.shop`).
  Sizes come from characteristics only, read by `lib/shop/dimensions.ts` (mm, cm, m, "ШхВхГ"); the
  parcel sizes of the product form are never shown. `pdSizes` = scheme and "does it fit",
  `ctFurniture` = range and material filters, `coServices` = services that go into the order note.
- Preorder (`availability_mode = 'preorder'`): days in `products.preorder_days`, else `pdPreorderDays`
  of the constructor. Wording only in `lib/shop/preorder.ts`; `markPreorderLines()` writes
  `order_items.preorder_days` in every path that creates an order, before the stock is written off.
  No "buy in 1 click" for such goods, on cards and on the product page alike.
- Discount wheel (`/admin/modal-ads/wheel`): look per template in
  `lib/shop/wheel-looks.ts` (rim, colouring, emblem, headline), window per art
  direction in `app/(shop)/wheel.css`, rules in `lib/shop/wheel.ts`. The server
  draws the prize (`app/actions/wheel.ts`); prizes are existing promo codes.
- Holiday effects and 11 mini-games (`/admin/modal-ads/festive`): dates in
  `lib/shop/festive-calendar.ts`, looks in `festive-effects.ts`, game list in
  `festive-games.ts`, boards in `components/shop/games/`. Seven are canvas
  arcades: rules and drawing in `lib/shop/arcade/` (no React, played by bots in
  `tests/arcade.test.ts`), run by `arcade-board.tsx`. A round gives 0–3 stars and
  a prize may ask for more of them. Settings are rows of
  `festive_settings`; prizes go through `lib/shop/prize-draw.ts`, shared with the
  wheel. Effects never show on checkout or account pages.
- Every storefront window has the class `tpl-pop`: entrance and exit per art direction
  are in `app/(shop)/popup-motion.css`, off with "reduce motion". A window must stay
  mounted while it closes (`open` state, not `return null`), or the exit is lost.
- Popups take `themed` and must use palette variables for every template except
  `classic`. `[data-palette='id']` gives a box in the admin the same palette.

## Automatic Letters

`lib/reminders/`, cron job `reminders`, switches in Настройки → Уведомления: back in
stock, abandoned cart, review request, low stock to Telegram. Each is claimed in the
database before sending, so a crash never repeats a letter. A cart is written by an
anonymous visitor: an automatic letter takes names and prices from `products`, never
from the cart. Every such letter has a signed unsubscribe link (`mail_optouts`).
Review photos: `app/api/reviews/[id]/photos`. `/admin/attention`: `lib/orders/attention.ts`.

## Courier

Two rows of `delivery_methods`: `courier` (the shop's own) and `np_courier` (Nova Poshta to the door, paid
by the buyer). For `np_courier` no waybill is ever made by the shop: staff type the number in; only
tracking knows it. The config of `courier` is read by `courierOptions()` in `lib/delivery/google-places.ts`;
only `publicCourier()` of the checkout page goes to the browser.

Zone (`lib/delivery/zone.ts`): a list of cities, or a distance from a street. No map: the owner asked for typing only;
an area drawn in an older version still works.
`courierZone()` answers `inside`, `outside` or `unknown` for the form and again for the order; `unknown`
takes the order and writes it to its history. Without a key of Google the address is city + street of the
Nova Poshta directory, whose streets have coordinates for free. Google requests are paid: every one goes
through `withKey()`, which takes the keys of `lib/delivery/google-keys.ts` in turn, each with its own daily limit, and "Google Maps" must stay under the suggestions.

## Live Chat

`lib/chat/`, switches and operators in Настройки → Онлайн-чат, inbox `/admin/chat`. The
window (`components/shop/chat-panel.tsx`) opens from the contact button and polls
`/api/chat`; the visitor is known by an httpOnly cookie, the database keeps its hash.
Telegram: the bot of Настройки → Уведомления, webhook `/api/telegram/chat` checked by
`webhookSecret`. The main chat (orders, warnings) is set by a link, not by a Chat ID: the code
starts with `main-` or `group-` (`LINK_KINDS` in `lib/chat/webhook.ts`). An operator answers by replying to the bot's message
(`chat_telegram_messages` maps it to the conversation). Never call `setWebhook` over
another program's address. Chat answers are `no-store`: they must not reach a CDN cache.

## Staff Bot

`lib/bot/`: the same bot runs the shop for staff. A row of `chat_operators` with `user_id`
is a staff member, linked only by themselves (`MyBotCard`, code for 30 minutes); without it,
a chat-only operator. `access.ts` reads the account again on every update. `router.ts` checks
`need`/`write` of each button, then runs it inside `actAs()` (`lib/staff-context.ts`), so the
usual server actions check rights and sign the journal; never call `actAs` elsewhere. A new
section = a `Section` of handlers in its own file + its button in `homeScreen`. Button data is
at most 64 bytes; text goes through `esc()`; `n:` in front answers with a new message. What is
paid, cancelled or deleted asks first. News: `notify.ts`; daily summary: cron `bot-report`.

## Google Ads

`components/shop/google-ads.tsx` — `GoogleAdsTag` (base gtag, rendered once in
the shop layout when Настройки → Google Ads has a conversion ID) and
`GoogleAdsPurchase` (fires the purchase conversion on the order-confirmation
page and after an online payment, deduped per order via localStorage). Don't add gtag to admin
pages.

## Attack Protection

`lib/security/`, switches on `/admin/ip-bans`. `proxy.ts` → `guard.ts`: attack rules
and bans (`attack-detect.ts`, `ip-bans.ts`), page limit for scrapers (`page-limit.ts`).
`login-guard.ts` counts wrong passwords per account; never lock a customer account by
failures, anybody could then lock anyone out. `alerts.ts` tells the owner; an audit key
in `ALERT_KEYS` (`lib/audit-log.ts`) is also sent as an alert. Proxy and server actions
are separate bundles: shared in-memory state goes through `globalThis`.

## Performance Notes (matters on small VPS deployments)

- Add an index whenever you introduce a new `WHERE`/`JOIN` column that's
  queried on a storefront hot path (product/category pages) — see
  `migrations/005_performance_indexes.sql` for the pattern and rationale
  (missing indexes on `product_category.category_id` and
  `product_reviews/product_questions.product_id` caused full scans there).
- `scripts/vps-install.sh` provisions a swapfile automatically on <4GB RAM
  hosts because `pnpm build` can need 1.5-2GB+; keep that logic if you modify
  the install script.

## File Uploads / Images

Local uploads go to `/uploads` (gitignored, served by Next). The demo dataset
uses Vercel Blob URLs (`@vercel/blob`) for product images; `next.config.mjs`
`images.remotePatterns` whitelists Blob + `images.prom.ua`/`*.prom.st`
(prom.ua import source). Add new external image hosts there.

## Testing

`pnpm test` runs Vitest in `tests/*.test.ts` (pure functions: slugs, phone,
templates, permissions, TTN payload, checkout validation/stock, refund math,
checkout→pay→stock pipeline).

`pnpm test:e2e` runs Playwright against a live Next server (home, catalog,
empty cart/checkout, admin sign-in). Needs Postgres + schema (CI applies
`db/schema.sql` + `db/seed.sql`). Locally: `pnpm run setup` then `pnpm test:e2e`
(reuses `pnpm dev` if already running).

Nova Poshta: create TTN from the order card (`InternetDocument.save`). After
a TTN exists, **Друкувати етикетку** hits `/api/admin/np-label` (server
proxies `printDocument` so the API key never appears in the browser URL).
**Трекінг НП** is the public tracking page — do not mix the two. Parcel
weight = product `weight × qty`, else the default kg.

A full gateway refund restores stock once (`stockRestored`), same guard as
cancel. Partial refunds do not touch stock.

Google Merchant feed (`/feed/google-merchant.xml`): GTIN from `products.barcode`,
`g:shipping` as `80.00 UAH`, `g:shipping_weight` from product weight, one row
per in-stock variant (`g:item_group_id`). Product page `<title>` / meta
description prefer `meta_title_*` / `meta_description_*` when set. Do not add
Content API.
