'use server'

import { pool } from '@/lib/db'
import { assertPermission } from '@/lib/session'

export type AdminSearchResults = {
  products: { id: number; name: string; sku: string | null }[]
  orders: { id: number; orderNumber: string; customerName: string | null }[]
}

/** Ctrl+K global search: products by name/SKU, orders by number/customer. */
export async function adminSearch(query: string): Promise<AdminSearchResults> {
  await assertPermission('dashboard')
  const q = query.trim()
  if (q.length < 2) return { products: [], orders: [] }
  const like = `%${q}%`
  const [products, orders] = await Promise.all([
    pool.query(
      `SELECT id, name_uk, sku FROM products
        WHERE deleted_at IS NULL AND (name_uk ILIKE $1 OR name_ru ILIKE $1 OR sku ILIKE $1)
        ORDER BY id DESC LIMIT 8`,
      [like],
    ),
    pool.query(
      `SELECT id, order_number, customer_name FROM orders
        WHERE order_number ILIKE $1 OR customer_name ILIKE $1 OR customer_phone ILIKE $1
        ORDER BY id DESC LIMIT 8`,
      [like],
    ),
  ])
  return {
    products: products.rows.map((r) => ({ id: r.id, name: r.name_uk, sku: r.sku })),
    orders: orders.rows.map((r) => ({
      id: r.id,
      orderNumber: r.order_number,
      customerName: r.customer_name,
    })),
  }
}

/** Latest order id, for the new-order sound alert in the open admin. */
export async function latestOrderId(): Promise<number> {
  await assertPermission('orders')
  const { rows } = await pool.query('SELECT COALESCE(MAX(id), 0) AS id FROM orders')
  return Number(rows[0]?.id ?? 0)
}
