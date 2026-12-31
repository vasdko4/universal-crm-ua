'use server'

import { pool, withDbClient } from '@/lib/db'
import { extractProductSlug } from '@/lib/shop/product-path'
import { revalidatePath, revalidateTag } from 'next/cache'
import { revalidateStorefront } from '@/lib/shop/cache'
import { headers } from 'next/headers'
import { assertPermission, assertWritePermission, getAdminUser, staffTwoFactorSatisfied } from '@/lib/session'
import { clientIpFromHeaders, isRateLimited } from '@/lib/api/rate-limit'
import { detectBot, botName, resolveVisitorGeo } from '@/lib/analytics/visitor'
import { isValidTrackPath, normalizeTrackReferrer } from '@/lib/analytics/track-validation'
import { hasPermission } from '@/lib/permissions'
import type { Locale } from '@/lib/i18n/config'
import {
  buildFunnel,
  buildCheckoutFunnel,
  type SalesFunnel,
  type CheckoutFunnelStage,
} from '@/lib/analytics/funnel'
import { kyivDayBoundary, SHOP_TZ } from '@/lib/shop/promo-dates'
import {
  applySpendChanges,
  mergeSpendIntoReport,
  validateSpendChanges,
  DIRECT_SOURCE_SENTINEL,
  type CampaignReportRow,
} from '@/lib/analytics/roas'
import { getStoreSettingsInternal, normalizeAdsSpend, STORE_SETTINGS_TAG } from '@/lib/store-settings'
import { normDays, normLimit } from '@/lib/api/helpers'
import { auditLog } from '@/lib/audit-log'
import {
  financialOrdersWhere,
  financialPaymentsJoin,
  netItemTotal,
  netOrderTotal,
  ORDER_MONEY_RECEIVED,
  moneyReceivedWhere,
} from '@/lib/analytics/financial'

async function adminLocale(): Promise<Locale> {
  const user = await getAdminUser()
  return user?.locale === 'ru' ? 'ru' : 'uk'
}

function productNameExpr(locale: Locale): string {
  return locale === 'ru'
    ? "COALESCE(NULLIF(p.name_ru, ''), p.name_uk, oi.name)"
    : "COALESCE(NULLIF(p.name_uk, ''), p.name_ru, oi.name)"
}

function categoryNameExpr(locale: Locale): string {
  return locale === 'ru'
    ? "COALESCE(NULLIF(c.name_ru, ''), c.name_uk)"
    : "COALESCE(NULLIF(c.name_uk, ''), c.name_ru)"
}

// getStatsSummary() backs both /admin (dashboard) and /admin/statistics, which
// are gated by different permissions — a 'manager' role has 'dashboard' but
// not 'statistics', for example. Accept either rather than picking one and
// breaking the other page for roles that only have one of the two.
async function assertDashboardOrStatistics() {
  const user = await getAdminUser()
  if (!user) throw new Error('Не авторизовано')
  // Audit P1 (3.4.108): getStatsSummary() backs /admin and /admin/statistics
  // and this was the only getAdminUser caller without a 2FA check —
  // assertPermission/assertWritePermission enforce it everywhere else.
  if (!(await staffTwoFactorSatisfied(user.id))) throw new Error('Потрібен код 2FA')
  if (!hasPermission(user.permissions, 'dashboard') && !hasPermission(user.permissions, 'statistics')) {
    throw new Error('Немає прав доступу: dashboard/statistics')
  }
  return user
}

export type BestsellerRow = {
  productId: number | null
  name: string
  image: string | null
  price: number
  unitsSold: number
  revenue: number
  ordersCount: number
  isPopular: boolean
}

// Real bestsellers computed from paid/completed order items, enriched with the
// product record so we can show image, price and the "top sale" flag.
export async function getBestsellers(limit = 20): Promise<BestsellerRow[]> {
  limit = normLimit(limit, 20)
  await assertPermission('statistics')
  const locale = await adminLocale()
  const res = await pool.query(
    `SELECT
       MAX(oi.product_id) AS product_id,
       (array_agg(${productNameExpr(locale)} ORDER BY oi.id DESC))[1] AS name,
       (array_agg(COALESCE(p.image, oi.image) ORDER BY oi.id DESC))[1] AS image,
       (array_agg(COALESCE(p.price, oi.price) ORDER BY oi.id DESC))[1]::float AS price,
       SUM(oi.quantity)::int AS units_sold,
       SUM(${netItemTotal('oi', 'o')})::float AS revenue,
       COUNT(DISTINCT oi.order_id)::int AS orders_count,
       COALESCE(bool_or(p.is_popular), false) AS is_popular
     FROM order_items oi
     JOIN orders o ON o.id = oi.order_id
     LEFT JOIN products p ON p.id = oi.product_id
     -- BUGFIX: was o.status <> 'cancelled' — unpaid pending_payment orders
     -- inflated bestsellers. Same exclusion as every neighboring report.
     -- Audit P1, 3.4.96: fully-refunded orders also counted as sold here
     -- (refund state lives on payment_status — see lib/analytics/financial).
     WHERE ${financialOrdersWhere('o')}
     -- One row per product: its name, price or photo at sale time may differ.
     GROUP BY COALESCE(oi.product_id::text, 'name:' || oi.name)
     ORDER BY units_sold DESC
     LIMIT $1`,
    [limit],
  )
  return res.rows.map((r) => ({
    productId: r.product_id,
    name: r.name,
    image: r.image,
    price: r.price ?? 0,
    unitsSold: r.units_sold ?? 0,
    revenue: r.revenue ?? 0,
    ordersCount: r.orders_count ?? 0,
    isPopular: r.is_popular ?? false,
  }))
}

export async function toggleProductPopular(productId: number, value: boolean) {
  await assertWritePermission('products')
  await pool.query(`UPDATE products SET is_popular = $1 WHERE id = $2`, [value, productId])
  revalidatePath('/admin/bestsellers')
  revalidatePath('/admin/products')
  revalidateStorefront(productId)
  return { success: true }
}

export type StatsSummary = {
  pageViews: number
  productViews: number
  addToCarts: number
  orders: number
  revenue: number
  /** The part of `revenue` the shop already has (same rule as the dashboard card). */
  receivedRevenue: number
  /** Total purchase cost of sold items over the period. */
  costTotal: number
  /** Net profit: revenue minus purchase costs (закупка). */
  profit: number
  /** Profit margin as a percentage of revenue. */
  profitMargin: number
  /** Order items sold in the period with no cost snapshot — their profit
   *  is unknown, so they are excluded from `profit` (not silently priced
   *  at today's purchase cost). */
  costUnknownItems: number
  visitors: number
  /**
   * visitor → paid order over the period. Previously this was
   * orders / pageviews, which mixed sessions with raw events.
   */
  conversionRate: number
  /** cart → order: orders divided by sessions that added something to the cart. */
  cartConversion: number
  /**
   * Stage-by-stage funnel with comparable units and honest denominators
   * (see lib/analytics/funnel.ts). Use this instead of dividing any two
   * summary counters by hand.
   */
  funnel: SalesFunnel
  /** Product views per visitor — browsing depth, deliberately not a percentage. */
  productViewsPerVisitor: number
  /** Percentage change vs the previous period of the same length (null = no data). */
  trends: {
    pageViews: number | null
    visitors: number | null
    orders: number | null
    revenue: number | null
    profit: number | null
  }
}

export type TimeseriesPoint = { date: string; pageViews: number; visitors: number; orders: number }
export type TopPathRow = {
  path: string
  views: number
  /** Product behind a /product/<slug> path, if it still exists. */
  product?: { name: string; image: string | null } | null
}
export type ReferrerRow = { source: string; visits: number }

