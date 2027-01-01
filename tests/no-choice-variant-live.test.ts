import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { liveDatabase } from './helpers/live-db'

// "Типорозмір" variants are never offered to the shopper, but their stock is
// what the admin form saves. Same mocks as checkout-live.test.ts.
vi.mock('next/cache', () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn(), unstable_cache: (fn: unknown) => fn }))
vi.mock('next/headers', () => ({
  headers: async () => new Headers(),
  cookies: async () => ({ get: () => undefined, set: () => {} }),
}))
vi.mock('@/lib/server-errors', () => ({ reportError: vi.fn(async () => {}) }))
vi.mock('@/lib/notifications', () => ({ notifyNewOrder: vi.fn(async () => {}) }))
vi.mock('@/lib/i18n/server', () => ({ getLocale: async () => 'uk' }))
vi.mock('@/lib/session', () => ({ getShopUser: async () => null, getAdminUser: async () => null }))
vi.mock('@/lib/api/rate-limit', async (original) => ({
  ...(await original<typeof import('@/lib/api/rate-limit')>()),
  isRateLimited: async () => false,
}))

const live = await liveDatabase('no_choice_variant_test')

describe.skipIf(!live.available)('product whose variants are not a choice', () => {
  let pool: typeof import('@/lib/db').pool

  beforeAll(async () => {
    pool = await live.create()
    await pool.query(`INSERT INTO delivery_methods (code, name, is_active) VALUES ('nova_poshta', 'NP', true)`)
    await pool.query(`INSERT INTO payment_methods (code, name, is_active) VALUES ('cod', 'c', true)`)
  }, 30_000)
  afterAll(live.drop)

  const charger = async (slug: string, quantity: number) => {
    const { rows } = await pool.query(
      `INSERT INTO products (name_uk, slug, price, quantity, is_visible, is_in_stock, variants_enabled, options)
       VALUES ('Зарядка', $1, 100, $2, true, true, true, '[{"name":"Типорозмір","type":"text","values":["AA","AAA"]}]') RETURNING id`,
      [slug, quantity],
    )
    const id = Number(rows[0].id)
    await pool.query(
      `INSERT INTO product_variants (product_id, options, price, quantity, is_in_stock)
       VALUES ($1, '{"Типорозмір":"AA"}', 120, 2, true), ($1, '{"Типорозмір":"AAA"}', 120, 5, true)`,
      [id],
    )
    return id
  }
  const stock = async (id: number) =>
    (
      await pool.query(
        `SELECT quantity AS own, (SELECT SUM(quantity)::int FROM product_variants WHERE product_id = $1) AS variants
           FROM products WHERE id = $1`,
        [id],
      )
    ).rows[0]
  const order = async (productId: number, quantity: number) => {
    const { createStorefrontOrder } = await import('@/app/actions/shop')
    return createStorefrontOrder({
      firstName: 'Іван', lastName: 'П', phone: '+380671112233', deliveryMethod: 'nova_poshta',
      deliveryCity: 'Київ', deliveryBranch: 'Відділення №1', paymentMethod: 'cod', items: [{ productId, quantity }],
    })
  }

  it('writes the sale off the variants too, at the price the shopper saw', async () => {
    const id = await charger('charger-1', 7)
    expect(await order(id, 3)).toMatchObject({ success: true, total: 300 })
    expect(await stock(id)).toEqual({ own: 4, variants: 4 })
    const { createOneClickOrder } = await import('@/app/actions/shop')
    expect(await createOneClickOrder({ productId: id, name: 'Іван', phone: '+380671112233' })).toMatchObject({ success: true })
    expect(await stock(id)).toEqual({ own: 3, variants: 3 })
    const { rows } = await pool.query('SELECT variant_label, price::float FROM order_items WHERE product_id = $1', [id])
    expect(rows).toEqual([{ variant_label: null, price: 100 }, { variant_label: null, price: 100 }])
  })

  it('keeps to the product when its stock and the variants already differ', async () => {
    const id = await charger('charger-2', 4)
    expect(await order(id, 1)).toMatchObject({ success: true })
    expect(await stock(id)).toEqual({ own: 3, variants: 7 })
  })
})
