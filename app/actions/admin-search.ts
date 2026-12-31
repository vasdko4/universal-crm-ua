'use server'

import { pool } from '@/lib/db'
import { assertPermission } from '@/lib/session'
import { escapeLikeWildcards, sanitizeSearch } from '@/lib/api/helpers'
import { hasPermission } from '@/lib/permissions'

export type AdminSearchResults = {
  products: { id: number; name: string; sku: string | null }[]
  orders: { id: number; orderNumber: string; customerName: string | null }[]
}

/** Ctrl+K global search: products by name/SKU, orders by number/customer. */
export async function adminSearch(query: string): Promise<AdminSearchResults> {
  const user = await assertPermission('dashboard')
  const q = sanitizeSearch(String(query ?? '')).trim().replace(/^[№#]\s*/, '')
  if (q.length < 2) return { products: [], orders: [] }
  const like = `%${escapeLikeWildcards(q)}%`
  // "050 123-45-67" finds +380501234567; other texts match no phone this way.
  const digits = /^[+\d\s().-]+$/.test(q) ? q.replace(/\D/g, '') : ''
  const phone = digits.length >= 5 ? `%${digits}%` : ''
  const none = { rows: [] }
  // Same rights as the sections the results open.
  const [products, orders] = await Promise.all([
    !hasPermission(user.permissions, 'products') ? none : pool.query(
      `SELECT id, COALESCE(NULLIF(name_uk, ''), name_ru) AS name, sku FROM products
        WHERE deleted_at IS NULL AND (name_uk ILIKE $1 ESCAPE '\\' OR name_ru ILIKE $1 ESCAPE '\\' OR sku ILIKE $1 ESCAPE '\\'
          OR EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = products.id AND v.sku ILIKE $1 ESCAPE '\\'))
        ORDER BY id DESC LIMIT 8`,
      [like],
    ),
    !hasPermission(user.permissions, 'orders') ? none : pool.query(
      `SELECT id, order_number, customer_name FROM orders
        WHERE order_number ILIKE $1 ESCAPE '\\' OR customer_name ILIKE $1 ESCAPE '\\' OR customer_phone ILIKE $1 ESCAPE '\\'
           OR ($2 <> '' AND regexp_replace(customer_phone, '\\D', '', 'g') LIKE $2)
        ORDER BY id DESC LIMIT 8`,
      [like, phone],
    ),
  ])
  return {
    products: products.rows.map((r) => ({ id: r.id, name: r.name, sku: r.sku })),
    orders: orders.rows.map((r) => ({
      id: r.id,
      orderNumber: r.order_number,
      customerName: r.customer_name,
    })),
  }
}

/**
 * Orders staff can work on, for the new-order sound in the open admin: their
 * number and the newest one, as a cancellation can hide a new order in the
 * number alone. An online order counts from its payment: until then there is nothing
 * to pack, and most of the unpaid ones never become orders.
 */
export async function activeOrdersState(): Promise<{ count: number; newestId: number }> {
  await assertPermission('orders')
  const { rows } = await pool.query(
    `SELECT COUNT(*)::int AS count, COALESCE(MAX(id), 0)::int AS newest_id FROM orders WHERE status NOT IN ('pending_payment', 'cancelled')`,
  )
  return { count: rows[0].count, newestId: rows[0].newest_id }
}
