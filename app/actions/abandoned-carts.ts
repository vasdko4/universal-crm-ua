'use server'

import { and, desc, eq, inArray, sql } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { db, pool } from '@/lib/db'
import { abandonedCarts, type AbandonedCart } from '@/lib/db/schema'
import { assertPermission, assertWritePermission } from '@/lib/session'
import { auditLog, fillAuditTemplate } from '@/lib/audit-log'
import { getAdminDictionary } from '@/lib/i18n/admin/dictionaries'
import { sendCartLetter } from '@/lib/reminders/carts'
import { letterShop } from '@/lib/reminders/letter'
import { clientIpFromHeaders, isRateLimited } from '@/lib/api/rate-limit'
import { headers } from 'next/headers'

export type AbandonedCartItem = {
  productId: number
  variantId?: number | null
  name: string
  price: number
  quantity: number
  image: string | null
}

/**
 * Public (storefront) action: upserts an abandoned-cart snapshot keyed by a
 * client-generated token. Called from the checkout form once the visitor has
 * entered contact info. Rate of writes is naturally limited by the debounce
 * on the client. No auth — but nothing sensitive is exposed: it only stores
 * what the visitor themselves typed.
 */
export async function saveAbandonedCart(input: {
  token: string
  name?: string
  phone?: string
  email?: string
  items: AbandonedCartItem[]
}): Promise<{ ok: boolean }> {
  if (await isRateLimited('abandoned-cart', clientIpFromHeaders(await headers()), 20, 60_000)) return { ok: false }

  const token = input.token?.trim()
  // Token must look like our client-generated id — reject junk early.
  if (!token || !/^[a-z0-9-]{16,64}$/i.test(token)) return { ok: false }
  if (!input.items?.length) return { ok: false }
  // Require at least one way to contact the visitor, otherwise the row is useless.
  const phone = input.phone?.trim().slice(0, 32) || null
  const email = input.email?.trim().slice(0, 255) || null
  const name = input.name?.trim().slice(0, 120) || null
  if (!phone && !email) return { ok: false }

  // Visitor-supplied lines are untrusted: drop rows without a usable
  // product id (NaN serializes to null in JSONB), clamp prices to finite
  // non-negative values and quantities to 1..999.
  const items = input.items
    .slice(0, 50)
    .map((i) => {
      const priceNum = Number(i.price)
      return {
        productId: Number(i.productId),
        variantId: Number.isInteger(i.variantId) && Number(i.variantId) > 0 ? i.variantId : null,
        name: String(i.name).slice(0, 255),
        price: Number.isFinite(priceNum) && priceNum >= 0 ? priceNum : 0,
        quantity: Math.min(999, Math.max(1, Math.floor(Number(i.quantity) || 1))),
        image: i.image ? String(i.image).slice(0, 500) : null,
      }
    })
    .filter((i) => Number.isFinite(i.productId) && i.productId > 0)
  if (items.length === 0) return { ok: false }
  const itemsTotal = items.reduce((s, i) => s + i.price * i.quantity, 0)
  const itemsCount = items.reduce((s, i) => s + i.quantity, 0)

  try {
    await pool.query(
      `INSERT INTO abandoned_carts (token, customer_name, customer_phone, customer_email, items, items_total, items_count, status, updated_at)
       VALUES ($1, $2, $3, $4, $5::jsonb, $6, $7, 'open', NOW())
       ON CONFLICT (token) DO UPDATE SET
         customer_name = EXCLUDED.customer_name,
         customer_phone = EXCLUDED.customer_phone,
         customer_email = EXCLUDED.customer_email,
         items = EXCLUDED.items,
         items_total = EXCLUDED.items_total,
         items_count = EXCLUDED.items_count,
         -- A cart that was already recovered/dismissed but is filled again re-opens.
         status = CASE WHEN abandoned_carts.status IN ('recovered','dismissed') THEN 'open' ELSE abandoned_carts.status END,
         -- The token outlives an order, so a re-opened row is a new cart.
         created_at = CASE WHEN abandoned_carts.status IN ('recovered','dismissed') THEN NOW() ELSE abandoned_carts.created_at END,
         reminded_at = CASE WHEN abandoned_carts.status IN ('recovered','dismissed') THEN NULL ELSE abandoned_carts.reminded_at END,
         recovered_order_number = NULL,
         updated_at = NOW()`,
      [token, name, phone, email, JSON.stringify(items), itemsTotal.toFixed(2), itemsCount],
    )
  } catch (e) {
    console.error('[abandoned-cart] save failed:', (e as Error).message)
    return { ok: false }
  }

  return { ok: true }
}

