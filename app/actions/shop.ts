'use server'

import { secureCookies } from '@/lib/secure-cookies'
import { markPreorderLines, shopPreorderDays } from '@/lib/shop/preorder-lines'
import { cookies, headers } from 'next/headers'
import { and, desc, eq, inArray, isNull, ne, or, sql } from 'drizzle-orm'
import { db, pool, withDbClient, dbForClient } from '@/lib/db'
import {
  orders,
  orderItems,
  orderHistory,
  products,
  productVariants,
  productReviews,
  productQuestions,
  payments,
  paymentGateways,
} from '@/lib/db/schema'
import type { VariantOptions } from '@/lib/db/schema'
import { getShopUser } from '@/lib/session'
import {
  wayforpayCreateInvoice,
  wayforpayCheckStatus,
  monobankCreateInvoice,
  monobankCheckStatus,
  liqpayCreateInvoice,
  liqpayCheckStatus,
} from '@/lib/payments/clients'
import { settlePayment } from '@/lib/payments/settle'
import { getProductSlugMap, getActiveDeliveryMethods, getActivePaymentMethods, isChoiceAxis } from '@/lib/shop/queries'
import { evaluatePromoCode, findBestAutomaticDiscount } from '@/app/actions/promotions'
import { applyOrderFulfillment, finalizePaidOrder, InsufficientStockError } from '@/lib/shop/order-fulfillment'
import { notifyNewOrder } from '@/lib/notifications'
import { reportError } from '@/lib/server-errors'
import { generateUniqueOrderNumber } from '@/lib/orders/order-number'
import {
  createGuestAccessToken,
  hashGuestAccessToken,
  isGuestAccessTokenFormat,
  verifyGuestAccessToken,
} from '@/lib/orders/guest-token'
import { normalizeUaPhone } from '@/lib/shop/phone'
import { cents, combineDiscounts } from '@/lib/shop/combine-discounts'
import { MY_ORDERS_PAGE_SIZE } from '@/lib/shop/account-orders'
import { clientIpFromHeaders, isRateLimited } from '@/lib/api/rate-limit'
import { findOrCreateCustomerByPhone } from '@/lib/customers/link'
import { INT32_MAX, mergeCheckoutItems, stockVariantId, validateCheckoutInput } from '@/lib/shop/checkout-validation'
import { resolveOneClickLine, validateOneClickInput } from '@/lib/shop/one-click'
import { isUniqueViolation } from '@/lib/db/errors'
import { getStoreSettingsInternal } from '@/lib/store-settings'
import { getLocale } from '@/lib/i18n/server'
import { localizedPath, type Locale } from '@/lib/i18n/config'
import { decryptConfigSecrets, GATEWAY_CONFIG_SECRET_KEYS } from '@/lib/secrets'
import { getDictionary, fillTemplate } from '@/lib/i18n/dictionaries'
import { formatPrice } from '@/lib/shop/format'
import { getPublicSiteUrl } from '@/lib/seo'
import { courierZone } from '@/lib/delivery/courier-zone'
import { parseDoorAddress } from '@/lib/delivery/door-address'
import { courierOptions } from '@/lib/delivery/google-places'
import { deliveryPriceOf, quoteDelivery } from '@/lib/shop/delivery-price'
import { computeOrderTotals } from '@/lib/shop/order-totals'
import { orderForReview } from '@/lib/reminders/reviews'
import { reviewUploadKey } from '@/lib/shop/review-photos'
import { stripToPlainText, parseStrictRating, safeTextField } from '@/lib/shop/sanitize'
import { composeCheckoutNote, formatRequisitesNote } from '@/lib/payments/public-requisites'

/** Same rule as listingNeedsSizeChoice() on the storefront. */
const needsVariantChoice = (options: { name: string; values?: string[] }[] | null, variantCount: number) =>
  variantCount > 1 && (options ?? []).some((o) => isChoiceAxis(String(o.name ?? '')) && (o.values?.length ?? 0) > 1)

/** Product name in the shopper's language: it goes into the order, the emails and the receipt. */
const localizedProductName = (locale: Locale) =>
  locale === 'ru'
    ? sql<string>`COALESCE(NULLIF(${products.nameRu}, ''), ${products.nameUk})`
    : sql<string>`COALESCE(NULLIF(${products.nameUk}, ''), ${products.nameRu})`

/**
 * Online order whose gateway invoice could not be created. The promo slot is
 * given back at once, otherwise the shopper's retry hits "code already used".
 */
async function cancelUnpaidCheckout(orderId: number, orderNumber: string, note: string) {
  await pool.query(
    `UPDATE orders SET status = 'cancelled', note = COALESCE(note || E'\\n', '') || $1 WHERE id = $2`,
    [note, orderId],
  )
  const { releasePromotionUsageForOrder } = await import('@/lib/shop/promo-usage')
  await releasePromotionUsageForOrder(orderNumber).catch((e) => reportError('checkout.promo-release', e, { context: { orderId } }))
}

// Guest access token cookie (3.4.107, fix 5). The cookie holds ONLY the
// random token — never the order number. The previous behaviour (plain
// order number in the cookie) is gone: anyone who knew an order number
// could read the whole order. The DB stores only the token's SHA-256 hash
// (orders.guest_access_token_hash); a legacy plain-number cookie verifies
// against nothing and grants nothing.
const LAST_ORDER_COOKIE = 'pf_last_order'

async function setGuestAccessCookie(token: string) {
  try {
    const jar = await cookies()
    const secure = secureCookies()
    jar.set(LAST_ORDER_COOKIE, token, {
      path: '/',
      maxAge: 60 * 60 * 2, // 2 hours
      httpOnly: true,
      sameSite: secure ? 'none' : 'lax',
      secure,
    })
  } catch {
    /* cookies unavailable in this context — non-fatal */
  }
}

async function guestTokenFromCookie(): Promise<string | undefined> {
  try {
    return (await cookies()).get(LAST_ORDER_COOKIE)?.value
  } catch {
    return undefined
  }
}

// Issues a fresh guest access token for an order: stores only its SHA-256
// hash on the order row and puts the plaintext token in the cookie. Every
// call rotates the token — a previous token (e.g. from an earlier browser
// or an idempotency replay) stops working, so a leaked token has a short
// lifetime and a replayed submit re-binds the order to this browser.
async function issueGuestAccessToken(orderId: number): Promise<string> {
  const { token, tokenHash } = createGuestAccessToken()
  await db.update(orders).set({ guestAccessTokenHash: tokenHash }).where(eq(orders.id, orderId))
  await setGuestAccessCookie(token)
  return token
}

/**
 * An idempotency key only repeats the shopper's own submit. With another phone
 * it must not hand over the order (and rotate its owner's access token).
 */
function isSameShopper(order: { customerPhone: string | null }, phone: string): boolean {
  const norm = (v: string) => normalizeUaPhone(v) ?? v.trim()
  return order.customerPhone != null && norm(order.customerPhone) === norm(phone)
}

async function canAccessGuestOrder(order: {
  userId: string | null
  guestAccessTokenHash: string | null
}): Promise<boolean> {
  const shopper = await getShopUser()
  if (shopper && order.userId && shopper.id === order.userId) return true
  const token = await guestTokenFromCookie()
  if (!token || !order.guestAccessTokenHash) return false
  return verifyGuestAccessToken(token, order.guestAccessTokenHash)
}

/** Client IP for server actions (no Request object available — use headers). */
async function actionClientIp(): Promise<string> {
  return clientIpFromHeaders(await headers())
}

// Reads the utm_attribution cookie written by lib/shop/utm.ts on landing, so
// the order this checkout produces is tagged with whichever campaign link
// the customer most recently clicked — see migrations/009_google_ads_tracking.sql.
async function readUtmAttribution(): Promise<{
  utmSource: string | null
  utmMedium: string | null
  utmCampaign: string | null
  utmTerm: string | null
  utmContent: string | null
}> {
  const empty = { utmSource: null, utmMedium: null, utmCampaign: null, utmTerm: null, utmContent: null }
  try {
    const store = await cookies()
    const raw = store.get('utm_attribution')?.value
    if (!raw) return empty
    const parsed = JSON.parse(decodeURIComponent(raw)) as Record<string, string>
    return {
      utmSource: parsed.utmSource?.slice(0, 150) || null,
      utmMedium: parsed.utmMedium?.slice(0, 150) || null,
      utmCampaign: parsed.utmCampaign?.slice(0, 150) || null,
      utmTerm: parsed.utmTerm?.slice(0, 150) || null,
      utmContent: parsed.utmContent?.slice(0, 150) || null,
    }
  } catch {
    return empty
  }
}

