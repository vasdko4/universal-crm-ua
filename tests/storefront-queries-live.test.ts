import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { liveDatabase } from './helpers/live-db'

vi.mock('server-only', () => ({}))
vi.mock('next/cache', () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn(), unstable_cache: (f: unknown) => f }))
vi.mock('@/lib/session', () => ({ assertPermission: async () => ({ id: 'a' }), assertWritePermission: async () => ({ id: 'a' }) }))

const live = await liveDatabase('storefront_queries_test')

describe.skipIf(!live.available)('storefront and payment reads on a live database', () => {
  let pool: typeof import('@/lib/db').pool

  beforeAll(async () => {
    pool = await live.create()
    await pool.query(`INSERT INTO categories (id, name_uk, name_ru, slug) VALUES (1, 'К', 'К', 'k')`)
    // 1 is the page's product; 2 is hidden, 3 deleted, 4 sold out, 5-8 are for sale.
    await pool.query(`
      INSERT INTO products (id, name_uk, slug, price, quantity, is_in_stock, is_visible, deleted_at)
      SELECT i, 'Товар ' || i, 'p' || i, 100, CASE WHEN i = 4 THEN 0 ELSE 5 END, i <> 4, i <> 2, CASE WHEN i = 3 THEN NOW() END
      FROM generate_series(1, 8) i`)
    await pool.query(`INSERT INTO product_category (product_id, category_id) SELECT i, 1 FROM generate_series(1, 8) i`)
    await pool.query(`
      INSERT INTO product_characteristics (product_id, name, value) VALUES
      (5, 'Розмір', 'S'), (6, 'Розмір', 'S'), (7, 'Розмір', 'M'), (8, 'Розмір', 'M'),
      (5, 'Колір', 'Синій'), (6, 'Колір', 'Синій'), (7, 'Колір', 'Червоний'), (8, 'Колір', 'Червоний')`)
  }, 30_000)
  afterAll(live.drop)

  it('related products are not used up by hidden, deleted and sold-out ones', async () => {
    const { getRelatedProducts } = await import('@/lib/shop/queries')
    const related = await getRelatedProducts(1, [1], 4)
    expect(related.map((p) => p.id).sort()).toEqual([5, 6, 7, 8])
  })

  it('a chosen facet value leaves the other values of that facet to choose from', async () => {
    const { getCatalogFacets } = await import('@/lib/shop/queries')
    const facets = await getCatalogFacets({ categoryId: 1, charFilters: [{ name: 'Розмір', value: 'S' }] })
    const values = Object.fromEntries(facets.map((f) => [f.name, f.values.map((v) => v.value).sort()]))
    expect(values).toEqual({ Розмір: ['M', 'S'], Колір: ['Синій'] })
  })

  it('search finds unfinished words and other endings, names before descriptions', async () => {
    const { getCatalogProducts } = await import('@/lib/shop/queries')
    await pool.query(`
      INSERT INTO products (id, name_uk, name_ru, slug, description_uk, price, quantity, is_in_stock, is_visible) VALUES
      (21, 'Кросівки бігові Air Flow, білі', 'Кроссовки беговые Air Flow, белые', 's21', '', 1, 5, true, true),
      (22, 'Кабель USB-C', NULL, 's22', '', 1, 5, true, true),
      (23, 'Устілки', NULL, 's23', 'Для кросівок і кросівки, кросівки', 1, 5, true, true)`)
    const find = async (search: string) => (await getCatalogProducts({ search, locale: 'uk' })).items.map((p) => p.id)
    expect(await find('крос')).toEqual([21, 23])
    expect(await find('кабелі')).toEqual([22])
    expect(await find('usb-c каб')).toEqual([22])
    expect(await find('біг крос')).toEqual([21])
    // Russian spelling and a typo reach the closest word of a long name.
    expect(await find('кросовки')).toEqual([21])
    expect(await find('кавоварка')).toEqual([])
    expect(await find("' & !:*")).toEqual([])
    await pool.query(`DELETE FROM products WHERE id > 20`)
  })

  it('a used-up promotion is not announced on the product page', async () => {
    const { getProductPromotionDeadline } = await import('@/lib/shop/queries')
    await pool.query(`
      INSERT INTO promotions (name, type, discount_type, discount_value, target_type, starts_at, is_active, usage_limit, used_count)
      VALUES ('Акція', 'discount', 'percentage', 10, 'all', NOW() - INTERVAL '1 day', true, 5, 4)`)
    expect(await getProductPromotionDeadline(1)).toEqual({ name: 'Акція', endsAt: null })
    await pool.query(`UPDATE promotions SET used_count = 5`)
    expect(await getProductPromotionDeadline(1)).toBeNull()
  })

  it('a promotion over many products shows the ones on sale first', async () => {
    const { getPromotionProducts } = await import('@/lib/shop/queries')
    await pool.query(`
      INSERT INTO products (id, name_uk, slug, price, quantity, is_in_stock, is_visible)
      SELECT i, 'Акційний ' || i, 'promo' || i, 100, CASE WHEN i = 400 THEN 5 ELSE 0 END, i = 400, true
      FROM generate_series(101, 400) i`)
    const promo = { targetType: 'products', targetProductIds: Array.from({ length: 300 }, (_, i) => 101 + i) }
    const shown = await getPromotionProducts(promo as never, 8)
    expect(shown[0]?.id).toBe(400)
    await pool.query(`DELETE FROM products WHERE id > 100`)
  })

  it('filter counts follow the price and stock filters, like the list', async () => {
    const { getCatalogFacets, getCatalogProducts, getPriceBounds } = await import('@/lib/shop/queries')
    const before = (await pool.query('SELECT price FROM products WHERE id = 5')).rows[0].price
    await pool.query('UPDATE products SET price = 777 WHERE id IN (5, 6)')
    const params = { categoryId: 1, minPrice: 700 }
    expect((await getCatalogProducts(params)).total).toBe(2)
    expect((await getCatalogFacets(params)).flatMap((f) => f.values)).toEqual([
      { value: 'Синій', count: 2 },
      { value: 'S', count: 2 },
    ])
    expect((await getPriceBounds(params)).min).toBeLessThan(700)
    await pool.query('UPDATE products SET price = $1 WHERE id IN (5, 6)', [before])
  })

  it('furniture sizes are filtered by range, and offered only where asked', async () => {
    const { getCatalogFacets, getCatalogProducts } = await import('@/lib/shop/queries')
    await pool.query(`INSERT INTO product_characteristics (product_id, name, value) VALUES
      (5, 'Ширина', '75 см'), (6, 'Ширина, мм', '800'), (7, 'Габарити (ШхВхГ)', '200х90х95 см'), (8, 'Ширина сидіння', '70 см'), (5, 'Стиль', 'Лофт'), (6, 'Стиль', 'Лофт')`)
    const found = async (...charFilters: { name: string; value: string }[]) =>
      (await getCatalogProducts({ charFilters })).items.map((p) => p.id).sort()
    expect(await found({ name: 'Ширина', value: '60–80 см' })).toEqual([5, 6])
    expect(await found({ name: 'Ширина', value: '60–80 см' }, { name: 'Ширина', value: '160–200 см' })).toEqual([5, 6, 7])
    expect(await found({ name: 'Ширина', value: '60–80 см' }, { name: 'Висота', value: '80–100 см' })).toEqual([])
    const names = async (furniture: boolean) => (await getCatalogFacets({ furniture })).map((f) => f.name)
    expect((await names(true)).slice(0, 3)).toEqual(['Ширина', 'Висота', 'Глибина'])
    expect(await names(true)).toContain('Стиль')
    expect(await names(false)).not.toEqual(expect.arrayContaining(['Ширина']))
    expect(await names(false)).not.toContain('Стиль')
    const width = (await getCatalogFacets({ furniture: true, charFilters: [{ name: 'Ширина', value: '60–80 см' }] })).find((f) => f.name === 'Ширина')
    expect(width?.values).toEqual([{ value: '60–80 см', count: 2 }, { value: '160–200 см', count: 1 }])
    await pool.query(`DELETE FROM product_characteristics WHERE name ~ '^(Шир|Габ|Стиль)'`)
  })

  it('a promotion badge promises only what the product alone gets', async () => {
    const { attachPromoBadges, getProductsByIds } = await import('@/lib/shop/queries')
    await pool.query('DELETE FROM promotions')
    await pool.query(`
      INSERT INTO promotions (name, type, discount_type, discount_value, target_type, starts_at, is_active, min_order_amount, exclude_wholesale)
      VALUES ('Від тисячі', 'discount', 'percentage', 10, 'all', NOW() - INTERVAL '1 day', true, 1000, true)`)
    await pool.query(`UPDATE products SET price = CASE WHEN id = 5 THEN 500 ELSE 1500 END,
                             sales_type = CASE WHEN id = 7 THEN 'wholesale' ELSE 'retail' END WHERE id IN (5, 6, 7)`)
    const items = await attachPromoBadges(await getProductsByIds([5, 6, 7]))
    expect(items.map((p) => [p.id, p.promoDiscountPct, p.promoFixed])).toEqual([
      [5, null, true],
      [6, 10, false],
      [7, null, false],
    ])
    await pool.query('DELETE FROM promotions')
  })

  it('the ad feed skips demo goods, and sold-out ones do not use up its limit', async () => {
    const { getFeedProducts } = await import('@/lib/shop/queries')
    const { DEMO_SLUGS } = await import('@/lib/demo-catalog')
    await pool.query(
      `INSERT INTO products (id, name_uk, slug, price, quantity, is_in_stock, is_visible) VALUES (30, 'Демо', $1, 5, 5, true, true)`,
      [DEMO_SLUGS[0]],
    )
    expect((await getFeedProducts('uk')).map((p) => p.id)).not.toContain(30)
    const [first] = await getFeedProducts('uk', 1)
    expect(first.inStock).toBe(true)
    await pool.query('DELETE FROM products WHERE id = 30')
  })

  it('payment totals cover every page', async () => {
    const { getPayments } = await import('@/app/actions/payments')
    await pool.query(`
      INSERT INTO payments (gateway_code, order_reference, amount, refunded_amount, status)
      SELECT 'liqpay', 'r' || i, 10, CASE WHEN i = 1 THEN 4 ELSE 0 END, CASE WHEN i = 1 THEN 'partially_refunded' WHEN i <= 60 THEN 'paid' ELSE 'pending' END
      FROM generate_series(1, 70) i`)
    const page = await getPayments({ page: 2 })
    expect(page.items.length).toBeLessThan(70)
    expect(page.stats).toEqual({ paid: 600, refunded: 4, pending: 10 })
  })
})