function trend(current: number, previous: number): number | null {
  if (previous <= 0) return null
  return ((current - previous) / previous) * 100
}

/**
 * SQL fragment: start of the statistics window — midnight Europe/Kyiv
 * (days - 1) days ago, as an absolute timestamp. `daysParam` is the $n
 * placeholder holding the day count. Every statistics query uses this
 * instead of the rolling `NOW() - days` window, so cards, charts and
 * breakdowns all count exactly the same calendar days: the charts already
 * used Kyiv days while the totals used rolling 24h windows, so one "30
 * days" view disagreed with itself by up to a day of boundary traffic.
 *
 * The window covers exactly `days` calendar days INCLUDING today
 * (audit P1, 3.4.96): days=1 is today only, days=7 is today + the 6 days
 * before it. Subtracting `days` instead of `days - 1` used to include a
 * whole extra day — "Сегодня" summed yesterday + today in every block.
 * The previous-period window is derived from this start ([start - N days,
 * start)), so it is fixed by the same change and needs no separate edit.
 */
function kyivWindowStart(daysParam: string): string {
  return `((date_trunc('day', NOW() AT TIME ZONE 'Europe/Kyiv') - ((${daysParam}::int - 1) || ' days')::interval) AT TIME ZONE 'Europe/Kyiv')`
}

/** Storefront traffic events older than this are deleted by the
 * analytics-retention cron — a previous-period comparison reaching past
 * it would compare against deleted data and report a fake collapse. */
const TRAFFIC_RETENTION_DAYS = 90

export async function getStatsSummary(
  days = 30,
  opts: { humansOnly?: boolean } = {},
): Promise<StatsSummary> {
  days = normDays(days)
  const includeBots = !opts.humansOnly
  await assertDashboardOrStatistics()
  // Traffic counters (pageviews/product views/add-to-cart/visitors) come from
  // analytics_events, which client-side tracking actually writes to.
  //
  // Orders/revenue used to also be read from analytics_events (type='order'),
  // but nothing in the app ever writes an 'order' analytics event — client
  // tracking explicitly never sends order/amount data ("written server-side"
  // per a comment in app/api/track/route.ts), and no server code calls
  // trackEvent with type 'order' either. That silently pinned the "Заказы"
  // and "Выручка за период" summary cards, the conversion rates, and the
  // sales-funnel step to zero forever, even with real sales — while the
  // extended reports below (getRevenueTimeseries, getOrderStatusBreakdown,
  // etc.) correctly read straight from the `orders` table. Now orders/revenue
  // here are computed the same way, from real orders (excluding cancelled and
  // not-yet-paid online orders, consistent with the rest of this file).
  const [trafficRes, ordersRes] = await Promise.all([
    pool.query(
      `SELECT
        COUNT(*) FILTER (WHERE type = 'pageview' AND created_at >= ${kyivWindowStart('$1')} AND ($2::boolean OR NOT is_bot))::int AS page_views,
        COUNT(*) FILTER (WHERE type = 'product_view' AND created_at >= ${kyivWindowStart('$1')} AND ($2::boolean OR NOT is_bot))::int AS product_views,
        COUNT(*) FILTER (WHERE type = 'add_to_cart' AND created_at >= ${kyivWindowStart('$1')} AND ($2::boolean OR NOT is_bot))::int AS add_to_carts,
        COUNT(DISTINCT session_id) FILTER (WHERE type = 'pageview' AND session_id IS NOT NULL AND created_at >= ${kyivWindowStart('$1')} AND ($2::boolean OR NOT is_bot))::int AS visitors,
        -- Funnel stages are counted in unique sessions, not raw events, so
        -- "visitor -> product view" and "product view -> cart" compare like
        -- with like (see lib/analytics/funnel.ts).
        COUNT(DISTINCT session_id) FILTER (WHERE type = 'product_view' AND session_id IS NOT NULL AND created_at >= ${kyivWindowStart('$1')} AND ($2::boolean OR NOT is_bot))::int AS product_view_sessions,
        COUNT(DISTINCT session_id) FILTER (WHERE type = 'add_to_cart' AND session_id IS NOT NULL AND created_at >= ${kyivWindowStart('$1')} AND ($2::boolean OR NOT is_bot))::int AS cart_sessions,
        COUNT(*) FILTER (WHERE type = 'pageview' AND created_at >= (${kyivWindowStart('$1')} - ($1 || ' days')::interval) AND created_at < ${kyivWindowStart('$1')} AND ($2::boolean OR NOT is_bot))::int AS prev_page_views,
        COUNT(DISTINCT session_id) FILTER (WHERE type = 'pageview' AND session_id IS NOT NULL AND created_at >= (${kyivWindowStart('$1')} - ($1 || ' days')::interval) AND created_at < ${kyivWindowStart('$1')} AND ($2::boolean OR NOT is_bot))::int AS prev_visitors
       FROM analytics_events
       WHERE created_at >= (${kyivWindowStart('$1')} - ($1 || ' days')::interval)`,
      [days, includeBots],
    ),
    pool.query(
      `SELECT
        COUNT(*) FILTER (WHERE o.created_at >= ${kyivWindowStart('$1')})::int AS orders,
        -- Net revenue (audit P1, 3.4.96): partially-refunded orders count
        -- at total minus refunded_amount; fully-refunded ones are excluded
        -- by the predicate below, so their refunded_amount never lands here.
        COALESCE(SUM(${netOrderTotal('o', 'p')}) FILTER (WHERE o.created_at >= ${kyivWindowStart('$1')}), 0)::float AS revenue,
        COALESCE(SUM(${netOrderTotal('o', 'p')}) FILTER (WHERE o.created_at >= ${kyivWindowStart('$1')} AND ${moneyReceivedWhere('o')}), 0)::float AS received,
        COUNT(*) FILTER (WHERE o.created_at >= (${kyivWindowStart('$1')} - ($1 || ' days')::interval) AND o.created_at < ${kyivWindowStart('$1')})::int AS prev_orders,
        COALESCE(SUM(${netOrderTotal('o', 'p')}) FILTER (WHERE o.created_at >= (${kyivWindowStart('$1')} - ($1 || ' days')::interval) AND o.created_at < ${kyivWindowStart('$1')}), 0)::float AS prev_revenue,
        -- Refunded sums for the profit query below: profit nets the same
        -- partial refunds (its item sums cannot be allocated per line).
        -- Only partially_refunded orders contribute — fully-refunded ones
        -- are excluded by the predicate, so nothing is subtracted twice.
        COALESCE(SUM(p.refunded_amount) FILTER (WHERE o.created_at >= ${kyivWindowStart('$1')}), 0)::float AS refunded,
        COALESCE(SUM(p.refunded_amount) FILTER (WHERE o.created_at >= (${kyivWindowStart('$1')} - ($1 || ' days')::interval) AND o.created_at < ${kyivWindowStart('$1')}), 0)::float AS prev_refunded
       FROM orders o
       ${financialPaymentsJoin('o', 'p')}
       WHERE ${financialOrdersWhere('o')}
         AND o.created_at >= (${kyivWindowStart('$1')} - ($1 || ' days')::interval)`,
      [days],
    ),
  ])
  const r = { ...trafficRes.rows[0], ...ordersRes.rows[0] }

  // Order-side funnel stages. Kept separate from the revenue query above on
  // purpose: revenue excludes not-yet-paid orders, but the funnel must still
  // count them as *placed* orders (that is exactly where checkout drop-off
  // becomes visible). Cancelled orders are excluded from both.
  const funnelOrdersRes = await pool.query(
    `SELECT
      COUNT(*) FILTER (WHERE status <> 'cancelled')::int AS placed,
      COUNT(*) FILTER (WHERE status <> 'cancelled' AND ${ORDER_MONEY_RECEIVED})::int AS paid,
      COUNT(*) FILTER (WHERE status <> 'cancelled' AND ${ORDER_MONEY_RECEIVED} AND status IN ('shipped', 'done'))::int AS fulfilled
     FROM orders
     WHERE created_at >= ${kyivWindowStart('$1')}`,
    [days],
  )
  const fo = funnelOrdersRes.rows[0] ?? { placed: 0, paid: 0, fulfilled: 0 }

  // Net profit from real order items: sale price minus the purchase-cost
  // snapshot (falls back to the product's current cost for older orders).
  const profitRes = await pool.query(
    `SELECT
      COALESCE(SUM(${netItemTotal('oi', 'o')}) FILTER (WHERE o.created_at >= ${kyivWindowStart('$1')}), 0)::float AS items_revenue,
      -- Profit uses ONLY the cost snapshot stored on the order item.
      -- Falling back to the product's CURRENT cost (the old behaviour)
      -- silently rewrote history whenever a purchase price changed; items
      -- without a snapshot are excluded from profit and counted below.
      COALESCE(SUM(oi.cost_price * oi.quantity) FILTER (WHERE o.created_at >= ${kyivWindowStart('$1')}), 0)::float AS cost_total,
      COALESCE(SUM(${netItemTotal('oi', 'o')} - oi.cost_price * oi.quantity) FILTER (WHERE o.created_at >= ${kyivWindowStart('$1')}), 0)::float AS profit,
      COALESCE(SUM(${netItemTotal('oi', 'o')} - oi.cost_price * oi.quantity) FILTER (WHERE o.created_at >= (${kyivWindowStart('$1')} - ($1 || ' days')::interval) AND o.created_at < ${kyivWindowStart('$1')}), 0)::float AS prev_profit,
      COUNT(*) FILTER (WHERE o.created_at >= ${kyivWindowStart('$1')} AND oi.cost_price IS NULL)::int AS cost_unknown_items
     FROM order_items oi
     JOIN orders o ON o.id = oi.order_id
     -- Audit P1, 3.4.96: fully-refunded orders are excluded (their items
     -- are not sales); partial refunds cannot be allocated to lines, so
     -- the refunded sums from the orders query above are subtracted from
     -- profit in JS instead — see the profit computation below.
     WHERE ${financialOrdersWhere('o')}
       AND o.created_at >= (${kyivWindowStart('$1')} - ($1 || ' days')::interval)`,
    [days],
  )
  const pr = profitRes.rows[0]
  const costTotal = pr.cost_total ?? 0
  // Partial refunds are money back without a matching cost reversal
  // (per-line refund amounts are not tracked): the order-level revenue
  // figures above are already net, so profit nets here too. Fully-refunded
  // orders are excluded from the profit query itself by the financial
  // predicate, and `refunded` only sums partially_refunded ones — so
  // nothing is subtracted twice.
  const refunded = r.refunded ?? 0
  const prevRefunded = r.prev_refunded ?? 0
  const profit = (pr.profit ?? 0) - refunded
  const itemsRevenue = pr.items_revenue ?? 0

  const pageViews = r.page_views ?? 0
  const orders = r.orders ?? 0
  const addToCarts = r.add_to_carts ?? 0
  const revenue = r.revenue ?? 0
  const visitors = r.visitors ?? 0
  const productViews = r.product_views ?? 0
  const funnel = buildFunnel({
    visitors,
    productViewers: r.product_view_sessions ?? 0,
    cartSessions: r.cart_sessions ?? 0,
    orders: fo.placed ?? 0,
    paidOrders: fo.paid ?? 0,
    fulfilledOrders: fo.fulfilled ?? 0,
    productViews,
  })
  const orderStage = funnel.stages.find((s) => s.key === 'orders')
  return {
    pageViews,
    productViews,
    addToCarts,
    orders,
    revenue,
    receivedRevenue: r.received ?? 0,
    costTotal,
    profit,
    // Margin against net revenue: the numerator (profit) is already net of
    // partial refunds, so the denominator must be too.
    profitMargin:
      itemsRevenue - refunded > 0 ? (profit / (itemsRevenue - refunded)) * 100 : 0,
    visitors,
    // visitor -> paid order (was: orders / pageviews).
    conversionRate: funnel.overallConversion ?? 0,
    // cart -> order, measured against sessions that actually had a cart
    // (was: orders / add_to_cart events).
    cartConversion: orderStage?.conversionFromPrev ?? 0,
    funnel,
    productViewsPerVisitor: funnel.productViewsPerVisitor,
    // Traffic trends are only meaningful while the previous window still
    // exists: the retention cron deletes traffic older than 90 days, so a
    // 90-day view would otherwise compare against an empty previous period
    // and report a fake -100%. Orders are never deleted, so their trends
    // are always computed.
    costUnknownItems: pr.cost_unknown_items ?? 0,
    trends: {
      pageViews: days * 2 <= TRAFFIC_RETENTION_DAYS ? trend(pageViews, r.prev_page_views ?? 0) : null,
      visitors: days * 2 <= TRAFFIC_RETENTION_DAYS ? trend(visitors, r.prev_visitors ?? 0) : null,
      orders: trend(orders, r.prev_orders ?? 0),
      revenue: trend(revenue, r.prev_revenue ?? 0),
      profit: trend(profit, (pr.prev_profit ?? 0) - prevRefunded),
    },
  }
}