function variantLabel(options: VariantOptions): string {
  return Object.entries(options)
    .map(([k, v]) => `${k}: ${v}`)
    .join(' / ')
}

// Public base URL for building gateway callback/return links.
// Prefer the production domain: preview deployments (VERCEL_URL) are behind
// Vercel Deployment Protection, so bank webhooks sent there get an auth page
// instead of our callback endpoint and payments never settle automatically.
async function getBaseUrl(): Promise<string> {
  const origin =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.V0_RUNTIME_URL ||
    process.env.VERCEL_PROJECT_PRODUCTION_URL ||
    process.env.VERCEL_URL ||
    ''
  // The domain of Настройки → SEO: a server whose env names none still takes payments.
  if (!origin) return getPublicSiteUrl()
  return origin.startsWith('http') ? origin : `https://${origin}`
}

// Picks the gateway that should handle an "online" storefront payment: active,
// not in test mode, configured, and one we know how to invoice. Returns null so
// the caller can fall back to the built-in demo payment page.
async function pickLiveGateway() {
  const gws = await db.select().from(paymentGateways).orderBy(paymentGateways.sortOrder)
  for (const g of gws) {
    if (!g.isActive || g.isTestMode) continue
    const raw = (g.config ?? {}) as Record<string, string>
    // Presence checks work on the raw (possibly encrypted) config; the
    // config handed to invoice creation is decrypted (lib/secrets.ts).
    if (g.code === 'wayforpay' && raw.merchantAccount && raw.merchantSecretKey && raw.merchantDomainName) {
      return { code: 'wayforpay' as const, config: decryptConfigSecrets(raw, GATEWAY_CONFIG_SECRET_KEYS) }
    }
    if (g.code === 'monobank' && raw.token) {
      return { code: 'monobank' as const, config: decryptConfigSecrets(raw, GATEWAY_CONFIG_SECRET_KEYS) }
    }
    if (g.code === 'liqpay' && raw.publicKey && raw.privateKey) {
      return { code: 'liqpay' as const, config: decryptConfigSecrets(raw, GATEWAY_CONFIG_SECRET_KEYS) }
    }
  }
  return null
}

export type CheckoutItem = { productId: number; quantity: number; variantId?: number }

export type CheckoutInput = {
  firstName: string
  lastName: string
  phone: string
  email?: string
  deliveryMethod: string
  deliveryCity?: string
  deliveryCityRef?: string
  deliveryBranch?: string
  deliveryWarehouseRef?: string
  deliveryAddress?: string
  /** Kept apart from the address: the zone of the courier is asked about the house. */
  deliveryFlat?: string
  paymentMethod: string
  note?: string
  promoCode?: string
  items: CheckoutItem[]
  /** Abandoned-cart token so a completed order marks the cart as recovered. */
  cartToken?: string
  /** Client-generated UUID (one per checkout attempt) — retried submits return the existing order. */
  /** Key of the unpaid order this one replaces (the cart changed after Back from the gateway). */
  replacesKey?: string
  idempotencyKey?: string
}

export type CheckoutResult =
  | { success: false; error: string }
  | {
      success: false
      /** A3: the order exists, but its gateway invoice is still being created by a parallel request. */
      retryable: true
      orderNumber: string
    }
  | {
      success: true
      orderId: number
      orderNumber: string
      total: number
      itemsTotal: number
      discount: number
      promoCode?: string
      paymentMethod: string
      paymentUrl?: string
      requisites?: string
    }

/** Row shape the idempotency lookup and the unique-violation catch share. */
type IdempotentCheckoutOrder = {
  id: number
  orderNumber: string
  total: string | number
  itemsTotal: string | number
  discountTotal: string | number
  promoCode: string | null
  paymentMethod: string | null
}

/**
 * A3: a retried submit can land while the first request is still waiting on
 * the gateway invoice (up to ~15s). The order row is already committed, but
 * the payments row (and its URL) does not exist yet — returning success
 * without a URL shows the shopper a thank-you screen with no way to pay.
 * Wait briefly for the invoice to appear instead of answering immediately.
 * Returns the URL, `null` when it never appeared, or `{ cancelled: true }`
 * when the first request failed the invoice and cancelled the order.
 */
const IDEMPOTENT_INVOICE_WAIT_MS = 12_000
const IDEMPOTENT_INVOICE_POLL_MS = 500

async function waitForInvoicePaymentUrl(
  orderNumber: string,
): Promise<{ url: string } | { cancelled: true } | null> {
  const deadline = Date.now() + IDEMPOTENT_INVOICE_WAIT_MS
  for (;;) {
    const [pay] = await db
      .select({ paymentUrl: payments.paymentUrl })
      .from(payments)
      .where(eq(payments.orderReference, orderNumber))
      .orderBy(desc(payments.createdAt))
      .limit(1)
    if (pay?.paymentUrl) return { url: pay.paymentUrl }
    // The first request may have failed the invoice creation and cancelled
    // the order while we waited — the caller must fall through to a fresh
    // order (the key is released inside the creation transaction).
    const [o] = await db
      .select({ status: orders.status })
      .from(orders)
      .where(eq(orders.orderNumber, orderNumber))
      .limit(1)
    if (!o || o.status === 'cancelled') return { cancelled: true }
    if (Date.now() >= deadline) return null
    await new Promise((r) => setTimeout(r, IDEMPOTENT_INVOICE_POLL_MS))
  }
}

/**
 * Success payload for an already-created order found by idempotency key
 * (lookup hit or unique-violation winner): payment URL, requisites preview
 * and the last-order cookie, same as a fresh checkout.
 *
 * A3: for an ONLINE order the payment URL may not exist yet — the first
 * request is still waiting on the gateway invoice. Never return success
 * without a URL for such an order: wait up to ~12s for the invoice; if it
 * appears, return success with it; if the order is cancelled meanwhile,
 * return null so the caller falls through to a fresh order; otherwise
 * return the retryable variant (not success) so the client retries the
 * same key instead of showing a thank-you screen with no way to pay.
 * Non-online methods (COD, requisites) never have a payment URL, so they
 * return success immediately as before.
 */
async function buildIdempotentCheckoutResult(
  existing: IdempotentCheckoutOrder,
  locale: Locale,
): Promise<CheckoutResult | null> {
  let paymentUrl: string | undefined
  if (existing.paymentMethod === 'online' && Number(existing.total) > 0) {
    const [pay] = await db
      .select({ paymentUrl: payments.paymentUrl })
      .from(payments)
      .where(eq(payments.orderReference, existing.orderNumber))
      .orderBy(desc(payments.createdAt))
      .limit(1)
    paymentUrl = pay?.paymentUrl ?? undefined
    if (!paymentUrl) {
      const waited = await waitForInvoicePaymentUrl(existing.orderNumber)
      if (!waited) {
        await issueGuestAccessToken(existing.id)
        return { success: false, retryable: true, orderNumber: existing.orderNumber }
      }
      if ('cancelled' in waited) return null
      paymentUrl = waited.url
    }
  }
  let requisites: string | undefined
  if (existing.paymentMethod === 'requisites') {
    const { rows } = await pool.query(`SELECT config FROM payment_methods WHERE code='requisites'`)
    const cfg = (rows[0]?.config as Record<string, string> | null) ?? {}
    const { formatRequisitesPreview } = await import('@/lib/payments/public-requisites')
    const loc = locale === 'ru' ? 'ru' as const : 'uk' as const
    requisites = formatRequisitesPreview(cfg, {
      amount: Number(existing.total),
      locale: loc,
      orderNumber: existing.orderNumber,
    })
  }
  await issueGuestAccessToken(existing.id)
  return {
    success: true,
    orderId: existing.id,
    orderNumber: existing.orderNumber,
    total: Number(existing.total),
    itemsTotal: Number(existing.itemsTotal),
    discount: Number(existing.discountTotal),
    promoCode: existing.promoCode ?? undefined,
    // Column is nullable in the schema; the insert always sets it.
    paymentMethod: existing.paymentMethod ?? 'cod',
    paymentUrl,
    requisites,
  }
}

