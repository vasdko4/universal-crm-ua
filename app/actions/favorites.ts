'use server'

import { pool } from '@/lib/db'
import { getShopUser } from '@/lib/session'
import { getProductsByIds, type ShopProduct } from '@/lib/shop/queries'
import { getLocale } from '@/lib/i18n/server'
import { INT32_MAX } from '@/lib/shop/checkout-validation'

// Bound the public id list: without a cap a single call can hand the query
// an arbitrarily large array (recently-viewed caps at 12 the same way).
const MAX_FAVORITE_IDS = 1000

const isProductId = (n: number) => Number.isInteger(n) && n > 0 && n <= INT32_MAX

// Resolve full product data for the given favorite ids. Works for guests too
// (the ids come from the client provider, which reads localStorage when logged out).
export async function getFavoriteProducts(ids: number[]): Promise<ShopProduct[]> {
  const clean = Array.from(
    new Set((ids || []).map((n) => Number(n)).filter(isProductId)),
  ).slice(0, MAX_FAVORITE_IDS)
  if (clean.length === 0) return []
  const locale = await getLocale()
  return getProductsByIds(clean, locale)
}

// All actions are scoped to the current session user (there is no RLS on the
// Better Auth tables), so every query filters by the authenticated user id.

export async function getFavoriteIds(): Promise<number[]> {
  const user = await getShopUser()
  if (!user) return []
  const { rows } = await pool.query<{ product_id: number }>(
    // Same products as the list shows: the badge must not count hidden ones.
    `SELECT f.product_id FROM user_favorites f
     JOIN products p ON p.id = f.product_id AND p.deleted_at IS NULL AND p.is_visible
     WHERE f.user_id = $1 ORDER BY f.created_at DESC, f.id DESC`,
    [user.id],
  )
  return rows.map((r) => Number(r.product_id))
}

export async function addFavorite(productId: number): Promise<{ success: boolean }> {
  const user = await getShopUser()
  if (!user) return { success: false }
  if (!isProductId(productId)) return { success: false }
  await pool.query(
    `INSERT INTO user_favorites (user_id, product_id)
     SELECT $1, id FROM products WHERE id = $2
     ON CONFLICT (user_id, product_id) DO NOTHING`,
    [user.id, productId],
  )
  return { success: true }
}

export async function removeFavorite(productId: number): Promise<{ success: boolean }> {
  const user = await getShopUser()
  if (!user) return { success: false }
  await pool.query(`DELETE FROM user_favorites WHERE user_id = $1 AND product_id = $2`, [
    user.id,
    productId,
  ])
  return { success: true }
}

/** Guest favorites the list will not show: hidden or deleted since they were added. */
export async function getUnavailableFavoriteIds(ids: number[]): Promise<number[]> {
  const clean = Array.from(new Set((ids || []).map((n) => Number(n)).filter(isProductId))).slice(0, MAX_FAVORITE_IDS)
  if (clean.length === 0) return []
  const { rows } = await pool.query<{ id: number }>(
    `SELECT id FROM products WHERE id = ANY($1::int[]) AND deleted_at IS NULL AND is_visible`,
    [clean],
  )
  const visible = new Set(rows.map((r) => Number(r.id)))
  return clean.filter((id) => !visible.has(id))
}

// Merge guest favorites (kept in localStorage) into the account on login.
// Returns the full, de-duplicated list of favorite ids afterwards.
export async function mergeFavorites(ids: number[]): Promise<number[]> {
  const user = await getShopUser()
  if (!user) return []
  const clean = Array.from(
    new Set((ids || []).map((n) => Number(n)).filter(isProductId)),
  ).slice(0, MAX_FAVORITE_IDS)
  if (clean.length > 0) {
    // The browser may remember a product that no longer exists: it is skipped,
    // otherwise the foreign key would reject the whole list at every login.
    await pool.query(
      `INSERT INTO user_favorites (user_id, product_id)
       SELECT $1, id FROM products WHERE id = ANY($2::int[])
       ON CONFLICT (user_id, product_id) DO NOTHING`,
      [user.id, clean],
    )
  }
  return getFavoriteIds()
}