// Where visitors come from: normalized referrer hosts ("direct" if none).
export async function getTopReferrers(
  days = 30,
  limit = 8,
  opts: { humansOnly?: boolean } = {},
): Promise<ReferrerRow[]> {
  days = normDays(days)
  limit = normLimit(limit, 8)
  await assertPermission('statistics')
  const res = await pool.query(
    `SELECT
       COALESCE(NULLIF(regexp_replace(referrer, '^https?://(www\\.)?([^/]+).*$', '\\2'), ''), 'direct') AS source,
       COUNT(*)::int AS visits
     FROM analytics_events
     WHERE type = 'pageview'
       AND ($3::boolean OR NOT is_bot)
       AND created_at >= ${kyivWindowStart('$1')}
     GROUP BY source
     ORDER BY visits DESC
     LIMIT $2`,
    [days, limit, !opts.humansOnly],
  )
  return res.rows.map((r) => ({ source: r.source, visits: r.visits }))
}

export async function getTimeseries(
  days = 30,
  opts: { humansOnly?: boolean } = {},
): Promise<TimeseriesPoint[]> {
  days = normDays(days)
  await assertPermission('statistics')
  // Pageviews/visitors from analytics_events (actually tracked); orders from
  // the real `orders` table — analytics_events never gets an 'order' event
  // written anywhere, so that column was always zero (see getStatsSummary).
  // Pre-aggregated per day in separate CTEs (not a single 3-way join on date)
  // so per-day event/order counts never fan out against each other.
  const res = await pool.query(
    // BUGFIX: day buckets used to be cut at UTC midnight while the UI formats
    // dates in Europe/Kyiv — an order at 23:30 Kyiv time landed on "tomorrow".
    // All day groupings now use the shop timezone (Kyiv).
    `WITH bounds AS (
       -- Single source of truth for the window start (audit P1, 3.4.96):
       -- an inline copy of the kyivWindowStart arithmetic used to live
       -- here and drifted by the same off-by-one (days=1 yielded 2 dates).
       SELECT ${kyivWindowStart('$1')} AS start_ts
     ),
     days AS (
       SELECT generate_series(
         date_trunc('day', (SELECT start_ts FROM bounds) AT TIME ZONE 'Europe/Kyiv'),
         date_trunc('day', NOW() AT TIME ZONE 'Europe/Kyiv'),
         '1 day'
       ) AS day
     ),
     events_by_day AS (
       SELECT date_trunc('day', created_at AT TIME ZONE 'Europe/Kyiv') AS day,
              COUNT(*) FILTER (WHERE type = 'pageview') AS page_views,
              COUNT(DISTINCT session_id) FILTER (WHERE type = 'pageview' AND session_id IS NOT NULL) AS visitors
       FROM analytics_events, bounds
       WHERE created_at >= bounds.start_ts
         AND ($2::boolean OR NOT is_bot)
       GROUP BY 1
     ),
     orders_by_day AS (
       SELECT date_trunc('day', o.created_at AT TIME ZONE 'Europe/Kyiv') AS day, COUNT(*) AS orders
       FROM orders o, bounds
       WHERE ${financialOrdersWhere('o')}
         AND o.created_at >= bounds.start_ts
       GROUP BY 1
     )
     SELECT
       to_char(d.day, 'YYYY-MM-DD') AS date,
       COALESCE(ev.page_views, 0)::int AS page_views,
       COALESCE(ev.visitors, 0)::int AS visitors,
       COALESCE(ob.orders, 0)::int AS orders
     FROM days d
     LEFT JOIN events_by_day ev ON ev.day = d.day
     LEFT JOIN orders_by_day ob ON ob.day = d.day
     ORDER BY d.day ASC`,
    [days, !opts.humansOnly],
  )
  return res.rows.map((row) => ({
    date: row.date,
    pageViews: row.page_views,
    visitors: row.visitors,
    orders: row.orders,
  }))
}