// Creates a storefront order: validates stock against the DB (never trusts
// client prices), decrements inventory, links the customer + account, records
// history, and prepares payment info depending on the chosen method.
export async function createStorefrontOrder(input: CheckoutInput): Promise<CheckoutResult> {
  const locale = await getLocale()
  const t = getDictionary(locale).serverErrors

  // SECURITY: public, unauthenticated server action — rate-limit per IP to
  // stop order-spam floods (every order writes DB rows, upserts a customer and
  // fires admin/customer notifications). Two buckets: burst + sustained.
  const ip = await actionClientIp()
  if (await isRateLimited('checkout', ip, 5) || await isRateLimited('checkout-hourly', ip, 30, 3_600_000)) {
    return { success: false, error: t.rateLimitOrders }
  }

  // Strict validation of hostile input: caps every string, requires a
  // plausible phone/email, rejects NaN / non-integer / oversized quantities
  // (NaN used to slip past the stock check: `p.quantity < NaN` is false) and
  // caps the number of cart lines. See lib/shop/checkout-validation.ts.
  const courier = (await getActiveDeliveryMethods()).find((m) => m.code === 'courier')
  const validated = validateCheckoutInput(input, locale, courierOptions(courier).cash)
  if (!validated.ok) return { success: false, error: validated.error }
  // Sanitized values are already trimmed/capped; null vs undefined is
  // equivalent for every downstream `?.` / `||` use in this function.
  input = validated.value as unknown as CheckoutInput

  // Idempotency: a retried submit (double-tap on slow network, lost
  // response) carries the same key — return the already-created order
  // instead of a duplicate, same pattern as one-click. A CANCELLED order is
  // never returned as success: its gateway invoice creation failed, so it
  // has no payment URL and the shopper would be stuck. The retry creates a
  // fresh order instead, and the key is released from the cancelled row
  // inside the creation transaction below.
  let idempotencyKey = input.idempotencyKey ?? null
  if (idempotencyKey) {
    const [existing] = await db
      .select({
        id: orders.id,
        orderNumber: orders.orderNumber,
        total: orders.total,
        itemsTotal: orders.itemsTotal,
        discountTotal: orders.discountTotal,
        promoCode: orders.promoCode,
        paymentMethod: orders.paymentMethod,
        status: orders.status,
        customerPhone: orders.customerPhone,
      })
      .from(orders)
      .where(eq(orders.idempotencyKey, idempotencyKey))
      .limit(1)
    if (existing && !isSameShopper(existing, input.phone)) {
      idempotencyKey = null
    } else if (existing && existing.status !== 'cancelled') {
      // A3: the order may have been cancelled while we waited for its
      // invoice (null) — fall through to a fresh order; the key is
      // released from the cancelled row inside the creation transaction.
      const r = await buildIdempotentCheckoutResult(existing, locale)
      if (r) return r
    }
  }

  // Back from the payment page with a changed cart: the unpaid order it
  // replaces must not stay around (nor keep a limited promo code busy).
  if (input.replacesKey && input.replacesKey !== input.idempotencyKey) {
    const [old] = await db
      .select({ orderNumber: orders.orderNumber, customerPhone: orders.customerPhone })
      .from(orders)
      .where(and(eq(orders.idempotencyKey, input.replacesKey), eq(orders.status, 'pending_payment')))
      .limit(1)
    if (old && isSameShopper(old, input.phone)) {
      const { expirePendingPayments } = await import('@/lib/payments/expire-pending')
      await expirePendingPayments({ orderNumber: old.orderNumber }).catch((e) => reportError('checkout.replace-order', e))
    }
  }

  // BUGFIX: the static allow-list in validateCheckoutInput is not enough — a
  // method disabled in admin must not be orderable via a direct action call.
  // The storefront form only shows active methods; enforce the same server-side.
  const [activeDelivery, activePayment] = await Promise.all([
    getActiveDeliveryMethods(),
    getActivePaymentMethods(),
  ])
  if (!activeDelivery.some((m) => m.code === input.deliveryMethod)) {
    return { success: false, error: t.invalidDeliveryMethod }
  }
  if (!activePayment.some((m) => m.code === input.paymentMethod)) {
    return { success: false, error: t.invalidPaymentMethod }
  }

  // The form asks the same, but an order can be sent without it.
  let zoneUnknown = false
  if (input.deliveryMethod === 'courier') {
    const street = parseDoorAddress(input.deliveryAddress ?? '').street
    const at = input.deliveryCityRef ? { city: input.deliveryCity, cityRef: input.deliveryCityRef, street } : { city: input.deliveryCity, address: input.deliveryAddress }
    const { status } = await courierZone(courier, at, ip)
    if (status === 'outside') return { success: false, error: t.courierOutside }
    zoneUnknown = status === 'unknown'
  }

  // Load real products to compute authoritative prices and check availability.
  const ids = input.items.map((i) => i.productId)
  const rows = await db
    .select({
      id: products.id,
      name: localizedProductName(locale),
      sku: products.sku,
      price: products.price,
      costPrice: products.costPrice,
      image: products.image,
      quantity: products.quantity,
      isInStock: products.isInStock,
      options: products.options,
      variantsEnabled: products.variantsEnabled,
      availabilityMode: products.availabilityMode,
      salesType: products.salesType,
    })
    .from(products)
    // A cart can outlive the product being hidden from the storefront.
    .where(and(inArray(products.id, ids), sql`${products.deletedAt} IS NULL`, eq(products.isVisible, true)))

  const byId = new Map(rows.map((r) => [r.id, r]))

  // Drop variantId on products with variants disabled, then merge so
  // duplicate parent-SKU lines share one stock check (FIX-13 + FIX-22).
  input.items = mergeCheckoutItems(
    input.items.map((i) =>
      i.variantId != null && !byId.get(i.productId)?.variantsEnabled
        ? { productId: i.productId, quantity: i.quantity }
        : i,
    ),
  )

  // Load any variants referenced by the cart to validate per-variant stock/price.
  // Disabled variants (FIX-22) are ignored — parent product price/qty win.
  const variantIds = input.items
    .filter((i) => i.variantId != null && byId.get(i.productId)?.variantsEnabled)
    .map((i) => i.variantId)
    .filter((v): v is number => typeof v === 'number')
  // Lines without a variant whose product has variants: loaded by product.
  const parentLineIds = input.items
    .filter((i) => i.variantId == null && byId.get(i.productId)?.variantsEnabled)
    .map((i) => i.productId)
  const variantRows =
    variantIds.length || parentLineIds.length
      ? await db
          .select()
          .from(productVariants)
          .where(or(inArray(productVariants.id, variantIds), inArray(productVariants.productId, parentLineIds)))
      : []
  const variantById = new Map(variantRows.map((v) => [v.id, v]))
  // A single variant needs no choice, but its own stock must be written off.
  input.items = input.items.map((i) => {
    if (i.variantId != null || !byId.get(i.productId)?.variantsEnabled) return i
    const own = variantRows.filter((v) => v.productId === i.productId)
    return own.length === 1 ? { ...i, variantId: own[0].id } : i
  })

  const lineItems: {
    productId: number
    variantId: number | null
    variantLabel: string | null
    name: string
    sku: string | null
    image: string | null
    price: number
    costPrice: number | null
    quantity: number
  }[] = []

  for (const it of input.items) {
    const p = byId.get(it.productId)
    if (!p) return { success: false, error: t.someItemsUnavailable }
    const qty = Math.max(1, Math.floor(it.quantity))

    // Preorder products are purchasable at zero stock on the storefront —
    // the same rule here, otherwise checkout rejects what the storefront
    // offers. Fulfillment skips the deduction for these lines.
    const isPreorder = p.availabilityMode === 'preorder'
    if (it.variantId != null && p.variantsEnabled) {
      const v = variantById.get(it.variantId)
      if (!v || v.productId !== p.id) {
        return { success: false, error: fillTemplate(t.variantUnavailable, { name: p.name }) }
      }
      const label = variantLabel((v.options ?? {}) as VariantOptions)
      if ((!v.isInStock || v.quantity < qty) && !isPreorder) {
        return { success: false, error: fillTemplate(t.variantOutOfStock, { name: p.name, label }) }
      }
      if (!(Number(v.price) > 0)) return { success: false, error: t.invalidPrice }
      lineItems.push({
        productId: p.id,
        variantId: v.id,
        variantLabel: label || null,
        name: p.name,
        sku: v.sku ?? p.sku,
        image: v.image ?? p.image,
        price: Number(v.price),
        costPrice: p.costPrice != null ? Number(p.costPrice) : null,
        quantity: qty,
      })
      continue
    }

    // Added to the cart before the product got sizes: the order would not say
    // which one to ship, and its stock would come off the wrong row.
    const own = p.variantsEnabled ? variantRows.filter((v) => v.productId === p.id) : []
    if (needsVariantChoice(p.options, own.length)) {
      return { success: false, error: fillTemplate(t.variantUnavailable, { name: p.name }) }
    }
    if ((!p.isInStock || p.quantity < qty) && !isPreorder) {
      return { success: false, error: fillTemplate(t.productOutOfStock, { name: p.name }) }
    }
    // Same as one-click: an unpriced product is not a free one.
    if (!(Number(p.price) > 0)) return { success: false, error: t.invalidPrice }
    lineItems.push({
      productId: p.id,
      variantId: stockVariantId(p.quantity, own, qty),
      variantLabel: null,
      name: p.name,
      sku: p.sku,
      image: p.image,
      price: Number(p.price),
      costPrice: p.costPrice != null ? Number(p.costPrice) : null,
      quantity: qty,
    })
  }

  const itemsTotal = cents(lineItems.reduce((s, i) => s + i.price * i.quantity, 0))

  // Minimum order amount (Настройки → Общие). Checked against the items
  // subtotal before any discount, and re-validated server-side here since the
  // checkout UI's own check is only a convenience — a client could otherwise
  // bypass it entirely.
  const { minOrder } = await getStoreSettingsInternal()
  if (minOrder.enabled && minOrder.amount > 0 && itemsTotal < minOrder.amount) {
    const dict = getDictionary(locale)
    return {
      success: false,
      error: `${dict.checkout.minOrderPrefix} ${formatPrice(minOrder.amount, 'UAH', locale)}. ${dict.checkout.minOrderAddMore} ${formatPrice(minOrder.amount - itemsTotal, 'UAH', locale)}.`,
    }
  }

  // Authoritatively re-evaluate the promo code AND any automatic ("type:
  // discount") promotion (never trust a client discount). Only the resulting
  // code/amounts are persisted here; usage is recorded at fulfillment.
  const promoLines = lineItems.map((i) => ({
    productId: i.productId,
    price: i.price,
    quantity: i.quantity,
    salesType: byId.get(i.productId)?.salesType ?? 'retail',
  }))

  let manualPromo: Awaited<ReturnType<typeof evaluatePromoCode>> | null = null
  if (input.promoCode?.trim()) {
    manualPromo = await evaluatePromoCode(input.promoCode, promoLines)
    if (!manualPromo.ok) return { success: false, error: manualPromo.error }
  }
  const autoPromo = await findBestAutomaticDiscount(promoLines)

  const combined = combineDiscounts(itemsTotal, manualPromo?.ok ? manualPromo : null, autoPromo.ok ? autoPromo : null)
  const discount = combined.total
  const appliedPromoCode = manualPromo?.ok && combined.manual > 0 ? manualPromo.code : null
  const autoDiscountId = autoPromo.ok && combined.auto > 0 ? autoPromo.promotionId : null
  const autoDiscountAmount = combined.auto

  const deliveryRow = activeDelivery.find((m) => m.code === input.deliveryMethod)
  const deliveryQuote = quoteDelivery(deliveryPriceOf(deliveryRow), cents(itemsTotal - discount))
  const { total, deliveryCost } = computeOrderTotals({ itemsTotal, discount, deliveryCost: deliveryQuote.cost })
  const itemsCount = lineItems.reduce((s, i) => s + i.quantity, 0)
  const orderNumber = await generateUniqueOrderNumber()
  const shopUser = await getShopUser()
  const customerName = `${input.firstName.trim()} ${input.lastName?.trim() ?? ''}`.trim()
  const customerEmail = input.email?.trim() || shopUser?.email?.trim() || null

  // Online-gateway orders start as "pending_payment": they are not finalized
  // (no stock/promo side effects, hidden from the customer's order list) until
  // the payment is confirmed. Cash/requisite orders are placed immediately.
  // A promo code may cover the whole order: there is nothing to pay, and a
  // gateway refuses an invoice for 0, so the order is placed right away.
  const isOnline = input.paymentMethod === 'online' && total > 0
  const utm = await readUtmAttribution()

  // Bank-requisite preview is computed before the write so a failed format
  // cannot leave a committed order without payment details.
  let requisites: string | undefined
  let requisitesNote: string | undefined
  if (input.paymentMethod === 'requisites') {
    const { rows } = await pool.query(`SELECT config FROM payment_methods WHERE code='requisites'`)
    const cfg = (rows[0]?.config as Record<string, string> | null) ?? {}
    const { formatRequisitesPreview } = await import('@/lib/payments/public-requisites')
    const loc = locale === 'ru' ? 'ru' as const : 'uk' as const
    requisites = formatRequisitesPreview(cfg, { amount: Number(total), locale: loc, orderNumber })
    requisitesNote = formatRequisitesNote(requisites, loc)
  }

  let order: { id: number }
  try {
    const shopDays = await shopPreorderDays()
    order = await withDbClient(async (client) => {
      const tx = dbForClient(client)

      // A retried submit after a failed gateway invoice creation: the old
      // order was cancelled, but its idempotency key still blocks the insert
      // (unique index idx_orders_idempotency_key). Release the key from the
      // cancelled row so the fresh order can reuse it — the cancelled row
      // keeps its history, just not the key. A concurrent retry releases the
      // same no-op; the loser of the insert race is handled by the
      // unique-violation catch below. If this transaction rolls back, the
      // release rolls back with it.
      if (idempotencyKey) {
        await tx
          .update(orders)
          .set({ idempotencyKey: null })
          .where(and(eq(orders.idempotencyKey, idempotencyKey), eq(orders.status, 'cancelled')))
      }

      const customerId = await findOrCreateCustomerByPhone(tx, {
        phone: input.phone,
        name: customerName,
        email: customerEmail,
      })

      const [created] = await tx
        .insert(orders)
        .values({
          orderNumber,
          locale,
          idempotencyKey: idempotencyKey ?? null,
          status: isOnline ? 'pending_payment' : 'new',
          ...utm,
          customerId,
          customerName,
          customerPhone: input.phone.trim(),
          customerEmail,
          deliveryMethod: input.deliveryMethod,
          deliveryCity: input.deliveryCity || null,
          deliveryCityRef: input.deliveryCityRef || null,
          deliveryBranch: input.deliveryBranch || null,
          deliveryWarehouseRef: input.deliveryWarehouseRef || null,
          deliveryAddress: [input.deliveryAddress, input.deliveryFlat].filter(Boolean).join(', ') || null,
          paymentMethod: input.paymentMethod,
          paymentStatus: 'unpaid',
          itemsTotal: itemsTotal.toFixed(2),
          deliveryCost: deliveryCost.toFixed(2),
          deliveryFree: deliveryQuote.kind === 'free',
          discountTotal: discount.toFixed(2),
          promoCode: appliedPromoCode,
          autoDiscountId,
          autoDiscountAmount: autoDiscountId ? autoDiscountAmount.toFixed(2) : null,
          total: total.toFixed(2),
          itemsCount,
          note: composeCheckoutNote(requisitesNote, input.note),
          createdBy: shopUser ? shopUser.id : null,
          userId: shopUser ? shopUser.id : null,
        })
        .returning()

      await tx.insert(orderItems).values(
        lineItems.map((i) => ({
          orderId: created.id,
          productId: i.productId,
          variantId: i.variantId,
          variantLabel: i.variantLabel,
          name: i.name,
          sku: i.sku,
          image: i.image,
          price: i.price.toFixed(2),
          costPrice: i.costPrice != null ? i.costPrice.toFixed(2) : null,
          quantity: i.quantity,
          total: (i.price * i.quantity).toFixed(2),
        })),
      )

      await markPreorderLines(client, created.id, shopDays)

      await tx.insert(orderHistory).values({
        orderId: created.id,
        type: 'status',
        message: `Заказ оформлен через сайт (№${orderNumber})`,
        actor: customerName,
      })
      if (zoneUnknown) {
        await tx.insert(orderHistory).values({
          orderId: created.id,
          type: 'delivery',
          message: 'Не вдалося перевірити, чи адреса в зоні кур\'єра: уточніть у покупця',
          actor: 'Система',
        })
      }

      // 3.4.109: reserve the promo slots in the SAME transaction as the
      // order insert, on the same client (FIX-11: a pool connection cannot
      // see the uncommitted order, and a rollback must not leave an
      // orphaned hold). The conditional UPDATE inside claims one slot per
      // promo leg; a lost race throws 'promo-limit' and the whole order
      // rolls back, so the shopper learns the code is exhausted BEFORE
      // paying. Cash/requisite orders consume the reservation right below,
      // in this same transaction, via applyOrderFulfillment; online orders
      // hold it until finalizePaidOrder converts it at payment.
      const { reservePromoUsageForOrder } = await import('@/lib/shop/promo-usage')
      await reservePromoUsageForOrder(
        {
          orderId: created.id,
          orderNumber,
          customerName,
          promoCode: appliedPromoCode,
          discountTotal: discount.toFixed(2),
          autoDiscountId,
          autoDiscountAmount: autoDiscountId ? autoDiscountAmount.toFixed(2) : null,
          total: total.toFixed(2),
        },
        client,
        { strict: true },
      )

      // Cash / requisite orders are finalized right away. Online orders defer
      // their side effects (stock, promo, analytics) until payment is confirmed.
      // Strict stock mode: if the atomic reservation loses a race, the error
      // propagates and this whole transaction rolls back — no oversold order.
      if (!isOnline) {
        await applyOrderFulfillment(created.id, client, { strictStock: true })
      }

      return { id: created.id }
    })
  } catch (e) {
    // Lost a stock race between the availability pre-check and the atomic
    // reservation: the transaction rolled back, tell the shopper plainly.
    if (e instanceof InsufficientStockError) {
      return { success: false, error: t.someItemsUnavailable }
    }
    // Lost a promo race between the availability pre-check (evaluatePromoCode)
    // and the atomic reservation: the transaction rolled back, tell the
    // shopper the code is exhausted instead of the generic invoice error.
    if ((e as Error).message === 'promo-limit') {
      return { success: false, error: t.promoUsageLimitReached }
    }
    // Idempotency race: a parallel submit with the same key won the insert.
    // Return the winner instead of an error — same pattern as one-click.
    if (idempotencyKey && isUniqueViolation(e)) {
      const [winner] = await db
        .select({
          id: orders.id,
          orderNumber: orders.orderNumber,
          total: orders.total,
          itemsTotal: orders.itemsTotal,
          discountTotal: orders.discountTotal,
          promoCode: orders.promoCode,
          paymentMethod: orders.paymentMethod,
          status: orders.status,
          customerPhone: orders.customerPhone,
        })
        .from(orders)
        .where(eq(orders.idempotencyKey, idempotencyKey))
        .limit(1)
      if (winner && winner.status !== 'cancelled' && isSameShopper(winner, input.phone)) {
        // A3: null means the winner was cancelled while we waited for its
        // invoice — fall through to the generic error below (the shopper
        // retries with a fresh key), same as for a cancelled winner.
        const r = await buildIdempotentCheckoutResult(winner, locale)
        if (r) return r
      }
      // The winner is the cancelled row itself (its key was never released):
      // fall through to the generic error — the shopper retries with a
      // fresh key.
    }
    console.error('[checkout] order write failed:', (e as Error).message)
    return { success: false, error: t.paymentInvoiceFailed }
  }

  if (!isOnline) {
    void notifyNewOrder(order.id)
  }

  // Payment handling.
  let paymentUrl: string | undefined
  if (isOnline) {
    const gateway = await pickLiveGateway()
    const baseUrl = await getBaseUrl()

    if (gateway && baseUrl) {
      // Real gateway flow: create an invoice and send the shopper to the gateway.
      const serviceUrl = `${baseUrl}/api/payments/${gateway.code}/callback`
      const returnUrl = `${baseUrl}${localizedPath('/checkout/return', locale)}?orderReference=${encodeURIComponent(orderNumber)}`
      // Invoice creation can throw (network, gateway timeout). Convert the
      // throw into a gateway failure so the order is cancelled, the admin
      // is alerted and the shopper gets a clear error — same as a bad token.
      let result
      try {
        result =
          gateway.code === 'wayforpay'
            ? await wayforpayCreateInvoice(gateway.config, {
                orderReference: orderNumber,
                amount: total,
                currency: 'UAH',
                productName: `${locale === 'ru' ? 'Заказ' : 'Замовлення'} №${orderNumber}`,
                clientEmail: input.email?.trim(),
                clientPhone: input.phone.trim(),
                serviceUrl,
                returnUrl,
              })
            : gateway.code === 'liqpay'
              ? await liqpayCreateInvoice(gateway.config, {
                  orderReference: orderNumber,
                  amount: total,
                  currency: 'UAH',
                  description: `${locale === 'ru' ? 'Заказ' : 'Замовлення'} №${orderNumber}`,
                  clientEmail: input.email?.trim(),
                  serverUrl: serviceUrl,
                  resultUrl: returnUrl,
                })
              : await monobankCreateInvoice(gateway.config, {
                  orderReference: orderNumber,
                  amount: total,
                  currency: 'UAH',
                  description: `${locale === 'ru' ? 'Заказ' : 'Замовлення'} №${orderNumber}`,
                  redirectUrl: returnUrl,
                  webHookUrl: serviceUrl,
                })
      } catch (e) {
        result = { ok: false as const, message: (e as Error).message }
      }

      if (result.ok && result.paymentUrl) {
        try {
          await db.insert(payments).values({
            gatewayCode: gateway.code,
            orderReference: orderNumber,
            invoiceId: result.invoiceId,
            amount: total.toFixed(2),
            currency: 'UAH',
            status: 'pending',
            description: `${locale === 'ru' ? 'Оплата заказа' : 'Оплата замовлення'} №${orderNumber}`,
            customerName,
            customerEmail: input.email?.trim() || null,
            customerPhone: input.phone.trim(),
            paymentUrl: result.paymentUrl,
            rawResponse: (result.raw as object) ?? null,
          })
        } catch (e) {
          console.error('[checkout] payment row failed:', (e as Error).message)
          await cancelUnpaidCheckout(order.id, orderNumber, locale === 'ru' ? 'Не удалось сохранить платёж после создания инвойса шлюза' : 'Не вдалося зберегти платіж після створення інвойса шлюзу')
          return { success: false, error: t.paymentInvoiceFailed }
        }
        paymentUrl = result.paymentUrl // external gateway page
      } else {
        // A LIVE gateway is configured but invoice creation failed (bad token,
        // gateway outage, ...). Never fall through to the demo payment page in
        // this case — the shopper could "pay" without any real charge. Cancel
        // the order and surface the error so it can be retried or fixed.
        // Critical money-flow failure — ping the admin, not just the logs.
        // NOTE: reportError context only accepts { gateway, status } (PII-safe).
        void reportError('payment.gateway-invoice', new Error(result.message ?? 'unknown error'), {
          alertAdmin: true,
          context: { gateway: gateway.code },
        })
        await cancelUnpaidCheckout(order.id, orderNumber, `${locale === 'ru' ? 'Ошибка шлюза' : 'Помилка шлюзу'} ${gateway.code}`)
        return {
          success: false,
          error: t.paymentInvoiceFailed,
        }
      }
    }

    if (!paymentUrl) {
      // No live gateway (unconfigured / test mode). Do not fall through to the
      // built-in demo page — that lets the shopper mark the order paid with no
      // real charge. Cancel and ask them to pick another method.
      await cancelUnpaidCheckout(order.id, orderNumber, locale === 'ru' ? 'Онлайн-оплата недоступна: нет живого шлюза' : 'Онлайн-оплата недоступна: немає живого шлюзу')
      return { success: false, error: t.paymentInvoiceFailed }
    }
  }

  // Mark the abandoned cart recovered only now that the order is final:
  // for online orders the gateway invoice is created above, and every
  // failure path before this point cancels the order and returns early —
  // marking it earlier would flag a cancelled order as recovered.
  if (input.cartToken) {
    await pool
      .query(
        // A cart is saved while the form is being filled in, so an ordinary
        // order has one too. Only a cart that had really been left behind is
        // "recovered"; the others just leave the list.
        `UPDATE abandoned_carts
            SET status = CASE WHEN status = 'reminded' OR created_at < NOW() - INTERVAL '30 minutes'
                              THEN 'recovered' ELSE 'dismissed' END,
                recovered_order_number = $1, updated_at = NOW()
         WHERE token = $2 AND status IN ('open', 'reminded')`,
        [orderNumber, input.cartToken],
      )
      .catch(() => {})
  }

  // Guest confirmation/pay pages are gated on the guest access token
  // (3.4.107, fix 5): bind this browser to the order with a fresh token so
  // /order/[n] and /checkout/pay/[n] are not a public lookup of another
  // customer's PII. SameSite=none in production so WayForPay's cross-site
  // POST return still attaches the cookie.
  await issueGuestAccessToken(order.id)

  return {
    success: true,
    orderId: order.id,
    orderNumber,
    total,
    itemsTotal,
    discount,
    promoCode: appliedPromoCode ?? undefined,
    paymentMethod: input.paymentMethod,
    paymentUrl,
    requisites,
  }
}

