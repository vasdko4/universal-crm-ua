'use server'

import { markPreorderLines, shopPreorderDays } from '@/lib/shop/preorder-lines'
import { and, desc, eq, inArray, or, sql } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { db, pool, withDbClient, dbForClient } from '@/lib/db'
import {
  orders,
  orderItems,
  orderHistory,
  payments,
  products,
  productVariants,
  customers,
} from '@/lib/db/schema'
import { getAdminUser, assertPermission, assertWritePermission } from '@/lib/session'
import { escapeLikeWildcards, ilikeEscaped, phoneMatches, sanitizeSearch } from '@/lib/api/helpers'
import { isRateLimited } from '@/lib/api/rate-limit'
import { CHECKOUT_DELIVERY_METHODS, CHECKOUT_PAYMENT_METHODS, MONEY_12_2_MAX } from '@/lib/shop/checkout-validation'
import { ORDER_STATUSES, PAYMENT_STATUSES, getOrderStatusLabel, getPaymentStatusLabel, isOrderStatusTransitionAllowed, isPaymentStatusTransitionAllowed } from '@/lib/order-status'
import { normalizeUaPhone } from '@/lib/shop/phone'
import { findOrCreateCustomerByPhone } from '@/lib/customers/link'
import { computeOrderTotals } from '@/lib/shop/order-totals'
import { financialOrdersWhere, financialPaymentsJoin, moneyReceivedWhere, netOrderTotal } from '@/lib/analytics/financial'
import type { OrderItemInput, OrderListParams } from '@/lib/order-status'
import { fillAuditTemplate } from '@/lib/audit-log'
import { getAdminDictionary } from '@/lib/i18n/admin/dictionaries'
import { normalizeLocale } from '@/lib/i18n/config'
import { serverMessage } from '@/lib/i18n/server-messages'
import { isUniqueViolation } from '@/lib/db/errors'
import { cleanTtn } from '@/lib/delivery/ttn'
import { generateUniqueOrderNumber } from '@/lib/orders/order-number'
import { createGuestAccessToken } from '@/lib/orders/guest-token'
import { variantSkuMatches } from '@/lib/products/variant-sku-match'
import { getProductSlugMap } from '@/lib/shop/queries'
import { cancelRefundedUnshipped, restoreStockOnce, claimStockRededuct, adjustStockForOrder, applyOrderFulfillment, neverFulfilled, InsufficientStockError } from '@/lib/shop/order-fulfillment'