/* ---------------------------------- Admin ---------------------------------- */

export type AbandonedCartsStats = {
  open: number
  reminded: number
  recovered: number
  potentialRevenue: number
}

export async function getAbandonedCarts(): Promise<{
  carts: AbandonedCart[]
  stats: AbandonedCartsStats
}> {
  await assertPermission('abandoned_carts')
  // Only carts idle for 30+ minutes count as abandoned; fresher ones are
  // probably still being checked out right now.
  const abandonedWhere = sql`(${abandonedCarts.status} = 'open' AND ${abandonedCarts.updatedAt} < NOW() - INTERVAL '30 minutes')
      OR ${abandonedCarts.status} IN ('reminded', 'recovered')`
  const carts = await db
    .select()
    .from(abandonedCarts)
    .where(abandonedWhere)
    .orderBy(desc(abandonedCarts.updatedAt))
    .limit(300)

  // Stats are aggregated over ALL matching carts in SQL — the 300-row list
  // above is only the display page, so summing it understated the totals.
  const [statsRow] = await db
    .select({
      open: sql<number>`coalesce(sum(case when ${abandonedCarts.status} = 'open' then 1 else 0 end), 0)::int`,
      reminded: sql<number>`coalesce(sum(case when ${abandonedCarts.status} = 'reminded' then 1 else 0 end), 0)::int`,
      recovered: sql<number>`coalesce(sum(case when ${abandonedCarts.status} = 'recovered' then 1 else 0 end), 0)::int`,
      potentialRevenue: sql<string>`coalesce(sum(case when ${abandonedCarts.status} in ('open', 'reminded') then ${abandonedCarts.itemsTotal} else 0 end), 0)`,
    })
    .from(abandonedCarts)
    .where(abandonedWhere)
  const stats: AbandonedCartsStats = {
    open: statsRow?.open ?? 0,
    reminded: statsRow?.reminded ?? 0,
    recovered: statsRow?.recovered ?? 0,
    potentialRevenue: Number(statsRow?.potentialRevenue ?? 0),
  }
  return { carts, stats }
}

/** Sends a reminder email to the visitor who abandoned the cart. */
export async function sendCartReminder(id: number): Promise<{ success: boolean; error?: string }> {
  const user = await assertWritePermission('abandoned_carts')
  const ac = getAdminDictionary(user.locale).abandonedCarts
  const [cart] = await db.select().from(abandonedCarts).where(eq(abandonedCarts.id, id)).limit(1)
  if (!cart) return { success: false, error: ac.errorNotFound }
  // The list may be stale: do not nag someone who has already bought.
  if (cart.status !== 'open' && cart.status !== 'reminded') return { success: false, error: ac.errorClosed }
  if (!cart.customerEmail) return { success: false, error: ac.errorNoEmail }

  const shop = await letterShop()
  // Staff see the cart before pressing the button, so its own lines are sent.
  const result = await sendCartLetter(cart.customerEmail, (cart.items as AbandonedCartItem[]) ?? [], shop, shop.defaultLocale)
  // Nothing went out: the cart stays open for a retry.
  if (result !== 'sent') return { success: false, error: result === 'off' ? ac.errorSmtp : ac.errorSend }

  await db
    .update(abandonedCarts)
    .set({ status: 'reminded', remindedAt: new Date(), updatedAt: new Date() })
    // An order placed while the email was going out stays recovered.
    .where(and(eq(abandonedCarts.id, id), inArray(abandonedCarts.status, ['open', 'reminded'])))

  void auditLog({
    userId: user.id, userName: user.name, userEmail: user.email,
    action: 'update', entity: 'abandoned_cart', entityId: id,
    details: fillAuditTemplate(getAdminDictionary(user.locale).auditLog.cartReminderSent, {
      email: cart.customerEmail,
    }),
  })

  revalidatePath('/admin/abandoned-carts')
  return { success: true }
}

/** Removes carts from the list (e.g. spam or handled by phone). */
export async function dismissAbandonedCarts(ids: number[]): Promise<{ success: boolean }> {
  const user = await assertWritePermission('abandoned_carts')
  if (!ids.length) return { success: false }
  await db
    .update(abandonedCarts)
    .set({ status: 'dismissed', updatedAt: new Date() })
    .where(inArray(abandonedCarts.id, ids))
  void auditLog({
    userId: user.id, userName: user.name, userEmail: user.email,
    action: 'delete', entity: 'abandoned_cart',
    details: fillAuditTemplate(getAdminDictionary(user.locale).auditLog.cartsHidden, {
      count: ids.length,
    }),
  })
  revalidatePath('/admin/abandoned-carts')
  return { success: true }
}