export async function getTopPaths(
  days = 30,
  limit = 8,
  opts: { humansOnly?: boolean } = {},
): Promise<TopPathRow[]> {
  days = normDays(days)
  limit = normLimit(limit, 8)
  await assertPermission('statistics')
  const res = await pool.query(
    `SELECT path, COUNT(*)::int AS views
     FROM analytics_events
     WHERE type = 'pageview' AND path IS NOT NULL
       AND ($3::boolean OR NOT is_bot)
       AND created_at >= ${kyivWindowStart('$1')}
     GROUP BY path
     ORDER BY views DESC
     LIMIT $2`,
    [days, limit, !opts.humansOnly],
  )
  const rows = res.rows.map((r) => ({ path: r.path as string, views: r.views as number }))
  // Product pages show as a thumbnail + name + link in the dashboard
  // instead of the raw slug, so resolve the slugs behind them.
  const slugs = [
    ...new Set(rows.map((r) => extractProductSlug(r.path)).filter((s): s is string => s !== null)),
  ]
  if (slugs.length === 0) return rows
  const locale = await adminLocale()
  const nameExpr =
    locale === 'ru'
      ? "COALESCE(NULLIF(name_ru, ''), name_uk)"
      : "COALESCE(NULLIF(name_uk, ''), name_ru)"
  const found = await pool.query(
    `SELECT slug, ${nameExpr} AS name, image
     FROM products
     WHERE slug = ANY($1::text[]) AND deleted_at IS NULL`,
    [slugs],
  )
  const bySlug = new Map<string, { name: string; image: string | null }>(
    found.rows.map((r) => [
      r.slug as string,
      { name: (r.name as string) || '', image: (r.image as string) || null },
    ]),
  )
  return rows.map((r) => {
    const slug = extractProductSlug(r.path)
    const product = slug ? (bySlug.get(slug) ?? null) : null
    return { ...r, product: product && product.name ? product : null }
  })
}

/* --------------------- Visitor detail: bots vs humans + geo --------------------- */

export type VisitorSplit = {
  humans: { visitors: number; pageViews: number }
  bots: { visitors: number; pageViews: number }
}

// Humans vs bots, counted from pageview events. Visitors = unique sessions.
export async function getVisitorSplit(days = 30): Promise<VisitorSplit> {
  days = normDays(days)
  await assertPermission('statistics')
  const res = await pool.query(
    `SELECT
      COUNT(DISTINCT session_id) FILTER (WHERE NOT is_bot AND session_id IS NOT NULL)::int AS human_visitors,
      COUNT(*) FILTER (WHERE NOT is_bot)::int AS human_views,
      COUNT(DISTINCT session_id) FILTER (WHERE is_bot AND session_id IS NOT NULL)::int AS bot_visitors,
      COUNT(*) FILTER (WHERE is_bot)::int AS bot_views
     FROM analytics_events
     WHERE type = 'pageview'
       AND created_at >= ${kyivWindowStart('$1')}`,
    [days],
  )
  const r = res.rows[0] ?? {}
  return {
    humans: { visitors: r.human_visitors ?? 0, pageViews: r.human_views ?? 0 },
    bots: { visitors: r.bot_visitors ?? 0, pageViews: r.bot_views ?? 0 },
  }
}

export type BotRow = { name: string; hits: number }

// Top bots by hits, classified with the same patterns as the tracker
// (lib/analytics/visitor.ts) so the dashboard and the data agree.
export async function getTopBots(days = 30, limit = 8): Promise<BotRow[]> {
  days = normDays(days)
  limit = normLimit(limit, 8)
  await assertPermission('statistics')
  const res = await pool.query(
    `SELECT user_agent, COUNT(*)::int AS hits
     FROM analytics_events
     WHERE type = 'pageview' AND is_bot AND user_agent IS NOT NULL
       AND created_at >= ${kyivWindowStart('$1')}
     GROUP BY user_agent
     ORDER BY hits DESC
     LIMIT 50`,
    [days],
  )
  const byName = new Map<string, number>()
  for (const row of res.rows as Array<{ user_agent: string; hits: number }>) {
    const name = botName(row.user_agent) ?? 'Other bot'
    byName.set(name, (byName.get(name) ?? 0) + row.hits)
  }
  return [...byName.entries()]
    .map(([name, hits]) => ({ name, hits }))
    .sort((a, b) => b.hits - a.hits)
    .slice(0, limit)
}

export type GeoRow = { label: string; visitors: number; pageViews: number }
export type GeoStats = {
  countries: GeoRow[]
  regions: GeoRow[]
  cities: GeoRow[]
  unknown: { visitors: number; pageViews: number }
}