export type OneClickOrderInput = {
  productId: number
  variantId?: number
  name: string
  phone: string
  /** Client-generated UUID (one per modal open) — retried submits return the existing order. */
  idempotencyKey?: string
}

export type OneClickOrderResult =
  | { success: false; error: string }
  | {
      success: true
      orderId: number
      orderNumber: string
      total: number
      itemsTotal: number
    }

// One-click ("Купити в 1 клік") order: name + phone only, no cart, no promo,
// no online payment — the manager calls back and confirms delivery details,
// so the order starts as `new` with payment method `cod` and is finalized
// (stock reserved, customer linked, admin notified) right away, exactly like
// a cash/requisite checkout. The price is recomputed from the DB rows — the
// client never sends a price — using the same product/variant rules as
// createStorefrontOrder (see resolveOneClickLine in lib/shop/one-click.ts).
export async function createOneClickOrder(input: OneClickOrderInput): Promise<OneClickOrderResult> {
  const locale = await getLocale()
  const t = getDictionary(locale).serverErrors

  // SECURITY: public, unauthenticated server action — same two-bucket
  // per-IP rate limit as the checkout (own scope, so the two don't eat each
  // other's burst budget).
  const ip = await actionClientIp()
  if (
    (await isRateLimited('one-click', ip, 5)) ||
    (await isRateLimited('one-click-hourly', ip, 30, 3_600_000))
  ) {
    return { success: false, error: t.rateLimitOrders }
  }

  // Strict validation of hostile input: name is capped, the phone must pass
  // the checkout's UA normalization (never stored raw), product/variant ids
  // must be positive integers. See lib/shop/one-click.ts.
  const validated = validateOneClickInput(input, locale)
  if (!validated.ok) return { success: false, error: validated.error }
  const { productId, variantId, name, phone } = validated.value
  let { idempotencyKey } = validated.value

  // Idempotency: a retried submit (double-tap on slow network) carries the
  // same key — return the already-created order instead of a duplicate.
  if (idempotencyKey) {
    const [existing] = await db
      .select({
        id: orders.id,
        orderNumber: orders.orderNumber,
        total: orders.total,
        itemsTotal: orders.itemsTotal,
        customerPhone: orders.customerPhone,
      })
      .from(orders)
      .where(eq(orders.idempotencyKey, idempotencyKey))
      .limit(1)
    if (existing && !isSameShopper(existing, phone)) {
      idempotencyKey = undefined
    } else if (existing) {
      await issueGuestAccessToken(existing.id)
      return {
        success: true,
        orderId: existing.id,
        orderNumber: existing.orderNumber,
        total: Number(existing.total),
        itemsTotal: Number(existing.itemsTotal),
      }
    }
  }

  // Load the real product to compute the authoritative price and check
  // availability — never trust client data for either.
  const productRow = await db
    .select({
      id: products.id,
      name: localizedProductName(locale),
      sku: products.sku,
      price: products.price,
      costPrice: products.costPrice,
      image: products.image,
      quantity: products.quantity,
      isInStockFlag: products.isInStock,
      options: products.options,
      variantsEnabled: products.variantsEnabled,
      availabilityMode: products.availabilityMode,
      salesType: products.salesType,
    })
    .from(products)
    .where(and(eq(products.id, productId), sql`${products.deletedAt} IS NULL`, eq(products.isVisible, true)))
  const first = productRow[0]
  if (!first) return { success: false, error: t.someItemsUnavailable }
  // Same storefront rule as lib/shop/queries.ts toShopProduct: genuinely out
  // of stock when the admin flag is off or quantity is 0. Preorder products
  // stay purchasable at 0 — the same exception the regular checkout applies
  // (availability_mode = 'preorder'), carried on the row so
  // resolveOneClickLine mirrors the checkout line for line.
  const p = {
    ...first,
    inStock: Boolean(first.isInStockFlag) && first.quantity > 0,
    isPreorder: first.availabilityMode === 'preorder',
  }

  // Load the variant referenced by the shopper (if any) to validate
  // per-variant stock/price — same rule as the checkout.
  let variantRow: {
    id: number
    productId: number
    price: string | number | null
    quantity: number
    isInStock: boolean
    sku: string | null
    image: string | null
    options: Record<string, unknown> | null
  } | null = null
  let stockFrom: number | null = null
  if (p.variantsEnabled) {
    const found = await db
      .select()
      .from(productVariants)
      .where(variantId != null ? eq(productVariants.id, variantId) : eq(productVariants.productId, productId))
    if (variantId == null && needsVariantChoice(p.options, found.length)) {
      return { success: false, error: t.invalidVariant }
    }
    if (variantId == null) stockFrom = stockVariantId(p.quantity, found, 1)
    // Without an id: only a single variant can be taken for the shopper.
    const v = found.length === 1 ? found[0] : undefined
    variantRow = v
      ? {
          id: v.id,
          productId: v.productId,
          price: v.price,
          quantity: v.quantity,
          isInStock: Boolean(v.isInStock),
          sku: v.sku,
          image: v.image,
          options: (v.options ?? null) as Record<string, unknown> | null,
        }
      : null
  }

  // A variant id that doesn't resolve to a real variant of THIS product is a
  // validation error — never silently fall back to the base product.
  if (variantId != null) {
    if (!p.variantsEnabled) return { success: false, error: t.invalidVariant }
    if (!variantRow || variantRow.productId !== productId) {
      return { success: false, error: t.invalidVariant }
    }
  }

  const line = resolveOneClickLine(p, variantRow, locale)
  if (!line.ok) return { success: false, error: line.error }
  const item = line.line

  const itemsTotal = item.price

  // Minimum order amount (Настройки → Общие), same server-side check as the
  // checkout — the one-click UI never shows it, so enforce it here.
  const { minOrder } = await getStoreSettingsInternal()
  if (minOrder.enabled && minOrder.amount > 0 && itemsTotal < minOrder.amount) {
    const dict = getDictionary(locale)
    return {
      success: false,
      error: `${dict.checkout.minOrderPrefix} ${formatPrice(minOrder.amount, 'UAH', locale)}. ${dict.checkout.minOrderAddMore} ${formatPrice(minOrder.amount - itemsTotal, 'UAH', locale)}.`,
    }
  }

  // The product page advertises the automatic promotion: apply it here too.
  const autoPromo = await findBestAutomaticDiscount([
    { productId, price: item.price, quantity: 1, salesType: p.salesType ?? 'retail' },
  ])
  const discount = autoPromo.ok ? autoPromo.discount : 0
  const autoDiscountId = autoPromo.ok ? autoPromo.promotionId : null
  const autoDiscountAmount = autoPromo.ok ? autoPromo.discount.toFixed(2) : null
  const { total } = computeOrderTotals({ itemsTotal, discount, deliveryCost: 0 })
  const orderNumber = await generateUniqueOrderNumber()
  const shopUser = await getShopUser()
  const customerEmail = shopUser?.email?.trim() || null
  const utm = await readUtmAttribution()

  let order: { id: number }
  try {
    const shopDays = await shopPreorderDays()
    order = await withDbClient(async (client) => {
      const tx = dbForClient(client)

      const customerId = await findOrCreateCustomerByPhone(tx, { phone, name, email: customerEmail })

      const [created] = await tx
        .insert(orders)
        .values({
          orderNumber,
          locale,
          status: 'new',
          ...utm,
          customerId,
          customerName: name,
          customerPhone: phone,
          customerEmail,
          // Delivery details are confirmed by the manager on the call-back,
          // so no delivery method is chosen up front.
          deliveryMethod: null,
          // The manager agrees on the payment; cash on delivery may be switched off.
          paymentMethod: (await getActivePaymentMethods()).some((m) => m.code === 'cod') ? 'cod' : null,
          paymentStatus: 'unpaid',
          itemsTotal: itemsTotal.toFixed(2),
          deliveryCost: '0',
          discountTotal: discount.toFixed(2),
          autoDiscountId,
          autoDiscountAmount,
          total: total.toFixed(2),
          itemsCount: 1,
          currency: 'UAH',
          note: 'Швидке замовлення (1 клік): менеджер уточнить доставку та деталі.',
          createdBy: shopUser ? shopUser.id : null,
          userId: shopUser ? shopUser.id : null,
          idempotencyKey: idempotencyKey ?? null,
        })
        .returning()

      await tx.insert(orderItems).values({
        orderId: created.id,
        productId: item.productId,
        variantId: item.variantId ?? stockFrom,
        variantLabel: item.variantLabel,
        name: item.name,
        sku: item.sku,
        image: item.image,
        price: item.price.toFixed(2),
        costPrice: item.costPrice != null ? item.costPrice.toFixed(2) : null,
        quantity: 1,
        total: item.price.toFixed(2),
      })

      await markPreorderLines(client, created.id, shopDays)

      await tx.insert(orderHistory).values({
        orderId: created.id,
        type: 'status',
        message: `Замовлення в 1 клік оформлено через сайт (№${orderNumber})`,
        actor: name,
      })

      const { reservePromoUsageForOrder } = await import('@/lib/shop/promo-usage')
      await reservePromoUsageForOrder(
        {
          orderId: created.id,
          orderNumber,
          customerName: name,
          promoCode: null,
          discountTotal: discount.toFixed(2),
          autoDiscountId,
          autoDiscountAmount,
          total: total.toFixed(2),
        },
        client,
        { strict: true },
      )

      // COD-equivalent: finalized right away like cash/requisite orders
      // (stock reservation, promo usage, analytics side effects). Strict
      // stock mode: a lost stock race rolls the whole transaction back.
      await applyOrderFulfillment(created.id, client, { strictStock: true })

      return { id: created.id }
    })
  } catch (e) {
    // Lost a stock race between the availability pre-check and the atomic
    // reservation: the transaction rolled back, tell the shopper plainly.
    if (e instanceof InsufficientStockError) {
      return { success: false, error: t.someItemsUnavailable }
    }
    if ((e as Error).message === 'promo-limit') {
      return { success: false, error: t.promoUsageLimitReached }
    }
    // Idempotency race: a parallel submit with the same key won the insert.
    // Return the winner instead of an error.
    if (idempotencyKey && isUniqueViolation(e)) {
      const [winner] = await db
        .select({
          id: orders.id,
          orderNumber: orders.orderNumber,
          total: orders.total,
          itemsTotal: orders.itemsTotal,
          customerPhone: orders.customerPhone,
        })
        .from(orders)
        .where(eq(orders.idempotencyKey, idempotencyKey))
        .limit(1)
      if (winner && isSameShopper(winner, phone)) {
        await issueGuestAccessToken(winner.id)
        return {
          success: true,
          orderId: winner.id,
          orderNumber: winner.orderNumber,
          total: Number(winner.total),
          itemsTotal: Number(winner.itemsTotal),
        }
      }
    }
    console.error('[one-click] order write failed:', (e as Error).message)
    return { success: false, error: t.paymentInvoiceFailed }
  }

  void notifyNewOrder(order.id)

  // Guest confirmation page is gated on the guest access token
  // (3.4.107, fix 5) — bind this browser to the order so /order/[n]
  // isn't a public lookup of PII.
  await issueGuestAccessToken(order.id)

  return {
    success: true,
    orderId: order.id,
    orderNumber,
    total,
    itemsTotal,
  }
}

