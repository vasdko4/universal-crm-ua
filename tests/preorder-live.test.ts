import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { liveDatabase } from './helpers/live-db'

vi.mock('server-only', () => ({}))

const live = await liveDatabase('preorder_test')

describe.skipIf(!live.available)('preorder lines of an order', () => {
  let pool: typeof import('@/lib/db').pool
  beforeAll(async () => {
    pool = await live.create()
    await pool.query(`INSERT INTO products (id, name_uk, slug, price, quantity, is_in_stock, availability_mode, preorder_days, variants_enabled) VALUES
      (1, 'Свій термін', 'a', 1, 0, false, 'preorder', 30, false), (2, 'Термін магазину', 'b', 1, 0, false, 'preorder', NULL, false),
      (3, 'Є на складі', 'c', 1, 2, true, 'preorder', 30, false), (4, 'Звичайний', 'd', 1, 5, true, 'default', 30, false),
      (5, 'Варіанти', 'e', 1, 3, true, 'preorder', NULL, true)`)
    await pool.query(`INSERT INTO product_variants (id, product_id, price, quantity, is_in_stock, options) VALUES (51, 5, 1, 0, false, '{}'), (52, 5, 1, 3, true, '{}')`)
    await pool.query(`INSERT INTO orders (id, order_number, customer_name, customer_phone) VALUES (1, 'X1', 'Т', '+380671112233'), (2, 'X2', 'Т', '+380671112233')`)
    await pool.query(`INSERT INTO order_items (order_id, product_id, variant_id, name, quantity) VALUES
      (1, 1, NULL, '1', 1), (1, 2, NULL, '2', 1), (1, 3, NULL, '3 є', 2), (1, 3, NULL, '3 більше', 3), (1, 4, NULL, '4', 9), (1, 5, 51, '5 нема', 1), (1, 5, 52, '5 є', 1), (2, 2, NULL, 'чужий', 1)`)
  }, 30_000)
  afterAll(live.drop)

  it('are marked with the term, others stay as they are', async () => {
    const { markPreorderLines } = await import('@/lib/shop/preorder-lines')
    const marks = async (order: number) =>
      Object.fromEntries((await pool.query('SELECT name, preorder_days FROM order_items WHERE order_id = $1', [order])).rows.map((r) => [r.name, r.preorder_days]))
    await markPreorderLines(pool, 1, 14)
    expect(await marks(1)).toEqual({ '1': 30, '2': 14, '3 є': null, '3 більше': 30, '4': null, '5 нема': 14, '5 є': null })
    expect(await marks(2)).toEqual({ чужий: null })
    await markPreorderLines(pool, 2, null)
    expect(await marks(2)).toEqual({ чужий: 0 })
  })
})