// Geography of HUMAN pageview traffic (bots skew geo, so they are excluded).
// Historical events written before geo capture show up under `unknown`.
export async function getGeoStats(days = 30, limit = 10): Promise<GeoStats> {
  days = normDays(days)
  limit = normLimit(limit, 10)
  await assertPermission('statistics')
  const [countriesRes, regionsRes, citiesRes, unknownRes] = await Promise.all([
    pool.query(
      `SELECT country AS label,
        COUNT(DISTINCT session_id) FILTER (WHERE session_id IS NOT NULL)::int AS visitors,
        COUNT(*)::int AS page_views
       FROM analytics_events
       WHERE type = 'pageview' AND NOT is_bot AND country IS NOT NULL
         AND created_at >= ${kyivWindowStart('$1')}
       GROUP BY country ORDER BY page_views DESC LIMIT $2`,
      [days, limit],
    ),
    pool.query(
      `SELECT region AS label,
        COUNT(DISTINCT session_id) FILTER (WHERE session_id IS NOT NULL)::int AS visitors,
        COUNT(*)::int AS page_views
       FROM analytics_events
       WHERE type = 'pageview' AND NOT is_bot AND region IS NOT NULL
         AND created_at >= ${kyivWindowStart('$1')}
       GROUP BY region ORDER BY page_views DESC LIMIT $2`,
      [days, limit],
    ),
    pool.query(
      `SELECT city AS label,
        COUNT(DISTINCT session_id) FILTER (WHERE session_id IS NOT NULL)::int AS visitors,
        COUNT(*)::int AS page_views
       FROM analytics_events
       WHERE type = 'pageview' AND NOT is_bot AND city IS NOT NULL
         AND created_at >= ${kyivWindowStart('$1')}
       GROUP BY city ORDER BY page_views DESC LIMIT $2`,
      [days, limit],
    ),
    pool.query(
      `SELECT
        COUNT(DISTINCT session_id) FILTER (WHERE session_id IS NOT NULL)::int AS visitors,
        COUNT(*)::int AS page_views
       FROM analytics_events
       WHERE type = 'pageview' AND NOT is_bot AND country IS NULL
         AND created_at >= ${kyivWindowStart('$1')}`,
      [days],
    ),
  ])
  const map = (rows: Array<{ label: string; visitors: number; page_views: number }>): GeoRow[] =>
    rows.map((r) => ({ label: r.label, visitors: r.visitors, pageViews: r.page_views }))
  const u = unknownRes.rows[0] ?? {}
  return {
    countries: map(countriesRes.rows),
    regions: map(regionsRes.rows),
    cities: map(citiesRes.rows),
    unknown: { visitors: u.visitors ?? 0, pageViews: u.page_views ?? 0 },
  }
}

// Whitelisted event types — anything else is rejected to keep the table clean.
const ALLOWED_EVENT_TYPES = new Set(['pageview', 'product_view', 'add_to_cart'])

// Public tracker (called from storefront or other apps via API).
export async function trackEvent(input: {
  type: string
  path?: string
  productId?: number
  orderId?: number
  amount?: number
  sessionId?: string
  referrer?: string
}) {
  // BUGFIX: public action with no rate limit — anyone could flood
  // analytics_events with INSERTs and inflate products.views_count.
  const h = await headers()
  const ip = clientIpFromHeaders(h)
  if (await isRateLimited('analytics-track', ip, 120)) {
    return { success: false, error: 'Too many requests' }
  }
  if (!ALLOWED_EVENT_TYPES.has(input.type)) {
    return { success: false, error: 'Неизвестный тип события' }
  }
  // Defense in depth (the route checks this too): shop pathnames always
  // start with '/'; an absolute URL or garbage is a forgery attempt aimed
  // at the top-paths report.
  if (typeof input.path === 'string' && !isValidTrackPath(input.path)) {
    return { success: false, error: 'Неверный путь события' }
  }
  const path = typeof input.path === 'string' ? input.path.slice(0, 500) : null
  // Visitors without localStorage all send the literal 'anonymous' id —
  // storing it would collapse every one of them into a single fake
  // "visitor" in DISTINCT session counts. NULL keeps their pageviews
  // counted while excluding them from the visitor count.
  const sessionId =
    typeof input.sessionId === 'string' && input.sessionId !== 'anonymous'
      ? input.sessionId.slice(0, 64)
      : null
  // Client-supplied referrer is untrusted: keep it only when it parses as
  // an http(s) URL (see normalizeTrackReferrer — the request's own Referer
  // header would be the shop page itself, not the traffic source).
  const referrer = normalizeTrackReferrer(input.referrer)
  const productId =
    Number.isInteger(input.productId) && (input.productId as number) >= 1 ? input.productId : null
  // Visitor detail: bot detection from User-Agent and geo (country from
  // Cloudflare fast path, region/city via cached lookup). Resolved inline —
  // resolveVisitorGeo never throws and respects an external API budget.
  const userAgent = h.get('user-agent')?.slice(0, 500) ?? null
  const { isBot } = detectBot(userAgent)
  const geo = await resolveVisitorGeo(ip, h.get('cf-ipcountry'))
  // Public tracker: never persist client-supplied orderId/amount. Revenue
  // stats are read from the orders table, not analytics_events.
  await pool.query(
    `INSERT INTO analytics_events (type, path, product_id, order_id, amount, session_id, referrer,
       user_agent, is_bot, country, region, city)
     VALUES ($1, $2, $3, NULL, NULL, $4, $5, $6, $7, $8, $9, $10)`,
    [input.type, path, productId, sessionId, referrer, userAgent, isBot, geo.country, geo.region, geo.city],
  )
  // Keep the denormalized per-product view counter in sync for quick sorting.
  // Bots are recorded in analytics_events (is_bot) but must not inflate the
  // counter the storefront sorts 'popular' by.
  if (input.type === 'product_view' && productId && !isBot) {
    await pool.query(
      `UPDATE products SET views_count = COALESCE(views_count, 0) + 1 WHERE id = $1`,
      [productId],
    )
  }
  return { success: true }
}

/* --------------------- Extended store statistics (admin) --------------------- */

export type RevenuePoint = { date: string; revenue: number; profit: number; orders: number }

// Daily revenue/profit/orders from real orders (not analytics events).
export async function getRevenueTimeseries(days = 30): Promise<RevenuePoint[]> {
  days = normDays(days)
  await assertPermission('statistics')
  const res = await pool.query(
    `SELECT
      to_char(d.day, 'YYYY-MM-DD') AS date,
      -- Net revenue (audit P1, 3.4.96): partially-refunded orders count at
      -- total minus refunded_amount; fully-refunded ones never join in.
      COALESCE(SUM(${netOrderTotal('o', 'p')}) FILTER (WHERE o.id IS NOT NULL), 0)::float AS revenue,
      -- Net profit: per-order item profit minus the order's refunded amount
      -- (same treatment as getStatsSummary — per-line refunds are not
      -- tracked). Each order contributes its refund exactly once: the
      -- orders/payments/lateral joins are all 1:1 per (day, order).
      COALESCE(SUM(op.profit), 0)::float - COALESCE(SUM(p.refunded_amount), 0)::float AS profit,
      COUNT(DISTINCT o.id)::int AS orders
     FROM generate_series(
       -- Same window start as every other report (audit P1, 3.4.96): the
       -- old inline copy subtracted absolute time before truncating and
       -- yielded N+1 dates, like the other two copies of this expression.
       date_trunc('day', (${kyivWindowStart('$1')}) AT TIME ZONE 'Europe/Kyiv'),
       date_trunc('day', NOW() AT TIME ZONE 'Europe/Kyiv'),
       '1 day'
     ) AS d(day)
     LEFT JOIN orders o
       ON date_trunc('day', o.created_at AT TIME ZONE 'Europe/Kyiv') = d.day
      AND ${financialOrdersWhere('o')}
     ${financialPaymentsJoin('o', 'p')}
     LEFT JOIN LATERAL (
       -- Snapshot-only cost, same rule as getStatsSummary: items without a
       -- cost snapshot contribute no profit instead of today's cost.
       SELECT SUM(${netItemTotal('oi', 'o')} - oi.cost_price * oi.quantity) AS profit
       FROM order_items oi
       WHERE oi.order_id = o.id
     ) op ON TRUE
     GROUP BY d.day
     ORDER BY d.day ASC`,
    [days],
  )
  return res.rows.map((r) => ({
    date: r.date,
    revenue: r.revenue ?? 0,
    profit: r.profit ?? 0,
    orders: r.orders ?? 0,
  }))
}

export type OrderStatusRow = { status: string; count: number; total: number }

export async function getOrderStatusBreakdown(days = 30): Promise<OrderStatusRow[]> {
  days = normDays(days)
  await assertPermission('statistics')
  const res = await pool.query(
    `SELECT status, COUNT(*)::int AS count, COALESCE(SUM(total), 0)::float AS total
     FROM orders
     WHERE created_at >= ${kyivWindowStart('$1')}
     GROUP BY status
     ORDER BY count DESC`,
    [days],
  )
  return res.rows.map((r) => ({ status: r.status, count: r.count, total: r.total }))
}