// Guest order-confirmation / pay-page lookup. The 12-digit order number is
// only an identifier now (see lib/orders/order-number.ts), never a
// credential — the page leaks PII (phone, email, address), so it requires
// the guest access token from the pf_last_order cookie (3.4.107, fix 5)
// or the logged-in owner. A legacy plain-number cookie grants nothing;
// shoppers without a token use the phone-verified lookup instead. Rate-limit
// leftover guesses with the shared limiter (audit: lookup limiter, 3.4.96):
// the previous in-process Map was keyed by a spoofable header value, grew
// without bound, and ran a full-map sweep on every insert past 10k entries.
// The shared limiter is Postgres-backed on prod, so buckets live in the
// rate_limits table (pruned daily by analytics-retention) and expired keys
// are reused by the upsert instead of accumulating.

// Resolves a guest access token (the pf_last_order cookie value) to its
// order number via the stored SHA-256 hash. Used by the gateway return
// route, which no longer receives an order number from the cookie
// (3.4.107, fix 5). A legacy plain-number cookie is not a token and
// resolves to nothing — it must never be treated as an order number.
export async function getOrderNumberByGuestToken(token: string): Promise<string | null> {
  if (!isGuestAccessTokenFormat(token)) return null
  const [order] = await db
    .select({ orderNumber: orders.orderNumber })
    .from(orders)
    .where(eq(orders.guestAccessTokenHash, hashGuestAccessToken(token)))
    .limit(1)
  return order?.orderNumber ?? null
}

