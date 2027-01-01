'use server'

import { headers } from 'next/headers'
import { pool } from '@/lib/db'
import { clientIpFromHeaders, isRateLimited } from '@/lib/api/rate-limit'
import { getDictionary } from '@/lib/i18n/dictionaries'
import { getLocale } from '@/lib/i18n/server'
import { isUnsubscribeLink, optOut } from '@/lib/reminders/optout'
import { stockAlertsOn } from '@/lib/reminders/enabled'
import { looksLikeEmail } from '@/lib/text'

/** Letters one address can wait for: enough for a person, useless for flooding a stranger. */
const MAX_WAITING = 20

/** Storefront: "tell me when it is back". */
export async function requestStockAlert(input: {
  productId: number
  variantId?: number | null
  email: string
}): Promise<{ success: boolean; error?: string }> {
  const locale = await getLocale()
  const errors = getDictionary(locale).serverErrors
  if (await isRateLimited('stock-alert', clientIpFromHeaders(await headers()), 10, 600_000)) {
    return { success: false, error: errors.rateLimitGeneric }
  }
  const email = typeof input.email === 'string' ? input.email.trim() : ''
  if (email.length > 255 || !looksLikeEmail(email)) return { success: false, error: errors.invalidEmail }
  const variantId = input.variantId ?? null
  const ids = [input.productId, variantId ?? 1]
  if (!ids.every((id) => Number.isInteger(id) && id > 0 && id <= 2147483647)) {
    return { success: false, error: errors.productNotFound }
  }
  if (!(await stockAlertsOn())) return { success: false, error: errors.productNotFound }
  const { rows } = await pool.query(
    `SELECT 1 FROM products p WHERE p.id = $1 AND p.deleted_at IS NULL AND p.is_visible
        AND ($2::int IS NULL OR EXISTS (SELECT 1 FROM product_variants v WHERE v.id = $2 AND v.product_id = p.id))`,
    [input.productId, variantId],
  )
  if (rows.length === 0) return { success: false, error: errors.productNotFound }
  await pool.query(
    `INSERT INTO stock_alerts (product_id, variant_id, email, locale)
     SELECT $1::int, $2::int, $3::text, $4::text
      WHERE (SELECT COUNT(*) FROM stock_alerts WHERE lower(email) = lower($3::text) AND sent_at IS NULL) < $5::int
     ON CONFLICT DO NOTHING`,
    [input.productId, variantId, email, locale, MAX_WAITING],
  )
  return { success: true }
}

/** The button on /unsubscribe. A link alone changes nothing: mail scanners open every link. */
export async function unsubscribe(email: string, key: string): Promise<{ success: boolean }> {
  if (typeof email !== 'string' || typeof key !== 'string' || !isUnsubscribeLink(email, key)) return { success: false }
  await optOut(email)
  return { success: true }
}
