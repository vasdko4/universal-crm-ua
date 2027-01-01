import { sql } from 'drizzle-orm'
import {
  pgTable,
  serial,
  varchar,
  text,
  integer,
  bigint,
  numeric,
  boolean,
  timestamp,
  jsonb,
  check,
  customType,
  date,
  primaryKey,
} from 'drizzle-orm/pg-core'

/** A choice axis on a product, e.g. Цвет / Размер / Память. */
export type ProductOption = {
  name: string
  type: 'color' | 'text'
  values: string[]
  // For color options: maps a value to a hex swatch, e.g. { 'Blue': '#1e3a5f' }.
  swatches?: Record<string, string>
}

/** A selected combination for a variant, e.g. { "Цвет": "Blue", "Память": "256 ГБ" }. */
export type VariantOptions = Record<string, string>

/** Postgres tsvector — drizzle has no built-in type for it. The products
 *  search_vector column is GENERATED ALWAYS AS (...) STORED on the DB side
 *  (see db/migrate.sql), so the app never writes it; drizzle simply omits it
 *  from inserts/updates when left undefined. */
const tsvector = customType<{ data: string }>({
  dataType: () => 'tsvector',
})

export const products = pgTable('products', {
  id: serial('id').primaryKey(),
  nameUk: varchar('name_uk', { length: 255 }),
  nameRu: varchar('name_ru', { length: 255 }),
  // Human-readable URL segment, e.g. "iphone-15-pro" — auto-generated from the
  // product name (transliterated, see lib/slug.ts) the first time the product
  // gets one, then kept stable so links/SEO/бэклинки never break on rename.
  // Unique across all products; falls back to the numeric id when empty
  // (legacy rows before this column existed, or a blank name).
  slug: varchar('slug', { length: 255 }).unique(),
  descriptionUk: text('description_uk'),
  descriptionRu: text('description_ru'),
  // Full-text search vector over name_uk/name_ru/sku/descriptions, maintained
  // by Postgres itself (GENERATED ALWAYS AS ... STORED, see db/migrate.sql).
  // Read by lib/shop/queries.ts productSearchCondition / searchRelevanceOrder.
  searchVector: tsvector('search_vector'),
  privateNotes: text('private_notes'),
  salesType: varchar('sales_type', { length: 20 }).default('retail'),
  sku: varchar('sku', { length: 100 }),
  barcode: varchar('barcode', { length: 100 }),
  // Stable numeric id of the source Prom.ua listing (from its product URL,
  // e.g. /ua/p123456789-slug.html). Prom.ua pages don't always show a SKU,
  // so SKU alone isn't a reliable re-import match key — this is. Null for
  // products not created via the Prom.ua importer.
  // bigint, not integer: Prom.ua's ids are ~10 digits (e.g. 3113652930),
  // which overflows a 32-bit integer (max 2,147,483,647) — every insert/
  // update used to fail with "value out of range for type integer".
  promId: bigint('prom_id', { mode: 'number' }),
  price: numeric('price', { precision: 10, scale: 2 }).notNull().default('0'),
  priceFrom: boolean('price_from').default(false),
  currency: varchar('currency', { length: 10 }).default('UAH'),
  oldPrice: numeric('old_price', { precision: 10, scale: 2 }),
  costPrice: numeric('cost_price', { precision: 10, scale: 2 }),
  quantity: integer('quantity').notNull().default(0),
  unit: varchar('unit', { length: 50 }).default('шт'),
  stockStatus: varchar('stock_status', { length: 50 }).default('В наявності'),
  siteGroupId: integer('site_group_id'),
  marketplaceCategoryId: integer('marketplace_category_id'),
  width: numeric('width', { precision: 10, scale: 2 }),
  height: numeric('height', { precision: 10, scale: 2 }),
  length: numeric('length', { precision: 10, scale: 2 }),
  weight: numeric('weight', { precision: 10, scale: 3 }),
  image: varchar('image', { length: 500 }),
  images: jsonb('images').$type<string[]>().default([]),
  sizes: jsonb('sizes').$type<string[]>().default([]),
  // Choice axes for variants, e.g. [{ name: 'Цвет', type: 'color', values: [...] }]
  options: jsonb('options').$type<ProductOption[]>().default([]),
  // Master switch for variant-based pricing/stock (color, size, etc.). When
  // false, the base price/quantity above are authoritative even if variant
  // rows exist in product_variants (e.g. temporarily disabled).
  variantsEnabled: boolean('variants_enabled').notNull().default(false),
  isVisible: boolean('is_visible').default(true),
  isInStock: boolean('is_in_stock').default(true),
  // Admin-controlled marketing status shown while quantity is 0, so the
  // storefront can still surface an upcoming product instead of just
  // hiding it. 'default' = plain out-of-stock behaviour (hidden from the
  // homepage, excluded from the Google Merchant feed, sorted last in
  // search). 'coming_soon' keeps it visible with a "Скоро в наличии"
  // badge but not purchasable. 'preorder' keeps it visible, purchasable,
  // and reported to Google Merchant with g:availability=preorder instead
  // of being dropped from the feed.
  availabilityMode: varchar('availability_mode', { length: 20 }).notNull().default('default'),
  /** Days to make a preorder product; null = the term of the whole shop. */
  preorderDays: integer('preorder_days'),
  isPopular: boolean('is_popular').default(false),
  sortOrder: integer('sort_order').default(0),
  viewsCount: integer('views_count').default(0),
  ordersCount: integer('orders_count').default(0),
  // Sort-only boost for popular listings: ordersCount + purchasesBoost is
  // used ONLY in ORDER BY (see lib/shop/queries.ts). It does NOT change the
  // displayed purchase count — shoppers see ordersCount alone.
  purchasesBoost: integer('purchases_boost').notNull().default(0),
  metaTitleUk: varchar('meta_title_uk', { length: 255 }),
  metaTitleRu: varchar('meta_title_ru', { length: 255 }),
  metaDescriptionUk: text('meta_description_uk'),
  metaDescriptionRu: text('meta_description_ru'),
  // Short title for the Google Merchant feed (<title>) — trimmed to
  // FEED_TITLE_MAX chars, so Shopping ads are not cut mid-word. The
  // storefront keeps showing the full product name; the feed prefers this
  // field when set and falls back to the name. Max 150: Google's hard cap.
  feedTitleUk: varchar('feed_title_uk', { length: 150 }),
  feedTitleRu: varchar('feed_title_ru', { length: 150 }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
  // Low stock was reported to Telegram; cleared after a restock.
  lowStockAlertAt: timestamp('low_stock_alert_at', { withTimezone: true }),
  deletedAt: timestamp('deleted_at', { withTimezone: true }),
})

// One purchasable combination of a product's options, with its own price/stock.
export const productVariants = pgTable('product_variants', {
  id: serial('id').primaryKey(),
  productId: integer('product_id')
    .notNull()
    .references(() => products.id, { onDelete: 'cascade' }),
  options: jsonb('options').$type<VariantOptions>().notNull().default({}),
  sku: varchar('sku', { length: 100 }),
  price: numeric('price', { precision: 10, scale: 2 }).notNull().default('0'),
  oldPrice: numeric('old_price', { precision: 10, scale: 2 }),
  quantity: integer('quantity').notNull().default(0),
  image: varchar('image', { length: 500 }),
  isInStock: boolean('is_in_stock').default(true),
  sortOrder: integer('sort_order').default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
})

export const categories = pgTable('categories', {
  id: serial('id').primaryKey(),
  nameUk: varchar('name_uk', { length: 255 }).notNull(),
  nameRu: varchar('name_ru', { length: 255 }).notNull(),
  // Unique since 3.4.89 (fix 4): a bare slugify used to let two categories
  // share one slug. The matching index + dedup backfill live in db/migrate.sql.
  slug: varchar('slug', { length: 255 }).notNull().unique(),
  descriptionUk: text('description_uk'),
  descriptionRu: text('description_ru'),
  type: varchar('type', { length: 20 }).default('general'),
  parentId: integer('parent_id'),
  image: varchar('image', { length: 255 }),
  isVisible: boolean('is_visible').default(true),
  sortOrder: integer('sort_order').default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
})

export const productCategory = pgTable('product_category', {
  id: serial('id').primaryKey(),
  productId: integer('product_id').notNull(),
  categoryId: integer('category_id').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
})

export const productGroups = pgTable('product_groups', {
  id: serial('id').primaryKey(),
  nameUk: varchar('name_uk', { length: 255 }).notNull(),
  nameRu: varchar('name_ru', { length: 255 }).notNull(),
  // Unique (fix 3): a bare slugify used to let two groups
  // share one slug. The matching index + dedup backfill live in db/migrate.sql.
  slug: varchar('slug', { length: 255 }).notNull().unique(),
  descriptionUk: text('description_uk'),
  descriptionRu: text('description_ru'),
  sortOrder: integer('sort_order').default(0),
  isActive: boolean('is_active').default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
})

export const productGroupItems = pgTable('product_group_items', {
  id: serial('id').primaryKey(),
  productId: integer('product_id').notNull(),
  groupId: integer('group_id').notNull(),
  sortOrder: integer('sort_order').default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
})

export const siteGroups = pgTable('site_groups', {
  id: serial('id').primaryKey(),
  nameUk: varchar('name_uk', { length: 255 }).notNull(),
  nameRu: varchar('name_ru', { length: 255 }).notNull(),
  slug: varchar('slug', { length: 255 }).notNull(),
  isActive: boolean('is_active').default(true),
  sortOrder: integer('sort_order').default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
})

export const marketplaceCategories = pgTable('marketplace_categories', {
  id: serial('id').primaryKey(),
  nameUk: varchar('name_uk', { length: 255 }).notNull(),
  nameRu: varchar('name_ru', { length: 255 }).notNull(),
  parentId: integer('parent_id'),
  isActive: boolean('is_active').default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
})

export const importTasks = pgTable('import_tasks', {
  id: serial('id').primaryKey(),
  fileName: varchar('file_name', { length: 255 }).notNull(),
  sourceType: varchar('source_type', { length: 20 }).notNull().default('local'),
  status: varchar('status', { length: 20 }).default('pending'),
  totalItems: integer('total_items').default(0),
  processedItems: integer('processed_items').default(0),
  successItems: integer('success_items').default(0),
  failedItems: integer('failed_items').default(0),
  errorLog: text('error_log'),
  startedAt: timestamp('started_at', { withTimezone: true }),
  completedAt: timestamp('completed_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
  // Prom.ua shop import (app/actions/prom-import.ts). Added by db/migrate.sql.
  sourceUrl: text('source_url'),
  // Resumable job state for a Prom.ua import: { shopUrl, origin, pending, capped }.
  state: jsonb('state'),
})

export const productCharacteristics = pgTable('product_characteristics', {
  id: serial('id').primaryKey(),
  productId: integer('product_id').notNull(),
  name: varchar('name', { length: 255 }).notNull(),
  value: text('value').notNull(),
  sortOrder: integer('sort_order').default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
})

export const paymentGateways = pgTable('payment_gateways', {
  id: serial('id').primaryKey(),
  code: varchar('code', { length: 30 }).notNull().unique(),
  name: varchar('name', { length: 100 }).notNull(),
  isActive: boolean('is_active').default(false),
  isTestMode: boolean('is_test_mode').default(true),
  config: jsonb('config').notNull().default({}),
  sortOrder: integer('sort_order').default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
})

export const payments = pgTable('payments', {
  id: serial('id').primaryKey(),
  gatewayCode: varchar('gateway_code', { length: 30 }).notNull(),
  orderReference: varchar('order_reference', { length: 100 }).notNull().unique(),
  invoiceId: varchar('invoice_id', { length: 150 }),
  amount: numeric('amount', { precision: 12, scale: 2 }).notNull(),
  currency: varchar('currency', { length: 10 }).notNull().default('UAH'),
  status: varchar('status', { length: 20 }).notNull().default('created'),
  description: text('description'),
  customerName: varchar('customer_name', { length: 255 }),
  customerEmail: varchar('customer_email', { length: 255 }),
  customerPhone: varchar('customer_phone', { length: 50 }),
  paymentUrl: text('payment_url'),
  refundedAmount: numeric('refunded_amount', { precision: 12, scale: 2 }).notNull().default('0'),
  // Amount reserved for a refund whose gateway call has not confirmed yet.
  // refunded_amount/status are written only after gateway success, so a
  // crash between the reserve and the gateway response never blocks a retry:
  // refundPayment reconciles the pending reserve against the gateway
  // (CHECK_STATUS) before trusting it. The admin payments list shows a
  // nonzero pending amount as "refund pending", distinct from a completed
  // refund.
  pendingRefundAmount: numeric('pending_refund_amount', { precision: 12, scale: 2 }).notNull().default('0'),
  pendingRefundAt: timestamp('pending_refund_at', { withTimezone: true }),
  // Real fiscal check URL, when the gateway's API actually returns one for
  // this transaction (WayForPay/Monobank card payments with fiscalization
  // enabled on the merchant's account). Null when unavailable — the order
  // receipt then falls back to a non-fiscal QR pointing at the store.
  receiptUrl: text('receipt_url'),
  rawResponse: jsonb('raw_response'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
})

export const paymentEvents = pgTable('payment_events', {
  id: serial('id').primaryKey(),
  paymentId: integer('payment_id').notNull(),
  type: varchar('type', { length: 30 }).notNull(),
  status: varchar('status', { length: 20 }),
  amount: numeric('amount', { precision: 12, scale: 2 }),
  message: text('message'),
  payload: jsonb('payload'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
})

export const deliveryMethods = pgTable('delivery_methods', {
  id: serial('id').primaryKey(),
  code: varchar('code', { length: 30 }).notNull().unique(),
  name: varchar('name', { length: 100 }).notNull(),
  isActive: boolean('is_active').default(true),
  isRemovable: boolean('is_removable').default(true),
  config: jsonb('config').notNull().default({}),
  sortOrder: integer('sort_order').default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
})

export const paymentMethods = pgTable('payment_methods', {
  id: serial('id').primaryKey(),
  code: varchar('code', { length: 30 }).notNull().unique(),
  name: varchar('name', { length: 100 }).notNull(),
  isActive: boolean('is_active').default(true),
  config: jsonb('config').notNull().default({}),
  sortOrder: integer('sort_order').default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
})

export const customers = pgTable('customers', {
  id: serial('id').primaryKey(),
  firstName: varchar('first_name', { length: 150 }).notNull(),
  lastName: varchar('last_name', { length: 150 }),
  // Live rows are unique on phone (customers_phone_live_unique, FIX-18).
  phone: varchar('phone', { length: 50 }).notNull(),
  email: varchar('email', { length: 255 }),
  reliabilityScore: integer('reliability_score').notNull().default(100),
  ordersCount: integer('orders_count').notNull().default(0),
  totalTurnover: numeric('total_turnover', { precision: 12, scale: 2 }).notNull().default('0'),
  lastOrderDate: timestamp('last_order_date', { withTimezone: true }),
  tags: jsonb('tags').notNull().default([]),
  note: text('note'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
  deletedAt: timestamp('deleted_at', { withTimezone: true }),
})

export const customerContacts = pgTable('customer_contacts', {
  id: serial('id').primaryKey(),
  customerId: integer('customer_id').notNull(),
  type: varchar('type', { length: 30 }).notNull(),
  value: varchar('value', { length: 255 }).notNull(),
  sortOrder: integer('sort_order').default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
})

export const promotions = pgTable('promotions', {
  id: serial('id').primaryKey(),
  type: varchar('type', { length: 20 }).notNull().default('promocode'),
  name: varchar('name', { length: 255 }).notNull(),
  discountType: varchar('discount_type', { length: 20 }).notNull().default('percentage'),
  discountValue: numeric('discount_value', { precision: 12, scale: 2 }).notNull().default('0'),
  promoCode: varchar('promo_code', { length: 80 }),
  targetType: varchar('target_type', { length: 20 }).notNull().default('all'),
  targetGroupIds: jsonb('target_group_ids').notNull().default([]),
  targetProductIds: jsonb('target_product_ids').notNull().default([]),
  usageLimit: integer('usage_limit'),
  minOrderAmount: numeric('min_order_amount', { precision: 12, scale: 2 }),
  noStacking: boolean('no_stacking').notNull().default(false),
  excludeWholesale: boolean('exclude_wholesale').notNull().default(false),
  startsAt: timestamp('starts_at', { withTimezone: true }).notNull().defaultNow(),
  endsAt: timestamp('ends_at', { withTimezone: true }),
  // Popups are off by default: a new campaign must be enabled deliberately.
  isActive: boolean('is_active').notNull().default(false),
  usedCount: integer('used_count').notNull().default(0),
  totalOrdersAmount: numeric('total_orders_amount', { precision: 14, scale: 2 }).notNull().default('0'),
  totalDiscountAmount: numeric('total_discount_amount', { precision: 14, scale: 2 }).notNull().default('0'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
})

/** Рулетка скидок, одна строка (id = 1). Правила — lib/shop/wheel.ts. */
export const discountWheel = pgTable('discount_wheel', {
  id: integer('id').primaryKey().default(1),
  isActive: boolean('is_active').notNull().default(false),
  titleUk: varchar('title_uk', { length: 120 }).notNull().default(''),
  titleRu: varchar('title_ru', { length: 120 }).notNull().default(''),
  textUk: varchar('text_uk', { length: 300 }).notNull().default(''),
  textRu: varchar('text_ru', { length: 300 }).notNull().default(''),
  segments: jsonb('segments').notNull().default([]),
  targetPages: jsonb('target_pages').notNull().default(['all']),
  autoOpen: boolean('auto_open').notNull().default(true),
  delaySeconds: integer('delay_seconds').notNull().default(15),
  /** Days before the same visitor may spin again; 0 = never. */
  repeatDays: integer('repeat_days').notNull().default(30),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

export const wheelSpins = pgTable('wheel_spins', {
  id: serial('id').primaryKey(),
  /** SHA-256 of the visitor cookie. */
  visitorHash: varchar('visitor_hash', { length: 64 }).notNull(),
  /** 'wheel' or the id of a holiday game. */
  game: varchar('game', { length: 32 }).notNull().default('wheel'),
  segmentId: varchar('segment_id', { length: 32 }).notNull(),
  label: varchar('label', { length: 60 }).notNull(),
  promotionId: integer('promotion_id'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

/** IP blacklist: auto-bans for attacks + manual bans. See lib/security/ip-bans.ts. */
export const ipBans = pgTable('ip_bans', {
  id: serial('id').primaryKey(),
  ip: varchar('ip', { length: 64 }).notNull(),
  reason: varchar('reason', { length: 200 }).notNull().default(''),
  /** 'auto' (attack detector) or 'manual' (admin center). */
  source: varchar('source', { length: 16 }).notNull().default('auto'),
  /** Null = permanent ban. */
  bannedUntil: timestamp('banned_until', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  createdBy: text('created_by'),
  /** Auto-bans in a row; each one is longer. */
  hits: integer('hits').notNull().default(0),
})

/** Auto-ban switch and duration in minutes (single row, id = 1). */
export const ipBanSettings = pgTable('ip_ban_settings', {
  id: integer('id').primaryKey().default(1),
  autoBanEnabled: boolean('auto_ban_enabled').notNull().default(true),
  autoBanMinutes: integer('auto_ban_minutes').notNull().default(10),
  alertsEnabled: boolean('alerts_enabled').notNull().default(true),
  botLimitEnabled: boolean('bot_limit_enabled').notNull().default(true),
  botLimitPerMinute: integer('bot_limit_per_minute').notNull().default(120),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

/** Holiday decorations (id 'effects') and mini-games (id of the game). */
export const festiveSettings = pgTable('festive_settings', {
  id: varchar('id', { length: 32 }).primaryKey(),
  config: jsonb('config').notNull().default({}),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

/** Storefront constructor: one 'draft', one 'live', the rest are 'old' versions. */
export const designVersions = pgTable('design_versions', {
  id: serial('id').primaryKey(),
  state: varchar('state', { length: 10 }).$type<'draft' | 'live' | 'old'>().notNull(),
  config: jsonb('config').notNull().default({}),
  author: varchar('author', { length: 120 }),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

// Свои шаблоны конструктора: снимок оформления, блоков и кода под своим именем.
export const designTemplates = pgTable('design_templates', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 80 }).notNull(),
  config: jsonb('config').notNull().default({}),
  author: varchar('author', { length: 120 }),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

// Оформление по расписанию; пустой последний день = насовсем.
export const designPlans = pgTable('design_plans', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 80 }).notNull(),
  config: jsonb('config').notNull().default({}),
  startsOn: varchar('starts_on', { length: 10 }).notNull(),
  endsOn: varchar('ends_on', { length: 10 }).notNull().default(''),
  author: varchar('author', { length: 120 }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

// Свои шрифты конструктора, файл в base64.
export const designFonts = pgTable('design_fonts', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 60 }).notNull(),
  format: varchar('format', { length: 10 }).notNull(),
  variable: boolean('variable').notNull().default(false),
  data: text('data').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

// Показы и нажатия блоков витрины по дням.
export const designClicks = pgTable(
  'design_clicks',
  {
    blockId: varchar('block_id', { length: 24 }).notNull(),
    day: date('day').notNull(),
    views: integer('views').notNull().default(0),
    clicks: integer('clicks').notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.blockId, t.day] })],
)

// Модальная реклама (попапы) на витрине: баннер с настройками показа,
// таргетингом по страницам и встроенной аналитикой (показы/клики/закрытия).
export const modalAds = pgTable('modal_ads', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
  title: varchar('title', { length: 255 }).notNull(),
  body: text('body'),
  imageUrl: varchar('image_url', { length: 500 }),
  buttonText: varchar('button_text', { length: 120 }),
  buttonUrl: varchar('button_url', { length: 500 }),
  // Hex color of the CTA button ('' = theme primary color)
  buttonColor: varchar('button_color', { length: 20 }).notNull().default(''),
  // Where the popup appears: all | home | catalog | product | cart
  targetPages: jsonb('target_pages').notNull().default(['all']),
  // How the popup is triggered: delay | scroll | exit
  triggerType: varchar('trigger_type', { length: 20 }).notNull().default('delay'),
  // delay: seconds before showing; scroll: percent of page scrolled
  triggerValue: integer('trigger_value').notNull().default(5),
  // Frequency capping: every | session | days
  frequency: varchar('frequency', { length: 20 }).notNull().default('session'),
  // For frequency=days: show again after N days
  frequencyDays: integer('frequency_days').notNull().default(7),
  // Visual size of the modal: small | medium | large
  size: varchar('size', { length: 20 }).notNull().default('medium'),
  // Visual theme of the popup: classic | gradient | split | minimal | dark | ticket
  theme: varchar('theme', { length: 20 }).notNull().default('classic'),
  startsAt: timestamp('starts_at', { withTimezone: true }).notNull().defaultNow(),
  endsAt: timestamp('ends_at', { withTimezone: true }),
  // Popups are off by default: a new campaign must be enabled deliberately.
  isActive: boolean('is_active').notNull().default(false),
  // Denormalized analytics counters
  viewsCount: integer('views_count').notNull().default(0),
  clicksCount: integer('clicks_count').notNull().default(0),
  closesCount: integer('closes_count').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
})

// Журнал действий в админ-центре: кто, что и когда сделал (вход, изменение
// товара, настройки и т.д.). Используется вкладкой «Логи» для аудита.
export const adminLogs = pgTable('admin_logs', {
  id: serial('id').primaryKey(),
  userId: text('user_id'),
  userName: varchar('user_name', { length: 255 }),
  userEmail: varchar('user_email', { length: 255 }),
  // login | create | update | delete | toggle | settings | security
  action: varchar('action', { length: 30 }).notNull(),
  // e.g. product, order, user, settings, modal_ad, auth
  entity: varchar('entity', { length: 50 }).notNull(),
  entityId: varchar('entity_id', { length: 100 }),
  details: text('details'),
  ip: varchar('ip', { length: 100 }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
})

// Брошенные корзины: посетитель начал оформление (ввёл контакты на чекауте),
// но не завершил заказ. Админ видит список и может отправить напоминание.
export const abandonedCarts = pgTable('abandoned_carts', {
  id: serial('id').primaryKey(),
  // Random client-side token so the same visitor updates one row, not many.
  token: varchar('token', { length: 64 }).notNull().unique(),
  customerName: varchar('customer_name', { length: 255 }),
  customerPhone: varchar('customer_phone', { length: 50 }),
  customerEmail: varchar('customer_email', { length: 255 }),
  // Snapshot of cart lines: [{ productId, name, price, quantity, image }]
  items: jsonb('items').notNull().default([]),
  itemsTotal: numeric('items_total', { precision: 12, scale: 2 }).notNull().default('0'),
  itemsCount: integer('items_count').notNull().default(0),
  // open -> reminded -> recovered (order placed) | dismissed (admin hid it)
  status: varchar('status', { length: 20 }).notNull().default('open'),
  remindedAt: timestamp('reminded_at', { withTimezone: true }),
  recoveredOrderNumber: varchar('recovered_order_number', { length: 100 }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
})

// Remembers the storefront locale a visitor picked, keyed by sha256(IP), so a
// returning visitor on a different browser/device on the same network isn't
// asked again. See app/actions/locale.ts. Deliberately best-effort: an IP can
// be shared by several people (office/family/mobile carrier) and changes
// when the visitor switches networks.
export const localeByIp = pgTable('locale_by_ip', {
  ip: varchar('ip', { length: 64 }).primaryKey(),
  locale: varchar('locale', { length: 5 }).notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
})

export const promotionUsages = pgTable('promotion_usages', {
  id: serial('id').primaryKey(),
  promotionId: integer('promotion_id').notNull(),
  orderReference: varchar('order_reference', { length: 100 }),
  orderAmount: numeric('order_amount', { precision: 12, scale: 2 }).notNull().default('0'),
  discountAmount: numeric('discount_amount', { precision: 12, scale: 2 }).notNull().default('0'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
})

// Promocode usage reservations (3.4.109): a hold on one usageLimit slot
// while an online order sits unpaid (see lib/shop/promo-usage.ts). The
// reservation holds the SLOT ONLY — no discount/order amounts are stored
// here; at consume time the order's current promo fields are the source of
// truth. Rows are never deleted: status flips active -> consumed | released
// | expired, so the table doubles as the audit trail for held slots.
export const promotionReservations = pgTable('promotion_reservations', {
  id: serial('id').primaryKey(),
  promotionId: integer('promotion_id')
    .notNull()
    .references(() => promotions.id, { onDelete: 'cascade' }),
  orderId: integer('order_id').references(() => orders.id, { onDelete: 'cascade' }),
  orderNumber: varchar('order_number', { length: 100 }).notNull(),
  // active | consumed | released | expired
  status: varchar('status', { length: 20 }).notNull().default('active'),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  consumedAt: timestamp('consumed_at', { withTimezone: true }),
  releasedAt: timestamp('released_at', { withTimezone: true }),
})

export const pages = pgTable('pages', {
  id: serial('id').primaryKey(),
  title: varchar('title', { length: 255 }).notNull(),
  titleRu: varchar('title_ru', { length: 255 }),
  slug: varchar('slug', { length: 255 }).notNull().unique(),
  content: text('content'),
  contentRu: text('content_ru'),
  excerpt: text('excerpt'),
  excerptRu: text('excerpt_ru'),
  coverImage: varchar('cover_image', { length: 500 }),
  template: varchar('template', { length: 30 }).notNull().default('default'),
  status: varchar('status', { length: 20 }).notNull().default('draft'),
  showInMenu: boolean('show_in_menu').notNull().default(false),
  showInFooter: boolean('show_in_footer').notNull().default(false),
  menuTitle: varchar('menu_title', { length: 150 }),
  sortOrder: integer('sort_order').notNull().default(0),
  metaTitle: varchar('meta_title', { length: 255 }),
  metaDescription: text('meta_description'),
  publishedAt: timestamp('published_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
})

export const articleCategories = pgTable('article_categories', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 150 }).notNull(),
  slug: varchar('slug', { length: 150 }).notNull().unique(),
  description: text('description'),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
})

export const articles = pgTable('articles', {
  id: serial('id').primaryKey(),
  title: varchar('title', { length: 255 }).notNull(),
  titleRu: varchar('title_ru', { length: 255 }),
  slug: varchar('slug', { length: 255 }).notNull().unique(),
  categoryId: integer('category_id'),
  excerpt: text('excerpt'),
  excerptRu: text('excerpt_ru'),
  content: text('content'),
  contentRu: text('content_ru'),
  coverImage: varchar('cover_image', { length: 500 }),
  author: varchar('author', { length: 150 }),
  tags: jsonb('tags').notNull().default([]),
  status: varchar('status', { length: 20 }).notNull().default('draft'),
  isFeatured: boolean('is_featured').notNull().default(false),
  viewsCount: integer('views_count').notNull().default(0),
  readingMinutes: integer('reading_minutes').notNull().default(1),
  metaTitle: varchar('meta_title', { length: 255 }),
  metaDescription: text('meta_description'),
  publishedAt: timestamp('published_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
})

export const productReviews = pgTable('product_reviews', {
  id: serial('id').primaryKey(),
  productId: integer('product_id').notNull(),
  authorName: varchar('author_name', { length: 150 }).notNull(),
  authorEmail: varchar('author_email', { length: 255 }),
  rating: integer('rating').notNull().default(5),
  title: varchar('title', { length: 255 }),
  body: text('body').notNull(),
  pros: text('pros'),
  cons: text('cons'),
  status: varchar('status', { length: 20 }).notNull().default('pending'),
  isVerifiedPurchase: boolean('is_verified_purchase').notNull().default(false),
  adminReply: text('admin_reply'),
  helpfulCount: integer('helpful_count').notNull().default(0),
  /** Photos from the customer, shown after moderation. */
  images: jsonb('images').$type<string[]>().notNull().default([]),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
})

// "Tell me when it is back": one row is one letter to send (lib/reminders/stock-alerts.ts).
export const stockAlerts = pgTable('stock_alerts', {
  id: serial('id').primaryKey(),
  productId: integer('product_id')
    .notNull()
    .references(() => products.id, { onDelete: 'cascade' }),
  variantId: integer('variant_id'),
  email: varchar('email', { length: 255 }).notNull(),
  locale: varchar('locale', { length: 5 }).notNull().default('uk'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  sentAt: timestamp('sent_at', { withTimezone: true }),
})

// Addresses that asked for no more reminders; order letters are not affected.
export const mailOptouts = pgTable('mail_optouts', {
  email: varchar('email', { length: 255 }).primaryKey(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

// Storefront customer favorites (wishlist). One row per (user, product).
// Matches db/schema.sql; user_id references the better-auth "user" table,
// which is managed outside the drizzle schema, so no .references() here.
export const userFavorites = pgTable('user_favorites', {
  id: serial('id').primaryKey(),
  userId: text('user_id').notNull(),
  productId: integer('product_id')
    .notNull()
    .references(() => products.id, { onDelete: 'cascade' }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

// Saved delivery addresses for storefront customers. Matches db/schema.sql.
export const userAddresses = pgTable('user_addresses', {
  id: serial('id').primaryKey(),
  userId: text('user_id').notNull(),
  label: varchar('label', { length: 120 }),
  firstName: varchar('first_name', { length: 150 }).notNull(),
  lastName: varchar('last_name', { length: 150 }),
  phone: varchar('phone', { length: 50 }).notNull(),
  deliveryMethod: varchar('delivery_method', { length: 30 }).notNull().default('nova_poshta'),
  city: varchar('city', { length: 255 }),
  cityRef: varchar('city_ref', { length: 120 }),
  branch: varchar('branch', { length: 255 }),
  branchType: varchar('branch_type', { length: 20 }).default('branch'),
  postIndex: varchar('post_index', { length: 20 }),
  isDefault: boolean('is_default').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

export const productQuestions = pgTable('product_questions', {
  id: serial('id').primaryKey(),
  productId: integer('product_id').notNull(),
  authorName: varchar('author_name', { length: 150 }).notNull(),
  authorEmail: varchar('author_email', { length: 255 }),
  question: text('question').notNull(),
  answer: text('answer'),
  status: varchar('status', { length: 20 }).notNull().default('pending'),
  answeredAt: timestamp('answered_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
})

export const roles = pgTable('roles', {
  id: serial('id').primaryKey(),
  code: varchar('code', { length: 40 }).notNull().unique(),
  name: varchar('name', { length: 120 }).notNull(),
  description: text('description'),
  permissions: jsonb('permissions').notNull().default([]),
  isSystem: boolean('is_system').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
})

export const orders = pgTable('orders', {
  id: serial('id').primaryKey(),
  orderNumber: varchar('order_number', { length: 30 }).notNull().unique(),
  status: varchar('status', { length: 20 }).notNull().default('new'),
  customerId: integer('customer_id'),
  customerName: varchar('customer_name', { length: 255 }),
  customerPhone: varchar('customer_phone', { length: 50 }),
  customerEmail: varchar('customer_email', { length: 255 }),
  /** Language the shopper ordered in; order emails use it. */
  locale: varchar('locale', { length: 5 }),
  deliveryMethod: varchar('delivery_method', { length: 40 }),
  deliveryCity: varchar('delivery_city', { length: 255 }),
  deliveryCityRef: varchar('delivery_city_ref', { length: 64 }),
  deliveryBranch: varchar('delivery_branch', { length: 255 }),
  deliveryWarehouseRef: varchar('delivery_warehouse_ref', { length: 64 }),
  deliveryAddress: text('delivery_address'),
  trackingNumber: varchar('tracking_number', { length: 100 }).unique(),
  deliveryStatus: varchar('delivery_status', { length: 100 }),
  paymentMethod: varchar('payment_method', { length: 40 }),
  paymentStatus: varchar('payment_status', { length: 20 }).notNull().default('unpaid'),
  itemsTotal: numeric('items_total', { precision: 12, scale: 2 }).notNull().default('0'),
  deliveryCost: numeric('delivery_cost', { precision: 12, scale: 2 }).notNull().default('0'),
  /** The shop pays for delivery (a cost of 0 alone means "by the carrier's tariff"). */
  deliveryFree: boolean('delivery_free').notNull().default(false),
  discountTotal: numeric('discount_total', { precision: 12, scale: 2 }).notNull().default('0'),
  promoCode: varchar('promo_code', { length: 80 }),
  // Automatic ("type: discount") promotion applied on top of/instead of the
  // manually-entered promoCode above — see findBestAutomaticDiscount in
  // app/actions/promotions.ts. autoDiscountAmount is the slice of
  // discountTotal contributed by this promotion (the rest, if any, comes from
  // promoCode) so fulfillment can record usage against the right promotion(s)
  // without double-counting.
  autoDiscountId: integer('auto_discount_id'),
  autoDiscountAmount: numeric('auto_discount_amount', { precision: 12, scale: 2 }),
  total: numeric('total', { precision: 12, scale: 2 }).notNull().default('0'),
  itemsCount: integer('items_count').notNull().default(0),
  currency: varchar('currency', { length: 10 }).notNull().default('UAH'),
  tags: jsonb('tags').notNull().default([]),
  note: text('note'),
  createdBy: text('created_by'),
  userId: text('user_id'),
  // Idempotency key for one-click orders: the client generates one UUID per
  // modal open; a retried submit with the same key returns the existing order
  // instead of creating a duplicate. NULL for all other order types.
  idempotencyKey: varchar('idempotency_key', { length: 64 }),
  // Guest access token hash (3.4.107, fix 5): SHA-256 hex of the random
  // token held in the pf_last_order cookie. The plaintext token is never
  // stored. NULL for orders created before this release — those are not
  // guest-accessible via cookie, only via the phone-verified lookup.
  guestAccessTokenHash: varchar('guest_access_token_hash', { length: 64 }),
  // True once stock has been restored for this (cancelled) order, so
  // toggling the status back and forth never double-counts the restock.
  stockRestored: boolean('stock_restored').notNull().default(false),
  // When the customer was asked for a review (lib/reminders/reviews.ts).
  reviewRequestAt: timestamp('review_request_at', { withTimezone: true }),
  // Checkbox ПРРО fiscal receipt for this order. fiscalReceiptId is our
  // idempotency UUID (saved before sending, so retries never double-issue);
  // status: pending | done | error; fiscalCode/fiscalUrl from Checkbox.
  fiscalReceiptId: varchar('fiscal_receipt_id', { length: 64 }),
  fiscalStatus: varchar('fiscal_status', { length: 20 }),
  fiscalCode: varchar('fiscal_code', { length: 64 }),
  fiscalUrl: varchar('fiscal_url', { length: 500 }),
  // Marketing attribution captured from the ?utm_* query params present when
  // the customer landed on the site (last-touch: whichever campaign link was
  // most recently opened before checkout). Populated from a client-side
  // cookie at order creation time — see lib/shop/utm.ts. Null when the
  // visitor arrived with no UTM params (direct traffic, organic, etc).
  utmSource: varchar('utm_source', { length: 150 }),
  utmMedium: varchar('utm_medium', { length: 150 }),
  utmCampaign: varchar('utm_campaign', { length: 150 }),
  utmTerm: varchar('utm_term', { length: 150 }),
  utmContent: varchar('utm_content', { length: 150 }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
})

export const orderItems = pgTable('order_items', {
  id: serial('id').primaryKey(),
  orderId: integer('order_id').notNull(),
  productId: integer('product_id'),
  variantId: integer('variant_id'),
  variantLabel: varchar('variant_label', { length: 255 }),
  name: varchar('name', { length: 255 }).notNull(),
  sku: varchar('sku', { length: 100 }),
  image: varchar('image', { length: 500 }),
  price: numeric('price', { precision: 12, scale: 2 }).notNull().default('0'),
  // Purchase-cost snapshot taken at order time, so profit stays accurate even
  // if the product's cost price changes later.
  costPrice: numeric('cost_price', { precision: 12, scale: 2 }),
  quantity: integer('quantity').notNull().default(1),
  total: numeric('total', { precision: 12, scale: 2 }).notNull().default('0'),
  /** Made to order: promised days, 0 = without a term, null = an ordinary line. */
  preorderDays: integer('preorder_days'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  })

export const orderHistory = pgTable('order_history', {
  id: serial('id').primaryKey(),
  orderId: integer('order_id').notNull(),
  type: varchar('type', { length: 30 }).notNull(),
  message: text('message').notNull(),
  actor: varchar('actor', { length: 150 }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
})

export const stockMovements = pgTable('stock_movements', {
  id: serial('id').primaryKey(),
  productId: integer('product_id').notNull(),
  variantId: integer('variant_id'),
  delta: integer('delta').notNull(),
  quantityAfter: integer('quantity_after'),
  reason: varchar('reason', { length: 40 }).notNull(),
  orderId: integer('order_id'),
  actor: varchar('actor', { length: 255 }),
  note: text('note'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
})

export const storeSettings = pgTable('store_settings', {
  id: integer('id').primaryKey().default(1),
  storeName: varchar('store_name', { length: 255 }).notNull().default('Мій магазин'),
  storeDescription: text('store_description'),
  logoUrl: varchar('logo_url', { length: 500 }),
  faviconUrl: varchar('favicon_url', { length: 500 }),
  openCartAfterAdd: boolean('open_cart_after_add').notNull().default(true),
  // Weak-VPS mode: longer storefront query cache (catalog/product/category).
  storefrontCacheEnabled: boolean('storefront_cache_enabled').notNull().default(false),
  // Anti-stealer: bind admin sessions to IP (/24) + User-Agent. Stolen cookies
  // from another machine/browser kill the session (Настройки → Безпека).
  sessionBindingEnabled: boolean('session_binding_enabled').notNull().default(true),
  defaultLocale: varchar('default_locale', { length: 5 }).notNull().default('uk'),
  // First-visit language: 'modal' asks the shopper, 'browser' uses Accept-Language.
  localePromptMode: varchar('locale_prompt_mode', { length: 20 }).notNull().default('browser'),
  activeTemplate: varchar('active_template', { length: 30 }).notNull().default('classic'),
  // Admin panel color theme (Настройки → Дизайн → Тема адмін-панелі).
  adminTheme: varchar('admin_theme', { length: 20 }).notNull().default('teal'),
  social: jsonb('social').notNull().default({}),
  googleAds: jsonb('google_ads').notNull().default({}),
  emailSettings: jsonb('email_settings').notNull().default({}),
  contact: jsonb('contact').notNull().default({}),
  seo: jsonb('seo').notNull().default({}),
  // Уведомления о заказах: email админа + Telegram-бот.
  notifications: jsonb('notifications').notNull().default({}),
  // Вход через Google: OAuth Client ID/Secret, настраивается в админ-центре.
  googleAuth: jsonb('google_auth').notNull().default({}),
  // Hero-блок главной страницы (тексты uk/ru + картинка), Настройки → Главная.
  homeHero: jsonb('home_hero').notNull().default({}),
  // Блок из 4 карточек-преимуществ на главной (доставка/гарантия/оплата/
  // поддержка) — тексты uk/ru, Настройки → Главная страница.
  homeBenefits: jsonb('home_benefits').notNull().default({}),
  // Доп. поля Google Merchant Center фида (категория товара, ставка доставки)
  // — Настройки → Google Ads. См. app/feed/google-merchant.xml/route.ts.
  merchantFeed: jsonb('merchant_feed').notNull().default({}),
  // Минимальная сумма заказа: можно включить/выключить и задать порог,
  // ниже которого оформление заказа на чекауте блокируется.
  minOrder: jsonb('min_order').notNull().default({}),
  // Ручной ввод рекламных расходов для ROAS-отчёта (Админка → Кампанії та ROAS).
  // Одна JSON-настройка: { entries: [{ source, medium, campaign, spend }] } —
  // см. lib/analytics/roas.ts и app/actions/analytics.ts (saveCampaignSpend).
  adsSpend: jsonb('ads_spend').notNull().default({}),
  // Интеграция с Prom.ua (Настройки → Prom): API-токен кабинета продавца,
  // флаги синхронизации цен/наличия/характеристик. См. lib/prom/sync.ts.
  prom: jsonb('prom').notNull().default({}),
  // Хранилище фото товаров (Настройки → Сховище фото): local (диск/Vercel
  // Blob) или S3-совместимый бакет (Cloudflare R2, Backblaze B2, AWS S3).
  // См. lib/storage.ts.
  storage: jsonb('storage').notNull().default({}),
  // ПРРО Checkbox (Настройки → ПРРО Checkbox): лицензия кассы, PIN кассира,
  // автооткрытие смены. См. lib/checkbox.ts.
  checkbox: jsonb('checkbox').notNull().default({}),
  // Онлайн-чат на витрине (Настройки → Онлайн-чат). См. lib/chat/.
  chat: jsonb('chat').notNull().default({}),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
})

// Медиабиблиотека: все загруженные фото магазина с alt-текстами uk/ru.
// Регистрируются при загрузке; существующие фото товаров/категорий
// подтягиваются backfill-ом из админки. См. lib/media.ts.
export const mediaLibrary = pgTable('media_library', {
  id: serial('id').primaryKey(),
  url: varchar('url', { length: 500 }).notNull().unique(),
  altUk: varchar('alt_uk', { length: 500 }).notNull().default(''),
  altRu: varchar('alt_ru', { length: 500 }).notNull().default(''),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
})

export const analyticsEvents = pgTable('analytics_events', {
  id: serial('id').primaryKey(),
  type: varchar('type', { length: 30 }).notNull(),
  path: varchar('path', { length: 500 }),
  productId: integer('product_id'),
  orderId: integer('order_id'),
  amount: numeric('amount', { precision: 12, scale: 2 }),
  sessionId: varchar('session_id', { length: 80 }),
  // BUGFIX: the column exists in db/schema.sql + migrations/004 (varchar 300)
  // and trackEvent writes it, but the Drizzle model was missing it — the only
  // such drift in the whole schema.
  referrer: varchar('referrer', { length: 300 }),
  userAgent: text('user_agent'),
  isBot: boolean('is_bot').notNull().default(false),
  country: varchar('country', { length: 2 }),
  region: varchar('region', { length: 120 }),
  city: varchar('city', { length: 120 }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
})

export const geoCache = pgTable('geo_cache', {
  ipHash: varchar('ip_hash', { length: 64 }).primaryKey(),
  country: varchar('country', { length: 2 }),
  region: varchar('region', { length: 120 }),
  city: varchar('city', { length: 120 }),
  resolvedAt: timestamp('resolved_at', { withTimezone: true }).notNull().defaultNow(),
})

export const schemaMigrations = pgTable(
  'schema_migrations',
  {
    id: integer('id').primaryKey(),
    migrateSqlSha256: varchar('migrate_sql_sha256', { length: 64 }).notNull(),
    appliedAt: timestamp('applied_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [check('schema_migrations_single_row', sql`${table.id} = 1`)],
)

export type Role = typeof roles.$inferSelect
export type Order = typeof orders.$inferSelect
export type OrderItem = typeof orderItems.$inferSelect
export type OrderHistoryEntry = typeof orderHistory.$inferSelect
export type StockMovement = typeof stockMovements.$inferSelect
export type StoreSettingsRow = typeof storeSettings.$inferSelect

export type Page = typeof pages.$inferSelect
export type ArticleCategory = typeof articleCategories.$inferSelect
export type Article = typeof articles.$inferSelect
export type ProductReview = typeof productReviews.$inferSelect
export type ProductQuestion = typeof productQuestions.$inferSelect

export type Promotion = typeof promotions.$inferSelect
export type ModalAd = typeof modalAds.$inferSelect
export type AdminLog = typeof adminLogs.$inferSelect
export type AbandonedCart = typeof abandonedCarts.$inferSelect
export type PromotionUsage = typeof promotionUsages.$inferSelect
export type PromotionReservation = typeof promotionReservations.$inferSelect

export type Customer = typeof customers.$inferSelect
export type CustomerContact = typeof customerContacts.$inferSelect
export type UserFavorite = typeof userFavorites.$inferSelect
export type UserAddress = typeof userAddresses.$inferSelect

export type PaymentGateway = typeof paymentGateways.$inferSelect
export type Payment = typeof payments.$inferSelect
export type PaymentEvent = typeof paymentEvents.$inferSelect
export type DeliveryMethod = typeof deliveryMethods.$inferSelect
export type PaymentMethod = typeof paymentMethods.$inferSelect

export type Product = typeof products.$inferSelect
export type Category = typeof categories.$inferSelect
export type ProductGroup = typeof productGroups.$inferSelect
export type SiteGroup = typeof siteGroups.$inferSelect
export type MarketplaceCategory = typeof marketplaceCategories.$inferSelect
export type ImportTask = typeof importTasks.$inferSelect
export type ProductCharacteristic = typeof productCharacteristics.$inferSelect