export async function getOrderByNumber(orderNumber: string) {
  if (await isRateLimited('order-lookup', await actionClientIp(), 20)) return null
  const [order] = await db.select().from(orders).where(eq(orders.orderNumber, orderNumber)).limit(1)
  if (!order) return null
  if (!(await canAccessGuestOrder(order))) return null
  const items = await db.select().from(orderItems).where(eq(orderItems.orderId, order.id))
  const productSlugs = await getProductSlugMap(items.map((i) => i.productId))
  const [payment] = await db
    .select()
    .from(payments)
    .where(eq(payments.orderReference, orderNumber))
    .orderBy(desc(payments.createdAt))
    .limit(1)
  return { order, items, productSlugs, payment: payment ?? null }
}

// Storefront "check payment status" button on the pay/return page. Re-queries
// the gateway for the authoritative status and settles the order accordingly.
export async function checkOrderPaymentStatus(
  orderNumber: string,
): Promise<{ ok: boolean; status: string; message?: string }> {
  // Public action that triggers outbound gateway API calls — rate-limit so it
  // cannot be scripted to hammer WayForPay/Monobank with our credentials.
  if (await isRateLimited('payment-status', await actionClientIp(), 30)) {
    return { ok: false, status: 'unknown', message: 'Слишком много запросов, попробуйте позже' }
  }
  const [order] = await db.select().from(orders).where(eq(orders.orderNumber, orderNumber)).limit(1)
  if (!order || !(await canAccessGuestOrder(order))) {
    return { ok: false, status: 'unknown', message: 'Платёж не найден' }
  }
  const [payment] = await db
    .select()
    .from(payments)
    .where(eq(payments.orderReference, orderNumber))
    .orderBy(desc(payments.createdAt))
    .limit(1)
  if (!payment) return { ok: false, status: 'unknown', message: 'Платёж не найден' }

  const [gateway] = await db
    .select()
    .from(paymentGateways)
    .where(eq(paymentGateways.code, payment.gatewayCode))
    .limit(1)
  const cfg = decryptConfigSecrets(
    (gateway?.config ?? {}) as Record<string, string>,
    GATEWAY_CONFIG_SECRET_KEYS,
  )

  const result =
    payment.gatewayCode === 'wayforpay'
      ? await wayforpayCheckStatus(cfg, orderNumber)
      : payment.gatewayCode === 'monobank' && payment.invoiceId
        ? await monobankCheckStatus(cfg, payment.invoiceId)
        : payment.gatewayCode === 'liqpay'
          ? await liqpayCheckStatus(cfg, orderNumber)
          : null
  if (!result) return { ok: true, status: payment.status }

  // A failed re-fetch must not re-settle the order with the stale status —
  // report the failure and leave the order untouched.
  if (!result.ok || !result.status) {
    return { ok: false, status: payment.status, message: 'Не удалось проверить статус у шлюза, попробуйте позже' }
  }

  await settlePayment(orderNumber, result.status, {
    eventType: 'status',
    message: `Проверка статуса: ${result.status}`,
    amount: result.amount,
    currency: result.currency,
    refundedAmount: result.refundedAmount,
    raw: result.raw,
  })
  return { ok: true, status: result.status }
}