export type MethodBreakdownRow = { method: string; count: number; total: number }

export async function getDeliveryBreakdown(days = 30): Promise<MethodBreakdownRow[]> {
  days = normDays(days)
  await assertPermission('statistics')
  const res = await pool.query(
    `SELECT COALESCE(NULLIF(o.delivery_method, ''), 'unspecified') AS method,
            COUNT(*)::int AS count, COALESCE(SUM(${netOrderTotal('o', 'p')}), 0)::float AS total
     FROM orders o
     ${financialPaymentsJoin('o', 'p')}
     WHERE o.created_at >= ${kyivWindowStart('$1')}
       AND ${financialOrdersWhere('o')}
     GROUP BY 1 ORDER BY count DESC`,
    [days],
  )
  return res.rows.map((r) => ({ method: r.method, count: r.count, total: r.total }))
}

export async function getPaymentBreakdown(days = 30): Promise<MethodBreakdownRow[]> {
  days = normDays(days)
  await assertPermission('statistics')
  const res = await pool.query(
    `SELECT COALESCE(NULLIF(o.payment_method, ''), 'unspecified') AS method,
            COUNT(*)::int AS count, COALESCE(SUM(${netOrderTotal('o', 'p')}), 0)::float AS total
     FROM orders o
     ${financialPaymentsJoin('o', 'p')}
     WHERE o.created_at >= ${kyivWindowStart('$1')}
       AND ${financialOrdersWhere('o')}
     GROUP BY 1 ORDER BY count DESC`,
    [days],
  )
  return res.rows.map((r) => ({ method: r.method, count: r.count, total: r.total }))
}

export type TopProductRow = {
  productId: number | null
  name: string
  image: string | null
  unitsSold: number
  revenue: number
  profit: number
}

// Top products by revenue for the selected period.
export async function getTopProductsPeriod(days = 30, limit = 10): Promise<TopProductRow[]> {
  days = normDays(days)
  limit = normLimit(limit, 10)
  await assertPermission('statistics')
  const locale = await adminLocale()
  const res = await pool.query(
    `SELECT
       MAX(oi.product_id) AS product_id,
       (array_agg(${productNameExpr(locale)} ORDER BY oi.id DESC))[1] AS name,
       (array_agg(COALESCE(p.image, oi.image) ORDER BY oi.id DESC))[1] AS image,
       SUM(oi.quantity)::int AS units_sold,
       SUM(${netItemTotal('oi', 'o')})::float AS revenue,
       SUM(${netItemTotal('oi', 'o')} - oi.cost_price * oi.quantity)::float AS profit
     FROM order_items oi
     JOIN orders o ON o.id = oi.order_id
     LEFT JOIN products p ON p.id = oi.product_id
     -- Audit P1, 3.4.96: fully-refunded orders are not sales. Item-level
     -- sums cannot be netted for partial refunds (per-line amounts are
     -- not tracked) — the order-level figures are the authoritative ones.
     WHERE ${financialOrdersWhere('o')}
       AND o.created_at >= ${kyivWindowStart('$1')}
     GROUP BY COALESCE(oi.product_id::text, 'name:' || oi.name)
     ORDER BY revenue DESC
     LIMIT $2`,
    [days, limit],
  )
  return res.rows.map((r) => ({
    productId: r.product_id,
    name: r.name,
    image: r.image,
    unitsSold: r.units_sold ?? 0,
    revenue: r.revenue ?? 0,
    profit: r.profit ?? 0,
  }))
}

export type CategorySalesRow = { name: string; unitsSold: number; revenue: number }

// Revenue per category over the period (products may sit in multiple categories —
// we attribute the sale to each linked category once).
export async function getCategorySales(days = 30, limit = 8): Promise<CategorySalesRow[]> {
  days = normDays(days)
  limit = normLimit(limit, 8)
  await assertPermission('statistics')
  const locale = await adminLocale()
  const res = await pool.query(
    `SELECT
       ${categoryNameExpr(locale)} AS name,
       SUM(oi.quantity)::int AS units_sold,
       SUM(${netItemTotal('oi', 'o')})::float AS revenue
     FROM order_items oi
     JOIN orders o ON o.id = oi.order_id
     JOIN product_category pc ON pc.product_id = oi.product_id
     JOIN categories c ON c.id = pc.category_id
     -- Audit P1, 3.4.96: fully-refunded orders are not sales (see the
     -- same note on getTopProductsPeriod for partial refunds).
     WHERE ${financialOrdersWhere('o')}
       AND o.created_at >= ${kyivWindowStart('$1')}
     GROUP BY c.id, c.name_ru, c.name_uk
     ORDER BY revenue DESC
     LIMIT $2`,
    [days, limit],
  )
  return res.rows.map((r) => ({ name: r.name, unitsSold: r.units_sold ?? 0, revenue: r.revenue ?? 0 }))
}

export type CustomerInsights = {
  totalOrders: number
  uniqueCustomers: number
  newCustomers: number
  returningCustomers: number
  avgOrderValue: number
  avgItemsPerOrder: number
  topCustomers: { name: string; phone: string; orders: number; total: number }[]
}

export async function getCustomerInsights(days = 30): Promise<CustomerInsights> {
  days = normDays(days)
  const user = await assertPermission('statistics')
  // Phone numbers belong to the customers section; without it only the name is shown.
  const showPhones = hasPermission(user.permissions, 'customers')
  const [agg, top] = await Promise.all([
    pool.query(
      `WITH period_orders AS (
         -- Audit P1, 3.4.96: net_total carries the order value minus
         -- refunds (partially-refunded orders count at net value).
         SELECT o.*, ${netOrderTotal('o', 'p')} AS net_total
         FROM orders o
         ${financialPaymentsJoin('o', 'p')}
         WHERE o.created_at >= ${kyivWindowStart('$1')}
           AND ${financialOrdersWhere('o')}
       ),
       customer_first AS (
         -- A fully-refunded first order does not make the customer "new":
         -- the refund voids the sale, so it cannot be their first order.
         SELECT o.customer_phone, MIN(o.created_at) AS first_order
         FROM orders o
         WHERE ${financialOrdersWhere('o')}
         GROUP BY o.customer_phone
       )
       SELECT
         (SELECT COUNT(*) FROM period_orders)::int AS total_orders,
         (SELECT COUNT(DISTINCT customer_phone) FROM period_orders)::int AS unique_customers,
         (SELECT COUNT(*) FROM customer_first
           WHERE first_order >= ${kyivWindowStart('$1')})::int AS new_customers,
         COALESCE((SELECT AVG(net_total) FROM period_orders), 0)::float AS avg_order_value,
         COALESCE((SELECT AVG(items_count) FROM period_orders), 0)::float AS avg_items`,
      [days],
    ),
    pool.query(
      // One person may sign orders differently: the phone is the customer.
      `SELECT (array_agg(o.customer_name ORDER BY o.created_at DESC))[1] AS name,
              MAX(o.customer_phone) AS phone,
              COUNT(*)::int AS orders, COALESCE(SUM(${netOrderTotal('o', 'p')}), 0)::float AS total
       FROM orders o
       ${financialPaymentsJoin('o', 'p')}
       WHERE o.created_at >= ${kyivWindowStart('$1')}
         AND ${financialOrdersWhere('o')}
       GROUP BY COALESCE(NULLIF(o.customer_phone, ''), o.customer_name)
       ORDER BY total DESC
       LIMIT 5`,
      [days],
    ),
  ])
  const a = agg.rows[0]
  const uniqueCustomers = a.unique_customers ?? 0
  const newCustomers = Math.min(a.new_customers ?? 0, uniqueCustomers)
  return {
    totalOrders: a.total_orders ?? 0,
    uniqueCustomers,
    newCustomers,
    returningCustomers: Math.max(uniqueCustomers - newCustomers, 0),
    avgOrderValue: a.avg_order_value ?? 0,
    avgItemsPerOrder: a.avg_items ?? 0,
    topCustomers: top.rows.map((r) => ({
      name: r.name ?? '—',
      phone: showPhones ? (r.phone ?? '') : '',
      orders: r.orders,
      total: r.total,
    })),
  }
}