export async function listOrders(params: OrderListParams = {}) {
  await assertPermission('orders')
  const page = Math.min(1_000_000, Math.max(1, Math.floor(params.page ?? 1) || 1))
  const perPage = Math.min(100, Math.max(1, Math.floor(params.perPage ?? 20) || 20))
  const conditions = []

  const search = sanitizeSearch(params.search ?? '').trim().replace(/^[№#]\s*/, '')
  if (search) {
    const s = `%${escapeLikeWildcards(search)}%`
    conditions.push(
      or(
        ilikeEscaped(orders.orderNumber, s),
        ilikeEscaped(orders.customerName, s),
        ilikeEscaped(orders.customerPhone, s),
        ilikeEscaped(orders.customerEmail, s),
        ilikeEscaped(orders.trackingNumber, s),
        phoneMatches(orders.customerPhone, search),
      ),
    )
  }
  // 3.4.109 #13: filter values are allowlisted — an unknown status /
  // payment status / delivery method is ignored instead of reaching the
  // query (and silently matching nothing, or worse, a future enum value).
  if (params.status && params.status !== 'all') {
    if (ORDER_STATUSES.some((s) => s.value === params.status)) {
      conditions.push(eq(orders.status, params.status))
    }
  }
  if (params.paymentStatus && params.paymentStatus !== 'all') {
    if (PAYMENT_STATUSES.some((s) => s.value === params.paymentStatus)) {
      conditions.push(eq(orders.paymentStatus, params.paymentStatus))
    }
  }
  if (params.deliveryMethod && params.deliveryMethod !== 'all') {
    if ((CHECKOUT_DELIVERY_METHODS as readonly string[]).includes(params.deliveryMethod)) {
      conditions.push(eq(orders.deliveryMethod, params.deliveryMethod))
    }
  }
  if (params.missingTtn) {
    conditions.push(
      sql`${orders.deliveryMethod} = 'nova_poshta' AND (${orders.trackingNumber} IS NULL OR ${orders.trackingNumber} = '')
          AND ${orders.status} NOT IN ('cancelled', 'done', 'pending_payment')`,
    )
  }
  // Invalid dates are ignored (a garbage `from`/`to` used to reach the
  // ::timestamptz cast and 500 the list). Valid ones are normalized to ISO
  // so only a real timestamp reaches the query.
  if (params.from) {
    const from = new Date(params.from)
    if (!Number.isNaN(from.getTime())) {
      conditions.push(sql`${orders.createdAt} >= ${from.toISOString()}::timestamptz`)
    }
  }
  if (params.to) {
    const to = new Date(params.to)
    if (!Number.isNaN(to.getTime())) {
      conditions.push(sql`${orders.createdAt} < (${to.toISOString()}::date + interval '1 day')`)
    }
  }
  const where = conditions.length ? and(...conditions) : undefined

  const [rows, countRes] = await Promise.all([
    db
      .select({
        id: orders.id,
        orderNumber: orders.orderNumber,
        status: orders.status,
        paymentStatus: orders.paymentStatus,
        customerName: orders.customerName,
        customerPhone: orders.customerPhone,
        customerEmail: orders.customerEmail,
        trackingNumber: orders.trackingNumber,
        deliveryMethod: orders.deliveryMethod,
        deliveryCity: orders.deliveryCity,
        itemsCount: orders.itemsCount,
        total: orders.total,
        createdAt: orders.createdAt,
        updatedAt: orders.updatedAt,
      })
      .from(orders)
      .where(where)
      .orderBy(desc(orders.createdAt), desc(orders.id))
      .limit(perPage)
      .offset((page - 1) * perPage),
    db.select({ c: sql<number>`count(*)::int` }).from(orders).where(where),
  ])

  return { items: rows, total: countRes[0]?.c ?? 0, page, perPage }
}

export type OrderListRow = Awaited<ReturnType<typeof listOrders>>['items'][number]

export async function getOrderStats() {
  await assertPermission('orders')
  const res = await pool.query(`
    SELECT
      COUNT(*)::int AS total,
      COUNT(*) FILTER (WHERE o.status = 'new')::int AS new,
      COUNT(*) FILTER (WHERE o.status NOT IN ('done','cancelled'))::int AS active,
      COALESCE(SUM(${netOrderTotal('o', 'p')}) FILTER (WHERE ${moneyReceivedWhere('o')} AND ${financialOrdersWhere('o')}), 0)::float AS revenue
    FROM orders o ${financialPaymentsJoin('o', 'p')}
  `)
  return res.rows[0] as { total: number; new: number; active: number; revenue: number }
}

export async function getOrder(id: number) {
  const me = await assertPermission('orders')
  const [order] = await db.select().from(orders).where(eq(orders.id, id)).limit(1)
  if (!order) return null
  const [items, entries] = await Promise.all([
    db.select().from(orderItems).where(eq(orderItems.orderId, id)),
    db.select().from(orderHistory).where(eq(orderHistory.orderId, id)).orderBy(desc(orderHistory.createdAt), desc(orderHistory.id)),
  ])
  // What the shop wrote by itself is kept in one language: shown in the one of the reader.
  const language = normalizeLocale(me.locale)
  const history = entries.map((h) => ({
    ...h,
    message: serverMessage(h.message, language),
    actor: h.actor && serverMessage(h.actor, language),
  }))
  const [{ buildOrderReceipt }, productSlugs] = await Promise.all([
    import('@/lib/receipts/build-receipt'),
    getProductSlugMap(items.map((i) => i.productId)),
  ])
  const receiptData = await buildOrderReceipt(order, items)
  const receipt = {
    storeName: receiptData.storeName,
    qrDataUrl: receiptData.qrDataUrl,
    isFiscal: receiptData.isFiscal,
  }
  const refundReceipts = await pool
    .query<RefundReceipt>(
      `SELECT id, amount::float AS amount, status, fiscal_code AS "fiscalCode", fiscal_url AS "fiscalUrl"
         FROM fiscal_refunds WHERE order_id = $1 AND status <> 'not_needed' ORDER BY id`,
      [id],
    )
    .then((r) => r.rows)
    .catch(() => []) // table not migrated yet: the order must still open
  return { order, items, history, receipt, productSlugs, refundReceipts }
}

// Product search for the order builder.
export async function searchProductsForOrder(query: string) {
  await assertPermission('orders')
  const cleaned = query.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').slice(0, 200)
  if (!cleaned.trim()) return []
  const s = `%${escapeLikeWildcards(cleaned.trim())}%`
  const rows = await db
    .select({
      id: products.id,
      // Goes into the order, the emails and the receipt: Ukrainian first.
      name: sql<string>`COALESCE(NULLIF(${products.nameUk}, ''), ${products.nameRu})`,
      sku: products.sku,
      price: products.price,
      image: products.image,
      quantity: products.quantity,
      variantsEnabled: products.variantsEnabled,
    })
    .from(products)
    .where(
      and(
        sql`${products.deletedAt} IS NULL`,
        or(
          ilikeEscaped(products.nameRu, s),
          ilikeEscaped(products.nameUk, s),
          ilikeEscaped(products.sku, s),
          variantSkuMatches(s),
        ),
      ),
    )
    .limit(15)

  const productIds = rows.filter((r) => r.variantsEnabled).map((r) => r.id)
  const variants = productIds.length
    ? await db
        .select()
        .from(productVariants)
        .where(inArray(productVariants.productId, productIds))
    : []
  const byProduct = new Map<number, typeof variants>()
  for (const v of variants) {
    const list = byProduct.get(v.productId) ?? []
    list.push(v)
    byProduct.set(v.productId, list)
  }

  return rows.flatMap(({ variantsEnabled: _variantsEnabled, ...r }) => {
    const vs = byProduct.get(r.id) ?? []
    if (!vs.length) return [{ ...r, variantId: null as number | null, variantLabel: null as string | null }]
    // The whole SKU of one variant was typed: offer that variant, not all of them.
    const typed = cleaned.trim().toLowerCase()
    const exact = vs.filter((v) => v.sku?.trim().toLowerCase() === typed)
    return (exact.length ? exact : vs).map((v) => ({
      id: r.id,
      name: r.name,
      sku: v.sku ?? r.sku,
      price: v.price,
      image: v.image ?? r.image,
      quantity: v.quantity,
      variantId: v.id,
      variantLabel: Object.values((v.options ?? {}) as Record<string, string>).join(' / ') || null,
    }))
  })
}

async function addHistory(orderId: number, type: string, message: string) {
  const me = await getAdminUser()
  await db.insert(orderHistory).values({
    orderId,
    type,
    message,
    actor: me?.name ?? 'System',
  })
}

export async function getOpsQueue() {
  await assertPermission('dashboard')
  const empty = { newOrders: 0, unpaid: 0, missingTtn: 0, overdueShipped: 0, pendingReviews: 0 }
  let res
  try {
    res = await pool.query(`
    SELECT
      COUNT(*) FILTER (WHERE status = 'new')::int AS new_orders,
      COUNT(*) FILTER (WHERE payment_status = 'unpaid' AND status NOT IN ('cancelled','done'))::int AS unpaid,
      COUNT(*) FILTER (
        WHERE delivery_method = 'nova_poshta'
          AND (tracking_number IS NULL OR tracking_number = '')
          AND status NOT IN ('cancelled','done','pending_payment')
      )::int AS missing_ttn,
      COUNT(*) FILTER (
        WHERE status = 'shipped'
          AND updated_at < NOW() - interval '5 days'
      )::int AS overdue_shipped
    FROM orders
  `)
  } catch (e) {
    console.error('[admin] getOpsQueue failed:', e)
    return empty
  }
  let pendingReviews = 0
  try {
    const r = await pool.query(`SELECT COUNT(*)::int AS c FROM product_reviews WHERE status = 'pending'`)
    pendingReviews = r.rows[0]?.c ?? 0
  } catch {
    pendingReviews = 0
  }
  const row = res.rows[0] as {
    new_orders: number
    unpaid: number
    missing_ttn: number
    overdue_shipped: number
  }
  return {
    newOrders: row.new_orders,
    unpaid: row.unpaid,
    missingTtn: row.missing_ttn,
    overdueShipped: row.overdue_shipped,
    pendingReviews,
  }
}

export type RefundReceipt = {
  id: number
  amount: number
  status: 'pending' | 'done' | 'error' | 'skipped'
  fiscalCode: string | null
  fiscalUrl: string | null
}

export type BulkStatusFailure = { id: number; error: string }

export async function bulkUpdateOrderStatus(ids: number[], status: string) {
  await assertWritePermission('orders')
  const unique = [...new Set(ids.filter((n) => Number.isInteger(n) && n > 0))].slice(0, 100)
  if (!unique.length) return { success: false, error: 'Немає замовлень' }
  if (!ORDER_STATUSES.some((s) => s.value === status)) return { success: false, error: 'Невідомий статус' }
  // Each updateOrderStatus() is atomic on its own (row lock + transaction), so
  // the bulk loop is intentionally not one giant transaction — a single bad
  // order must not roll back dozens of good updates. One order throwing must
  // not silently abort the rest either: every failure is collected into
  // failedIds so the admin sees exactly what did not update.
  let updated = 0
  let refundDue = 0
  const failedIds: BulkStatusFailure[] = []
  for (const id of unique) {
    try {
      const res = await updateOrderStatus(id, status)
      if (res.success) {
        updated += 1
        if ('refundDue' in res && res.refundDue) refundDue += 1
      }
      else failedIds.push({ id, error: res.error ?? 'Unknown error' })
    } catch (e) {
      failedIds.push({ id, error: e instanceof Error ? e.message : 'Unknown error' })
    }
  }
  revalidatePath('/admin/orders')
  return { success: true, updated, refundDue, failed: failedIds.length, failedIds }
}

export async function refundOrder(orderId: number, amount?: number) {
  const me = await assertWritePermission('orders')
  await assertWritePermission('payments')
  if (!Number.isInteger(orderId) || orderId < 1) {
    return { ok: false, message: 'Некоректний id замовлення' }
  }
  // 3.4.109 #13/#16: refundPayment has no rate limit of its own (verified),
  // so the admin refund path is capped here — 10/min per admin. Amount
  // bounds (finite, > 0, within the remaining sum) are enforced by
  // refundPayment's refundPlan; an invalid amount is rejected there.
  if (await isRateLimited('order-refund', String(me?.id ?? 'unknown'), 10, 60_000)) {
    return { ok: false, message: 'Забагато спроб повернення. Спробуйте пізніше.' }
  }
  const [order] = await db.select().from(orders).where(eq(orders.id, orderId)).limit(1)
  if (!order) return { ok: false, message: 'Замовлення не знайдено' }
  const { payments } = await import('@/lib/db/schema')
  const [payment] = await db
    .select()
    .from(payments)
    .where(eq(payments.orderReference, order.orderNumber))
    .limit(1)
  if (!payment) return { ok: false, message: 'Онлайн-платіж не знайдено — змініть статус вручну' }
  const { refundPayment } = await import('@/app/actions/payments')
  const result = await refundPayment(payment.id, amount)
  if (result.ok) {
    revalidatePath(`/admin/orders/${orderId}`)
    revalidatePath('/admin/orders')
  }
  return result
}

export async function createOrder(input: {
  customerId?: number
  customerName?: string
  customerPhone?: string
  customerEmail?: string
  deliveryMethod?: string
  deliveryCity?: string
  deliveryBranch?: string
  deliveryAddress?: string
  deliveryCost?: number
  paymentMethod?: string
  paymentStatus?: string
  items: OrderItemInput[]
  note?: string
  tags?: string[]
}) {
  const me = await assertWritePermission('orders')
  // BUGFIX: like updateOrderPayment, setting a financial status needs the
  // payments right too — without this, an orders-only role could create
  // orders already marked paid/refunded.
  if (input.paymentStatus != null && input.paymentStatus !== 'unpaid') {
    await assertWritePermission('payments')
  }
  if (input.paymentStatus != null && !PAYMENT_STATUSES.some((s) => s.value === input.paymentStatus)) {
    return { success: false, error: 'Невідомий статус оплати' }
  }
  // 3.4.109 #13: admin-created orders are validated like the storefront
  // checkout (enums, caps, money bounds) — a direct action call used to
  // store arbitrary delivery/payment methods, unbounded strings (DB
  // overflow → 500), unknown customer ids and any number of lines.
  if (!Array.isArray(input.items) || input.items.length === 0) {
    return { success: false, error: 'Позиції замовлення обовʼязкові' }
  }
  if (input.items.length > 100) {
    return { success: false, error: 'Не більше 100 позицій в замовленні' }
  }
  const tooLong = (v: unknown, max: number): boolean =>
    v != null && (typeof v !== 'string' || v.length > max)
  if (tooLong(input.customerName, 255)) return { success: false, error: 'Імʼя клієнта занадто довге' }
  if (tooLong(input.customerPhone, 50)) return { success: false, error: 'Телефон клієнта занадто довгий' }
  if (tooLong(input.customerEmail, 255)) return { success: false, error: 'Email клієнта занадто довгий' }
  if (tooLong(input.deliveryCity, 255)) return { success: false, error: 'Місто доставки занадто довге' }
  if (tooLong(input.deliveryBranch, 255)) return { success: false, error: 'Відділення доставки занадто довге' }
  if (tooLong(input.deliveryAddress, 2000)) return { success: false, error: 'Адреса доставки занадто довга' }
  if (tooLong(input.note, 5000)) return { success: false, error: 'Примітка занадто довга' }
  if (input.deliveryMethod != null && !(CHECKOUT_DELIVERY_METHODS as readonly string[]).includes(input.deliveryMethod)) {
    return { success: false, error: 'Невідомий спосіб доставки' }
  }
  if (input.paymentMethod != null && !(CHECKOUT_PAYMENT_METHODS as readonly string[]).includes(input.paymentMethod)) {
    return { success: false, error: 'Невідомий спосіб оплати' }
  }
  if (input.deliveryCost != null && (!Number.isFinite(input.deliveryCost) || input.deliveryCost < 0 || input.deliveryCost >= MONEY_12_2_MAX)) {
    return { success: false, error: 'Некоректна вартість доставки' }
  }
  if (input.tags != null) {
    if (!Array.isArray(input.tags) || input.tags.length > 20 || input.tags.some((t) => typeof t !== 'string' || t.length > 100)) {
      return { success: false, error: 'Некоректні теги замовлення' }
    }
  }
  if (input.customerId != null) {
    if (!Number.isInteger(input.customerId) || input.customerId < 1) {
      return { success: false, error: 'Некоректний id клієнта' }
    }
    const [customer] = await db
      .select({ id: customers.id })
      .from(customers)
      .where(and(eq(customers.id, input.customerId), sql`${customers.deletedAt} IS NULL`))
      .limit(1)
    if (!customer) return { success: false, error: 'Клієнта не знайдено' }
  }
  // BUGFIX: quantities were never validated. A line with quantity = -5 passed
  // `applyOrderFulfillment`'s `quantity >= -5` check and INFLATED warehouse
  // stock (quantity - (-5)); quantity = 0 created junk lines. Reject early.
  for (const item of input.items) {
    if (typeof item.name !== 'string' || !item.name.trim() || item.name.length > 255) {
      return { success: false, error: 'Некоректна назва позиції' }
    }
    if (item.productId != null && (!Number.isInteger(item.productId) || item.productId < 1)) {
      return { success: false, error: `Некоректний товар для позиції «${item.name}»` }
    }
    if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 999) {
      return { success: false, error: `Некоректна кількість для позиції «${item.name ?? '?'}»: ${item.quantity}` }
    }
    if (!Number.isFinite(item.price) || item.price < 0 || item.price >= MONEY_12_2_MAX) {
      return { success: false, error: `Некоректна ціна для позиції «${item.name ?? '?'}»` }
    }
  }
  if (input.items.every((i) => i.price === 0)) {
    return { success: false, error: 'Вкажіть ціну хоча б для однієї позиції' }
  }
  const productIds = [...new Set(input.items.map((i) => i.productId).filter((id): id is number => id != null))]
  if (productIds.length > 0) {
    const known = await db
      .select({ id: products.id })
      .from(products)
      .where(and(inArray(products.id, productIds), sql`${products.deletedAt} IS NULL`))
    const missing = input.items.find((i) => i.productId != null && !known.some((k) => k.id === i.productId))
    if (missing) return { success: false, error: `Товар «${missing.name}» видалено або не існує` }
  }
  // BUGFIX: a variantId from another product used to pass through — stock was
  // then deducted from the wrong variant row. Mirror the storefront check.
  const variantIds = input.items
    .map((i) => i.variantId)
    .filter((id): id is number => typeof id === 'number')
  if (variantIds.length > 0) {
    const variantRows = await db
      .select({ id: productVariants.id, productId: productVariants.productId })
      .from(productVariants)
      .where(inArray(productVariants.id, variantIds))
    const variantProductId = new Map(variantRows.map((v) => [v.id, v.productId]))
    for (const item of input.items) {
      if (item.variantId != null && variantProductId.get(item.variantId) !== item.productId) {
        return { success: false, error: `Варіант не належить товару «${item.name ?? '?'}»` }
      }
    }
  }
  // Guest access token (3.4.107, fix 5): the guest can later reach this
  // order via the phone-verified lookup; the plaintext token is discarded
  // here (no cookie is set for the admin browser) and only its SHA-256
  // hash is stored, so a DB leak alone grants no order access.
  const guestAccess = createGuestAccessToken()
  const itemsTotal = input.items.reduce((sum, i) => sum + i.price * i.quantity, 0)
  const { deliveryCost, total } = computeOrderTotals({
    itemsTotal,
    deliveryCost: input.deliveryCost ?? 0,
  })
  const itemsCount = input.items.reduce((sum, i) => sum + i.quantity, 0)
  const orderNumber = await generateUniqueOrderNumber()
  const customerPhone = input.customerPhone
    ? normalizeUaPhone(input.customerPhone) ?? input.customerPhone.trim()
    : undefined

  let order
  try {
    const shopDays = await shopPreorderDays()
    order = await withDbClient(async (client) => {
      const tx = dbForClient(client)
      // Like the checkout: without the link the order is missing from the
      // customer's order count and turnover.
      const customerId =
        input.customerId ??
        (await findOrCreateCustomerByPhone(tx, {
          phone: customerPhone,
          name: input.customerName,
          email: input.customerEmail,
        }))
      const [created] = await tx
        .insert(orders)
        .values({
          orderNumber,
          guestAccessTokenHash: guestAccess.tokenHash,
          status: 'new',
          customerId,
          customerName: input.customerName,
          customerPhone,
          customerEmail: input.customerEmail,
          deliveryMethod: input.deliveryMethod,
          deliveryCity: input.deliveryCity || null,
          deliveryBranch: input.deliveryBranch || null,
          deliveryAddress: input.deliveryAddress || null,
          paymentMethod: input.paymentMethod,
          paymentStatus: input.paymentStatus ?? 'unpaid',
          itemsTotal: itemsTotal.toFixed(2),
          deliveryCost: deliveryCost.toFixed(2),
          total: total.toFixed(2),
          itemsCount,
          tags: input.tags ?? [],
          note: input.note,
          createdBy: me?.id,
        })
        .returning()

      if (input.items.length) {
        // Snapshot the current purchase cost of each product so profit reports
        // remain accurate even if cost prices change later.
        const costIds = input.items.map((i) => i.productId).filter((id): id is number => typeof id === 'number')
        const costRows = costIds.length
          ? await tx
              .select({ id: products.id, costPrice: products.costPrice })
              .from(products)
              .where(inArray(products.id, costIds))
          : []
        const costById = new Map(costRows.map((r) => [r.id, r.costPrice]))

        await tx.insert(orderItems).values(
          input.items.map((i) => {
            const cost = i.productId != null ? costById.get(i.productId) : null
            return {
              orderId: created.id,
              productId: i.productId,
              // BUGFIX: variantId was dropped on the admin path — stock was
              // decremented on products.quantity instead of the variant row,
              // desyncing SUM(variants.quantity) and allowing oversell.
              variantId: i.variantId ?? null,
              variantLabel: i.variantLabel ?? null,
              name: i.name,
              sku: i.sku,
              image: i.image,
              price: i.price.toFixed(2),
              costPrice: cost != null ? Number(cost).toFixed(2) : null,
              quantity: i.quantity,
              total: (i.price * i.quantity).toFixed(2),
            }
          }),
        )
        await markPreorderLines(client, created.id, shopDays)
        // Same stock/variant/analytics path as the storefront so admin-created
        // orders cannot silently skip variant quantities or is_in_stock.
        // Strict: insufficient stock aborts the creation instead of leaving an
        // oversold order behind.
        await applyOrderFulfillment(created.id, client, { strictStock: true })
      }

      await tx.insert(orderHistory).values({
        orderId: created.id,
        type: 'status',
        message: fillAuditTemplate(getAdminDictionary(me.locale).auditLog.orderCreated, { number: orderNumber }),
        actor: me.name,
      })

      return created
    })
  } catch (e) {
    if (e instanceof InsufficientStockError) {
      return {
        success: false as const,
        error: `Недостатньо залишку на складі: ${e.items
          .map((i) => `«${i.name}»${i.variantLabel ? ` (${i.variantLabel})` : ''} × ${i.requested}`)
          .join(', ')}`,
      }
    }
    // The raw exception used to propagate to the caller (the admin
    // order-builder calls this action directly) — DB internals in the
    // message. Log it server-side and return a generic failure instead.
    console.error('[orders] createOrder failed:', e)
    return { success: false as const, error: 'Не вдалося створити замовлення' }
  }

  revalidatePath('/admin/orders')
  return { success: true, id: order.id, orderNumber }
}

export async function updateOrderStatus(id: number, status: string) {
  const user = await assertWritePermission('orders')
  if (!Number.isInteger(id) || id < 1) {
    return { success: false, error: 'Некоректний id замовлення' }
  }
  if (!ORDER_STATUSES.some((s) => s.value === status)) {
    return { success: false, error: 'Невідомий статус' }
  }

  // Lock the row so a parallel cancel+reopen cannot restore stock and then
  // write `new` without a matching deduction (FIX-15).
  const promoReleased: string[] = []
  const result = await withDbClient(async (client) => {
    const tx = dbForClient(client)
    const locked = await client.query<{
      id: number
      status: string
      tracking_number: string | null
      order_number: string
      promo_code: string | null
      auto_discount_id: number | null
      auto_discount_amount: string | null
      discount_total: string | null
      total: string | null
      customer_name: string | null
      payment_status: string | null
    }>(`SELECT id, status, payment_status, tracking_number, order_number, promo_code, auto_discount_id,
              auto_discount_amount, discount_total, total, customer_name
         FROM orders WHERE id = $1 FOR UPDATE`, [id])
    const current = locked.rows[0]
    if (!current) return { success: false as const, error: 'Заказ не найден' }
    if (current.status === status) {
      return {
        success: true as const,
        unchanged: true,
        prev: current.status,
        trackingNumber: current.tracking_number,
        orderNumber: current.order_number,
      }
    }

    if (!isOrderStatusTransitionAllowed(current.status, status)) {
      return { success: false as const, error: 'Недопустимий перехід статусу' }
    }

    await tx.update(orders).set({ status, updatedAt: new Date() }).where(eq(orders.id, id))

    if (status === 'cancelled' && current.status !== 'cancelled') {
      await restoreStockOnce(id, client)
      // BUGFIX: cancelling an order never released its promo usage — the code
      // stayed "used up" against usageLimit forever. Release it idempotently
      // on the same locked connection as the status change.
      const { releasePromotionUsageForOrder } = await import('@/lib/shop/promo-usage')
      const { released } = await releasePromotionUsageForOrder(current.order_number, client)
      promoReleased.push(...released.map((r) => r.promoCode ?? `#${r.promotionId}`))
    } else if (current.status === 'pending_payment' && (await neverFulfilled(id, client))) {
      // Confirmed by hand (paid by phone, card transfer): from here on it is an
      // ordinary order, and a later gateway callback will not write off stock.
      await applyOrderFulfillment(id, client, { strictPromo: false })
    } else if (status !== 'cancelled' && current.status === 'cancelled') {
      const first = await neverFulfilled(id, client)
      if ((await claimStockRededuct(id, client)) && !first) {
        await adjustStockForOrder(id, -1, client)
      }
      // The earlier cancel released the promo usage — re-claim it so a
      // reopened order keeps counting against the limit, mirroring the
      // stock restore/re-deduct above. Best-effort: the limit may have been
      // taken meanwhile; then the order keeps its discount without a slot.
      // Guard against pre-fix rows so a legacy cancelled order can't be
      // double-counted on reopen.
      const { reservePromoUsageForOrder, recordPromoUsageForOrder } = await import('@/lib/shop/promo-usage')
      const alreadyCounted = await client.query(`SELECT 1 FROM promotion_usages WHERE order_reference = $1 LIMIT 1`, [
        current.order_number,
      ])
      if (alreadyCounted.rowCount === 0) {
        // 3.4.109: a reopened order re-competes for its slot — reserve a
        // FRESH reservation (same strict conditional-UPDATE check as
        // checkout) and consume it in this same transaction, so it cannot
        // silently take a slot another order reserved meanwhile. Best
        // effort, as before: a lost race keeps the discount without a
        // slot (recordPromoUsageForOrder logs it, strict: false).
        await reservePromoUsageForOrder(
          {
            orderId: id,
            orderNumber: current.order_number,
            customerName: current.customer_name,
            promoCode: current.promo_code,
            discountTotal: current.discount_total,
            autoDiscountId: current.auto_discount_id,
            autoDiscountAmount: current.auto_discount_amount,
            total: current.total,
          },
          client,
          { strict: false },
        )
        // An online order cancelled before payment is fulfilled here for the first time.
        if (first) await applyOrderFulfillment(id, client, { strictPromo: false })
        else
          await recordPromoUsageForOrder(
            {
              orderId: id,
              orderNumber: current.order_number,
              customerName: current.customer_name,
              promoCode: current.promo_code,
              discountTotal: current.discount_total,
              autoDiscountId: current.auto_discount_id,
              autoDiscountAmount: current.auto_discount_amount,
              total: current.total,
            },
            client,
          )
      }
    }

    return {
      success: true as const,
      unchanged: false,
      prev: current.status,
      trackingNumber: current.tracking_number,
      orderNumber: current.order_number,
      refundDue:
        status === 'cancelled' &&
        (current.payment_status === 'paid' || current.payment_status === 'partially_refunded'),
    }
  })
  if (!result.success) return result
  if (result.unchanged) return { success: true }

  if (promoReleased.length > 0) {
    await addHistory(id, 'note', `Использование промокода освобождено (отмена заказа): ${promoReleased.join(', ')}`)
  }
  if (result.refundDue) {
    await addHistory(id, 'payment', '⚠ Отменён оплаченный заказ: деньги покупателю ещё не возвращены')
  }
  const label = getOrderStatusLabel(status, user.locale)
  const t = getAdminDictionary(user.locale).auditLog
  await addHistory(id, 'status', fillAuditTemplate(t.orderStatusChanged, { label }))
  if (status === 'shipped' && result.prev !== 'shipped' && result.trackingNumber) {
    const { notifyShippedOrder } = await import('@/lib/notifications')
    void notifyShippedOrder(id)
  }
  const { auditLog } = await import('@/lib/audit-log')
  void auditLog({
    userId: user.id, userName: user.name, userEmail: user.email,
    action: 'update', entity: 'order', entityId: result.orderNumber,
    details: fillAuditTemplate(t.orderStatusChanged, { label }),
  })
  revalidatePath('/admin/orders')
  revalidatePath(`/admin/orders/${id}`)
  return { success: true, refundDue: Boolean(result.refundDue) }
}

export async function updateOrderPayment(id: number, paymentStatus: string): Promise<{ success: boolean; error?: string }> {
  // BUGFIX: changing payment_status (paid/refunded) is a financial operation —
  // require BOTH rights, like refundOrder does. A role with orders:write but
  // no payments:write could previously mark orders paid/refunded.
  const user = await assertWritePermission('orders')
  await assertWritePermission('payments')
  if (!Number.isInteger(id) || id < 1) {
    return { success: false, error: 'Некоректний id замовлення' }
  }
  if (!PAYMENT_STATUSES.some((s) => s.value === paymentStatus)) {
    return { success: false, error: 'Невідомий статус оплати' }
  }
  // The status UPDATE, finalizePaidOrder and the refund side effects run in
  // ONE transaction: a finalize failure used to leave the order `paid` but
  // still `pending_payment` (stock never deducted, promo usage never counted,
  // notification never sent, hidden from the buyer cabinet). Now the whole
  // change rolls back together and a later retry can redo it.
  const result = await withDbClient(async (client) => {
    const tx = dbForClient(client)
    const [current] = await tx
      .select({
        orderNumber: orders.orderNumber,
        status: orders.status,
        paymentStatus: orders.paymentStatus,
      })
      .from(orders)
      .where(eq(orders.id, id))
      .limit(1)
      // A payment callback or a colleague may be changing it right now.
      .for('update')
    if (!current) return { success: false as const, error: 'Замовлення не знайдено' }
    if (!isPaymentStatusTransitionAllowed(current.paymentStatus, paymentStatus)) {
      return { success: false as const, error: 'Недопустимий перехід статусу оплати' }
    }
    // A partial refund without an amount would leave reports and receipts
    // wrong; online payments have a refund button that asks for the amount.
    if (paymentStatus === 'partially_refunded' && current.paymentStatus !== paymentStatus) {
      const [online] = await tx
        .select({ id: payments.id })
        .from(payments)
        .where(eq(payments.orderReference, current.orderNumber))
        .limit(1)
      if (online) {
        return {
          success: false as const,
          error: 'Для онлайн-оплати вкажіть суму й натисніть «Часткове повернення»',
        }
      }
    }
    await tx.update(orders).set({ paymentStatus, updatedAt: new Date() }).where(eq(orders.id, id))
    // BUGFIX: manually marking an order 'paid' used to leave an online order
    // stuck in 'pending_payment' — stock never deducted, promo usage never
    // counted, notification never sent, and the order hidden from the shop
    // account ("paid but doesn't exist"). finalizePaidOrder is idempotent: it
    // only acts when the status is still pending_payment. It runs on this
    // transaction's client so its claim + fulfillment commit (or roll back)
    // with the status change; the notification and GA4 fire after commit,
    // and only when this call actually performed the transition.
    let finalizedOrderId: number | null = null
    if (paymentStatus === 'paid' && current.status === 'pending_payment') {
      const { finalizePaidOrder } = await import('@/lib/shop/order-fulfillment')
      finalizedOrderId = await finalizePaidOrder(current.orderNumber, client)
    }
    // BUGFIX: a manually marked full refund voids the sale — release the promo
    // usage like the gateway refund path does. Idempotent: already-released
    // orders are a no-op.
    let promoReleased: string[] = []
    if (paymentStatus === 'refunded') {
      const { releasePromotionUsageForOrder } = await import('@/lib/shop/promo-usage')
      const { released } = await releasePromotionUsageForOrder(current.orderNumber, client)
      promoReleased = released.map((r) => r.promoCode ?? `#${r.promotionId}`)
      // Restore the stock like the gateway refund path does (restoreStockOnce
      // is idempotent via claim; cancelled orders already restored at cancel).
      if (current.status !== 'cancelled') {
        await restoreStockOnce(id, client)
      }
      await cancelRefundedUnshipped(id, user.name, client)
      // BUGFIX (audit P1, 3.4.96): stamp the refunded amount on the payment
      // row, like the gateway/admin refund paths do (finalizeRefundReserve).
      // Analytics nets order revenue by payments.refunded_amount — without
      // this stamp a manually marked refund kept its full total in every
      // report while orders.payment_status said 'refunded'. Cash-on-delivery
      // orders never create a payment row, so there is nothing to stamp
      // there; those orders are still excluded from financial reports by
      // the payment_status predicate.
      const [payment] = await tx
        .select({ amount: payments.amount })
        .from(payments)
        .where(eq(payments.orderReference, current.orderNumber))
        .limit(1)
      if (payment) {
        await tx
          .update(payments)
          .set({ refundedAmount: payment.amount, updatedAt: new Date(), status: paymentStatus })
          .where(
            and(
              eq(payments.orderReference, current.orderNumber),
              inArray(payments.status, ['paid', 'partially_refunded']),
            ),
          )
      }
    }
    return {
      success: true as const,
      finalizedOrderId,
      promoReleased,
      orderNumber: current.orderNumber,
    }
  })
  if (!result.success) return result
  // Outside the transaction, after commit: best-effort notification and
  // server-side GA4 purchase, only when this call performed the
  // pending_payment -> paid transition (a concurrent webhook that won the
  // claim fires them instead — no double conversion).
  if (result.finalizedOrderId != null) {
    const { notifyNewOrder } = await import('@/lib/notifications')
    void notifyNewOrder(result.finalizedOrderId)
    const { reportGa4Purchase } = await import('@/lib/analytics/ga4')
    await reportGa4Purchase(result.orderNumber)
  }
  if (paymentStatus === 'refunded') {
    const { queueRefundReceipts } = await import('@/lib/checkbox-queue')
    await queueRefundReceipts(id)
  }
  if (result.promoReleased.length > 0) {
    await addHistory(
      id,
      'note',
      `Использование промокода освобождено (возврат): ${result.promoReleased.join(', ')}`,
    )
  }
  const label = getPaymentStatusLabel(paymentStatus, user.locale)
  await addHistory(
    id,
    'payment',
    fillAuditTemplate(getAdminDictionary(user.locale).auditLog.paymentStatusChanged, { label }),
  )
  revalidatePath(`/admin/orders/${id}`)
  revalidatePath('/admin/orders')
  return { success: true }
}

export async function updateOrderDelivery(
  id: number,
  data: {
    deliveryMethod?: string
    deliveryCity?: string
    deliveryBranch?: string
    deliveryAddress?: string
    trackingNumber?: string
    deliveryStatus?: string
  },
): Promise<{ success: boolean; error?: string }> {
  const user = await assertWritePermission('orders')
  if (!Number.isInteger(id) || id < 1) {
    return { success: false, error: 'Некоректний id замовлення' }
  }
  // 3.4.109 #13: delivery fields are capped like createOrder — an unbounded
  // city/branch/address used to hit the varchar columns as a 500, and an
  // unknown delivery method was stored verbatim.
  const tooLong = (v: unknown, max: number): boolean =>
    v != null && (typeof v !== 'string' || v.length > max)
  if (data.deliveryMethod !== undefined && !(CHECKOUT_DELIVERY_METHODS as readonly string[]).includes(data.deliveryMethod)) {
    return { success: false, error: 'Невідомий спосіб доставки' }
  }
  if (tooLong(data.deliveryCity, 255)) return { success: false, error: 'Місто доставки занадто довге' }
  if (tooLong(data.deliveryBranch, 255)) return { success: false, error: 'Відділення доставки занадто довге' }
  if (tooLong(data.deliveryAddress, 2000)) return { success: false, error: 'Адреса доставки занадто довга' }
  if (tooLong(data.trackingNumber, 100)) return { success: false, error: 'Номер накладної занадто довгий' }
  if (tooLong(data.deliveryStatus, 100)) return { success: false, error: 'Статус доставки занадто довгий' }
  // Saving delivery details NEVER changes the order status and NEVER notifies
  // the customer: creating/entering a TTN and telling the customer the order
  // shipped are two separate actions (3.4.83 design intent). The order moves
  // to `shipped` — with the shipped notification — only via updateOrderStatus,
  // when the admin actually dispatches the parcel. In particular, an unpaid
  // online order (pending_payment) is never auto-shipped by a TTN.
  const set: Record<string, unknown> = { updatedAt: new Date() }
  if (data.deliveryMethod !== undefined) set.deliveryMethod = data.deliveryMethod
  if (data.deliveryCity !== undefined) set.deliveryCity = data.deliveryCity
  if (data.deliveryBranch !== undefined) set.deliveryBranch = data.deliveryBranch
  if (data.deliveryAddress !== undefined) set.deliveryAddress = data.deliveryAddress
  // The Nova Poshta refs belong to the old text: kept, the TTN would still go
  // to the previous branch.
  const cityChanged = sql`${orders.deliveryCity} IS DISTINCT FROM ${data.deliveryCity ?? null}`
  const branchChanged = sql`${orders.deliveryBranch} IS DISTINCT FROM ${data.deliveryBranch ?? null}`
  if (data.deliveryCity !== undefined) {
    set.deliveryCityRef = sql`CASE WHEN ${cityChanged} THEN NULL ELSE ${orders.deliveryCityRef} END`
  }
  if (data.deliveryCity !== undefined || data.deliveryBranch !== undefined) {
    const changed = [
      ...(data.deliveryCity !== undefined ? [cityChanged] : []),
      ...(data.deliveryBranch !== undefined ? [branchChanged] : []),
    ]
    set.deliveryWarehouseRef = sql`CASE WHEN ${sql.join(changed, sql` OR `)} THEN NULL ELSE ${orders.deliveryWarehouseRef} END`
  }
  // Normalize the TTN: trim whitespace; empty/blank means "no TTN" (NULL),
  // restoring the invariant the 3.4.91 migration established — an empty
  // string must never reach the unique index, or a second order cleared the
  // same way would collide with the first.
  const ttn = data.trackingNumber === undefined ? undefined : cleanTtn(data.trackingNumber.trim()) || null
  if (ttn !== undefined) set.trackingNumber = ttn
  if (data.deliveryStatus !== undefined) set.deliveryStatus = data.deliveryStatus
  try {
    await db.update(orders).set(set).where(eq(orders.id, id))
  } catch (e) {
    if (isUniqueViolation(e)) {
      // The TTN is already linked to another order (lost the race, or the
      // admin typed a duplicate). The unique index is the final arbiter —
      // a SELECT pre-check alone would race — so return a localized
      // conflict result instead of an unhandled server-action exception.
      return { success: false, error: getAdminDictionary(user.locale).orders.ttnAlreadyLinked }
    }
    throw e
  }
  if (ttn) {
    await addHistory(
      id,
      'delivery',
      fillAuditTemplate(getAdminDictionary(user.locale).auditLog.trackingCreated, {
        number: ttn,
      }),
    )
  }
  const place = [data.deliveryCity, data.deliveryBranch, data.deliveryAddress].filter(Boolean).join(', ')
  if (place) {
    await addHistory(id, 'delivery', fillAuditTemplate(getAdminDictionary(user.locale).auditLog.addressChanged, { address: place }))
  }
  revalidatePath(`/admin/orders/${id}`)
  revalidatePath('/account/orders')
  return { success: true }
}

export async function updateOrderNote(id: number, note: string): Promise<{ success: boolean; error?: string }> {
  await assertWritePermission('orders')
  if (!Number.isInteger(id) || id < 1) {
    return { success: false, error: 'Некоректний id замовлення' }
  }
  if (typeof note !== 'string' || note.length > 5000) {
    return { success: false, error: 'Примітка занадто довга' }
  }
  await db.update(orders).set({ note, updatedAt: new Date() }).where(eq(orders.id, id))
  revalidatePath(`/admin/orders/${id}`)
  return { success: true }
}