const myOrderColumns = {
  id: orders.id,
  orderNumber: orders.orderNumber,
  status: orders.status,
  paymentStatus: orders.paymentStatus,
  paymentMethod: orders.paymentMethod,
  note: orders.note,
  createdAt: orders.createdAt,
  total: orders.total,
  discountTotal: orders.discountTotal,
  deliveryCost: orders.deliveryCost,
  promoCode: orders.promoCode,
  trackingNumber: orders.trackingNumber,
  customerName: orders.customerName,
  customerPhone: orders.customerPhone,
  customerEmail: orders.customerEmail,
  deliveryMethod: orders.deliveryMethod,
  deliveryCity: orders.deliveryCity,
  deliveryBranch: orders.deliveryBranch,
  deliveryAddress: orders.deliveryAddress,
  userId: orders.userId,
}

const myOrderItemColumns = {
  id: orderItems.id,
  orderId: orderItems.orderId,
  productId: orderItems.productId,
  name: orderItems.name,
  image: orderItems.image,
  quantity: orderItems.quantity,
  price: orderItems.price,
  total: orderItems.total,
  variantLabel: orderItems.variantLabel,
  preorderDays: orderItems.preorderDays,
}

// Order history is keyed by the account only. The phone number is NOT
// verified at registration, so matching guest orders by the last 9 digits
// let anyone who registered with someone else's number see (and claim)
// their orders — removed, no OTP is added by design.
function orderOwnership(userId: string) {
  return eq(orders.userId, userId)
}