export type WeekdayRow = { weekday: number; orders: number; revenue: number }

// Orders per day of week (1 = Monday ... 7 = Sunday).
export async function getWeekdayActivity(days = 30): Promise<WeekdayRow[]> {
  days = normDays(days)
  await assertPermission('statistics')
  const res = await pool.query(
    `SELECT EXTRACT(ISODOW FROM o.created_at AT TIME ZONE 'Europe/Kyiv')::int AS weekday,
            COUNT(*)::int AS orders, COALESCE(SUM(${netOrderTotal('o', 'p')}), 0)::float AS revenue
     FROM orders o
     ${financialPaymentsJoin('o', 'p')}
     WHERE o.created_at >= ${kyivWindowStart('$1')}
       AND ${financialOrdersWhere('o')}
     GROUP BY 1 ORDER BY 1`,
    [days],
  )
  const map = new Map(res.rows.map((r) => [r.weekday, r]))
  return Array.from({ length: 7 }, (_, i) => {
    const row = map.get(i + 1)
    return { weekday: i + 1, orders: row?.orders ?? 0, revenue: row?.revenue ?? 0 }
  })
}

export type AbandonedCartStats = { count: number; total: number }

export async function getAbandonedCartStats(days = 30): Promise<AbandonedCartStats> {
  days = normDays(days)
  await assertPermission('statistics')
  const res = await pool.query(
    `SELECT COUNT(*)::int AS count, COALESCE(SUM(items_total), 0)::float AS total
     FROM abandoned_carts
     WHERE created_at >= ${kyivWindowStart('$1')}
       AND (status IN ('reminded', 'recovered')
            OR (status = 'open' AND updated_at < NOW() - INTERVAL '30 minutes'))`,
    [days],
  ).catch(() => ({ rows: [{ count: 0, total: 0 }] }))
  return { count: res.rows[0].count ?? 0, total: res.rows[0].total ?? 0 }
}

/* --------------------- Statistics reset --------------------- */

/**
 * Clears collected storefront traffic statistics: every analytics_events
 * row, the geo cache, and the denormalized per-product view counters.
 *
 * Deliberately does NOT touch orders, customers, or abandoned carts:
 * revenue, profit, order and customer blocks are computed from real
 * business data, not from traffic events, so they stay intact and the
 * dashboard keeps showing true sales after a reset. Only the traffic
 * side (visitors, pageviews, funnel traffic stages, top pages, sources,
 * bots, geo) goes back to zero.
 *
 * Gated by the 'settings' permission (not just 'statistics'): wiping
 * data is destructive and must not be available to a statistics viewer.
 * The reset is written to the audit log with the deleted counts.
 */
export async function resetAnalyticsTraffic(): Promise<{
  success: boolean
  eventsDeleted?: number
  geoDeleted?: number
  productsReset?: number
  error?: string
}> {
  const user = await assertWritePermission('settings')
  try {
    const { events, geo, products } = await withDbClient(async (client) => ({
      events: await client.query('DELETE FROM analytics_events'),
      geo: await client.query('DELETE FROM geo_cache'),
      products: await client.query(
        'UPDATE products SET views_count = 0 WHERE views_count IS NOT NULL AND views_count <> 0',
      ),
    }))
    const eventsDeleted = events.rowCount ?? 0
    const geoDeleted = geo.rowCount ?? 0
    const productsReset = products.rowCount ?? 0
    void auditLog({
      userId: user.id,
      userName: user.name,
      userEmail: user.email,
      action: 'delete',
      entity: 'analytics',
      details: `Statistics reset: ${eventsDeleted} analytics events, ${geoDeleted} geo cache rows deleted, ${productsReset} product view counters zeroed. Orders and revenue untouched.`,
    })
    revalidatePath('/admin/statistics')
    return { success: true, eventsDeleted, geoDeleted, productsReset }
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : 'Reset failed' }
  }
}

/* --------------------- Per-product analytics (admin) --------------------- */

export type ProductAnalytics = {
  views: number
  addToCarts: number
  unitsSold: number
  revenue: number
  ordersCount: number
  cartRate: number // add_to_cart / views
  purchaseRate: number // orders / views
}

// Aggregated funnel for a single product over the given period (days).
export async function getProductAnalytics(productId: number, days = 30): Promise<ProductAnalytics> {
  days = normDays(days)
  await assertPermission('products')
  const [events, sales] = await Promise.all([
    pool.query(
      `SELECT
        COUNT(*) FILTER (WHERE type = 'product_view')::int AS views,
        COUNT(*) FILTER (WHERE type = 'add_to_cart')::int AS add_to_carts
       FROM analytics_events
       WHERE product_id = $1 AND created_at >= NOW() - ($2 || ' days')::interval`,
      [productId, days],
    ),
    pool.query(
      `SELECT
        COALESCE(SUM(oi.quantity), 0)::int AS units_sold,
        COALESCE(SUM(${netItemTotal('oi', 'o')}), 0)::float AS revenue,
        COUNT(DISTINCT oi.order_id)::int AS orders_count
       FROM order_items oi
       JOIN orders o ON o.id = oi.order_id
       WHERE oi.product_id = $1
         -- BUGFIX: was o.status <> 'cancelled' — unpaid pending_payment
         -- orders inflated per-product sales. Same exclusion as every
         -- neighboring report (see getBestsellers). Audit P1, 3.4.96:
         -- fully-refunded orders are not sales either (item-level sums
         -- cannot be netted for partial refunds — see getTopProductsPeriod).
         AND ${financialOrdersWhere('o')}
         AND o.created_at >= NOW() - ($2 || ' days')::interval`,
      [productId, days],
    ),
  ])
  const e = events.rows[0]
  const s = sales.rows[0]
  const views = e.views ?? 0
  const addToCarts = e.add_to_carts ?? 0
  const ordersCount = s.orders_count ?? 0
  return {
    views,
    addToCarts,
    unitsSold: s.units_sold ?? 0,
    revenue: s.revenue ?? 0,
    ordersCount,
    cartRate: views > 0 ? (addToCarts / views) * 100 : 0,
    purchaseRate: views > 0 ? (ordersCount / views) * 100 : 0,
  }
}

// Views per product over the period — used for the admin products table column.
export async function getProductViewCounts(
  productIds: number[],
  days = 30,
): Promise<Record<number, number>> {
  days = normDays(days)
  await assertPermission('products')
  if (!productIds.length) return {}
  const res = await pool.query(
    `SELECT product_id, COUNT(*)::int AS views
     FROM analytics_events
     WHERE type = 'product_view'
       AND product_id = ANY($1::int[])
       AND created_at >= NOW() - ($2 || ' days')::interval
     GROUP BY product_id`,
    [productIds, days],
  )
  const map: Record<number, number> = {}
  for (const row of res.rows) map[row.product_id] = row.views
  return map
}

/* --------------------- Campaign ROAS report (admin) --------------------- */

export type { CampaignReportRow }

function validDateStr(value: string | undefined): value is string {
  if (typeof value !== 'string') return false
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [y, m, d] = value.split('-').map(Number)
  if (m < 1 || m > 12 || d < 1 || d > 31) return false
  // Reject impossible dates (e.g. 2026-02-30) instead of silently rolling over.
  const dt = new Date(Date.UTC(y, m - 1, d))
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d
}

/**
 * Normalizes the from/to date filter (YYYY-MM-DD, Europe/Kyiv calendar days).
 * Garbage falls back to the last 30 Kyiv days; a swapped range is flipped.
 */
function parseDateRange(
  fromRaw: string | undefined,
  toRaw: string | undefined,
): { from: string; to: string; fromTs: Date; toTs: Date } {
  const todayKyiv = new Intl.DateTimeFormat('en-CA', {
    timeZone: SHOP_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date()) // YYYY-MM-DD
  let from = validDateStr(fromRaw) ? fromRaw : null
  let to = validDateStr(toRaw) ? toRaw : null
  if (!from || !to) {
    const d = new Date(todayKyiv + 'T00:00:00Z')
    d.setUTCDate(d.getUTCDate() - 29)
    from = from ?? d.toISOString().slice(0, 10)
    to = to ?? todayKyiv
  }
  if (from > to) [from, to] = [to, from]
  return { from, to, fromTs: kyivDayBoundary(from, false), toTs: kyivDayBoundary(to, true) }
}

export type CampaignReportResult = {
  from: string
  to: string
  rows: CampaignReportRow[]
  totals: { orders: number; revenue: number; spend: number | null; roas: number | null }
}

/**
 * Campaign -> orders -> ROAS report. Attribution is last-touch from the
 * orders.utm_* columns (captured from the landing URL, see lib/shop/utm.ts).
 * Only orders that can actually produce revenue count: cancelled and
 * not-yet-paid online orders are excluded, consistent with the other reports
 * in this file.
 */
export async function getCampaignReport(
  fromRaw?: string,
  toRaw?: string,
): Promise<CampaignReportResult> {
  await assertPermission('statistics')
  const { from, to, fromTs, toTs } = parseDateRange(fromRaw, toRaw)
  const res = await pool.query(
    `SELECT
       COALESCE(NULLIF(o.utm_source, ''), '${DIRECT_SOURCE_SENTINEL}') AS source,
       COALESCE(NULLIF(o.utm_medium, ''), '') AS medium,
       COALESCE(NULLIF(o.utm_campaign, ''), '') AS campaign,
       COUNT(*)::int AS orders,
       -- Money the shop really got: an order nobody paid for must not raise ROAS.
       COALESCE(SUM(${netOrderTotal('o', 'p')}) FILTER (WHERE ${moneyReceivedWhere('o')}), 0)::float AS revenue
     FROM orders o
     ${financialPaymentsJoin('o', 'p')}
     WHERE ${financialOrdersWhere('o')}
       AND o.created_at >= $1
       AND o.created_at <= $2
     GROUP BY 1, 2, 3
     ORDER BY revenue DESC`,
    [fromTs, toTs],
  )
  const settings = await getStoreSettingsInternal()
  const rows = mergeSpendIntoReport(
    res.rows.map((r) => ({
      source: String(r.source),
      medium: String(r.medium),
      campaign: String(r.campaign),
      orders: r.orders ?? 0,
      revenue: r.revenue ?? 0,
    })),
    settings.adsSpend?.entries ?? [],
    { from, to },
  )
  const orders = rows.reduce((s, r) => s + r.orders, 0)
  const revenue = rows.reduce((s, r) => s + r.revenue, 0)
  const spend = rows.reduce<number | null>((s, r) => (r.spend == null ? s : (s ?? 0) + r.spend), null)
  const roas = spend != null && spend > 0 ? revenue / spend : null
  return { from, to, rows, totals: { orders, revenue, spend, roas } }
}

/**
 * Saves the ad spend entered for the shown period. Only the posted campaigns
 * change, and only inside that period: other months and campaigns that had no
 * orders in it keep their numbers. `spend: null` removes the amount.
 */
export async function saveCampaignSpend(
  entries: unknown,
  fromRaw?: string,
  toRaw?: string,
): Promise<{ success: boolean; saved: number }> {
  await assertWritePermission('statistics')
  const { from, to } = parseDateRange(fromRaw, toRaw)
  const changes = validateSpendChanges(entries)
  await withDbClient(async (client) => {
    const { rows } = await client.query('SELECT ads_spend FROM store_settings WHERE id = 1 FOR UPDATE')
    const stored = normalizeAdsSpend(rows[0]?.ads_spend).entries
    // Re-normalize so what is stored is exactly what will be read back.
    const next = normalizeAdsSpend({ entries: applySpendChanges(stored, changes, { from, to }) })
    await client.query(`UPDATE store_settings SET ads_spend = $1, updated_at = NOW() WHERE id = 1`, [JSON.stringify(next)])
  })
  revalidateTag(STORE_SETTINGS_TAG, 'max')
  revalidatePath('/admin/statistics')
  return { success: true, saved: changes.length }
}

/* --------------------- Checkout funnel (admin) --------------------- */

export type CheckoutFunnelResult = {
  from: string
  to: string
  stages: CheckoutFunnelStage[]
  /**
   * Checkout steps the schema cannot measure (contacts / delivery / payment
   * are form sections of one /checkout page — no per-step events exist).
   * Rendered as "no data" in the UI; see lib/analytics/funnel.ts.
   */
  untrackedSteps: string[]
}

/**
 * Measurable checkout funnel: cart sessions -> checkout page sessions ->
 * placed orders -> paid orders -> fulfilled orders. Only signals that really
 * exist (analytics_events + orders) are used — no invented step data.
 */
export async function getCheckoutFunnel(
  fromRaw?: string,
  toRaw?: string,
): Promise<CheckoutFunnelResult> {
  await assertPermission('statistics')
  const { from, to, fromTs, toTs } = parseDateRange(fromRaw, toRaw)
  const [eventsRes, ordersRes] = await Promise.all([
    pool.query(
      `SELECT
         COUNT(DISTINCT session_id) FILTER (WHERE type = 'add_to_cart' AND session_id IS NOT NULL)::int AS cart_sessions,
         COUNT(DISTINCT session_id) FILTER (WHERE type = 'pageview' AND session_id IS NOT NULL AND path ~ '^/(uk/|ru/)?checkout(/|$)')::int AS checkout_sessions
       FROM analytics_events
       WHERE created_at >= $1 AND created_at <= $2`,
      [fromTs, toTs],
    ),
    pool.query(
      `SELECT
         COUNT(*) FILTER (WHERE status <> 'cancelled')::int AS placed,
         COUNT(*) FILTER (WHERE status <> 'cancelled' AND ${ORDER_MONEY_RECEIVED})::int AS paid,
         COUNT(*) FILTER (WHERE status <> 'cancelled' AND ${ORDER_MONEY_RECEIVED} AND status IN ('shipped', 'done'))::int AS fulfilled
       FROM orders
       WHERE created_at >= $1 AND created_at <= $2`,
      [fromTs, toTs],
    ),
  ])
  const e = eventsRes.rows[0] ?? {}
  const o = ordersRes.rows[0] ?? {}
  const stages = buildCheckoutFunnel({
    cartSessions: e.cart_sessions ?? 0,
    checkoutSessions: e.checkout_sessions ?? 0,
    orders: o.placed ?? 0,
    paidOrders: o.paid ?? 0,
    fulfilledOrders: o.fulfilled ?? 0,
  })
  return { from, to, stages, untrackedSteps: ['contacts', 'delivery', 'payment'] }
}