export async function getMyOrders(page = 1) {
  const user = await getShopUser()
  if (!user) return []
  try {
    // Order history is keyed by the account only (see orderOwnership).
    const ownership = orderOwnership(user.id)
    // Hide orders still awaiting online payment: they only become real orders
    // once the gateway confirms payment (status flips to 'new').
    // Explicit columns — `select()` would 500 if production is missing a later
    // orders.* column (utm_*, auto_discount_*, stock_restored).
    const rows = await db
      .select(myOrderColumns)
      .from(orders)
      .where(and(ownership, ne(orders.status, 'pending_payment')))
      .orderBy(desc(orders.createdAt), desc(orders.id))
      .limit(MY_ORDERS_PAGE_SIZE)
      .offset((Math.min(1000, Math.max(1, Math.trunc(Number(page)) || 1)) - 1) * MY_ORDERS_PAGE_SIZE)
    if (rows.length === 0) return []
    const allItems = await db
      .select(myOrderItemColumns)
      .from(orderItems)
      .where(
        inArray(
          orderItems.orderId,
          rows.map((r) => r.id),
        ),
      )
    const productSlugs = await getProductSlugMap(allItems.map((i) => i.productId))
    return rows.map((order) => {
      const items = allItems.filter((i) => i.orderId === order.id)
      return {
        id: order.id,
        orderNumber: order.orderNumber,
        status: order.status,
        paymentStatus: order.paymentStatus,
        createdAt: order.createdAt,
        total: order.total,
        items,
        productSlugs,
        itemsCount: items.reduce((n, i) => n + i.quantity, 0),
      }
    })
  } catch (e) {
    console.error('[account/orders] getMyOrders failed:', e)
    throw e
  }
}

/**
 * Dashboard aggregates over ALL of the shopper's orders (no LIMIT): the real
 * order count and lifetime spend. Cancelled and fully-refunded orders don't
 * count as spend — the money came back; a partial refund is subtracted.
 */
export async function getMyOrderSummary(): Promise<{ ordersCount: number; totalSpent: number }> {
  const user = await getShopUser()
  if (!user) return { ordersCount: 0, totalSpent: 0 }
  const ownership = orderOwnership(user.id)
  const [row] = await db
    .select({
      count: sql<number>`count(*)`,
      total: sql<string | null>`sum(case when ${orders.status} <> 'cancelled' and ${orders.paymentStatus} <> 'refunded' then ${orders.total} - coalesce((select sum(p.refunded_amount) from payments p where p.order_reference = ${orders.orderNumber}), 0) else 0 end)`,
    })
    .from(orders)
    .where(and(ownership, ne(orders.status, 'pending_payment')))
  return {
    ordersCount: Number(row?.count ?? 0),
    totalSpent: Number(row?.total ?? 0),
  }
}

export async function getMyOrderDetail(orderId: number) {

  const user = await getShopUser()
  if (!user) return null
  try {
    // Same ownership rule as getMyOrders: by account only.
    const ownership = orderOwnership(user.id)
    // Explicit columns — `select()` 500s (then this catch turned it into 404)
    // if production is missing a later orders.* column.
    const [order] = await db
      .select(myOrderColumns)
      .from(orders)
      .where(and(eq(orders.id, orderId), ownership, ne(orders.status, 'pending_payment')))
      .limit(1)
    if (!order) return null
    const items = await db
      .select(myOrderItemColumns)
      .from(orderItems)
      .where(eq(orderItems.orderId, order.id))
    const productSlugs = await getProductSlugMap(items.map((i) => i.productId))
    return { order, items, productSlugs }
  } catch (e) {
    console.error('[account/orders] getMyOrderDetail failed:', e)
    return null
  }
}

/** Validates a public product id and confirms the product exists. */
async function resolveFeedbackProductId(
  rawId: unknown,
  notFoundError: string,
): Promise<{ productId: number } | { error: string }> {
  const productId = Math.floor(Number(rawId))
  if (!Number.isSafeInteger(productId) || productId < 1 || productId > INT32_MAX) {
    return { error: notFoundError }
  }
  const [product] = await db
    .select({ id: products.id })
    .from(products)
    .where(and(eq(products.id, productId), isNull(products.deletedAt)))
    .limit(1)
  if (!product) return { error: notFoundError }
  return { productId }
}

export async function submitReview(input: {
  productId: number
  rating: number
  body: string
  pros?: string
  cons?: string
  authorName?: string
  authorEmail?: string
  /** From the link in the review-request letter: proves the purchase. */
  orderKey?: string
}): Promise<{ success: boolean; error?: string; id?: number; uploadKey?: string }> {
  const locale = await getLocale()
  const dict = getDictionary(locale)
  // Public, unauthenticated write — rate-limit per IP to stop spam floods.
  if (await isFeedbackRateLimited('reviews')) {
    return { success: false, error: dict.serverErrors.rateLimitGeneric }
  }
  const user = await getShopUser()
  const name = safeTextField(input.authorName, 120) ?? safeTextField(user?.name, 120) ?? dict.common.anonymous
  // 3.4.109 #7: store plain text, not raw HTML — the body/pros/cons render
  // as plain React text downstream. Emptiness is checked AFTER stripping,
  // so markup-only input ('<b></b>') is rejected instead of stored empty.
  const body = stripToPlainText(typeof input.body === 'string' ? input.body : '')
  if (!body) return { success: false, error: dict.serverErrors.reviewTextRequired }
  const resolved = await resolveFeedbackProductId(input.productId, dict.serverErrors.productNotFound)
  if ('error' in resolved) return { success: false, error: resolved.error }
  const productId = resolved.productId
  const rating = parseStrictRating(input.rating)
  if (rating == null) return { success: false, error: 'Оцінка має бути цілим числом від 1 до 5' }
  const order = typeof input.orderKey === 'string' ? await orderForReview(input.orderKey, productId) : null
  const [review] = await db.insert(productReviews).values({
    productId,
    authorName: name,
    authorEmail: order?.email ?? safeTextField(input.authorEmail, 255) ?? safeTextField(user?.email, 255),
    isVerifiedPurchase: order != null,
    rating,
    body: body.slice(0, 5000),
    pros: (typeof input.pros === 'string' ? stripToPlainText(input.pros).slice(0, 2000) : '') || null,
    cons: (typeof input.cons === 'string' ? stripToPlainText(input.cons).slice(0, 2000) : '') || null,
    status: 'pending',
  }).returning({ id: productReviews.id })
  return { success: true, id: review.id, uploadKey: reviewUploadKey(review.id) }
}

export async function submitQuestion(input: {
  productId: number
  question: string
  authorName?: string
  authorEmail?: string
}) {
  const dict = getDictionary(await getLocale())
  // Public, unauthenticated write — rate-limit per IP to stop spam floods.
  if (await isFeedbackRateLimited('questions')) {
    return { success: false, error: dict.serverErrors.rateLimitGeneric }
  }
  const user = await getShopUser()
  const name = safeTextField(input.authorName, 120) ?? safeTextField(user?.name, 120) ?? dict.common.anonymous
  // 3.4.109 #7: store plain text, not raw HTML — see submitReview above.
  const question = stripToPlainText(typeof input.question === 'string' ? input.question : '')
  if (!question) return { success: false, error: dict.serverErrors.questionRequired }
  const resolved = await resolveFeedbackProductId(input.productId, dict.serverErrors.productNotFound)
  if ('error' in resolved) return { success: false, error: resolved.error }
  const productId = resolved.productId
  await db.insert(productQuestions).values({
    productId,
    authorName: name,
    authorEmail: safeTextField(input.authorEmail, 255) ?? safeTextField(user?.email, 255),
    question: question.slice(0, 3000),
    status: 'pending',
  })
  return { success: true }
}

// Shared per-IP limiter for the storefront review/question forms (server
// actions can't read the IP from a Request object, so resolve it via headers).
async function isFeedbackRateLimited(scope: string): Promise<boolean> {
  return await isRateLimited(scope, clientIpFromHeaders(await headers()), 5)
}
