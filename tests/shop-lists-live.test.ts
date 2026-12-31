import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { liveDatabase } from './helpers/live-db'

const user = { id: 'u1', name: 'U', email: 'u@example.com', role: 'admin', locale: 'uk', permissions: ['*'] }
vi.mock('server-only', () => ({}))
vi.mock('next/cache', () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn(), unstable_cache: (f: unknown) => f }))
vi.mock('next/headers', () => ({ headers: async () => new Headers(), cookies: async () => ({ get: () => undefined }) }))
vi.mock('@/lib/session', () => ({
  getShopUser: async () => user,
  getAdminUser: async () => user,
  assertPermission: async () => user,
  assertAnyPermission: async () => user,
  assertWritePermission: async () => user,
}))

const live = await liveDatabase('shop_lists_test')

describe.skipIf(!live.available)('favourites, searches and reports on a live database', () => {
  let pool: typeof import('@/lib/db').pool

  beforeAll(async () => {
    pool = await live.create()
    await pool.query(`INSERT INTO "user" (id, name, email) VALUES ('u1', 'U', 'u@example.com')`)
    await pool.query(`
      INSERT INTO products (id, name_uk, slug, price, is_visible, deleted_at) VALUES
      (1, 'A', 'a', 1, true, NULL), (2, 'B', 'b', 1, false, NULL), (3, 'C', 'c', 1, true, NOW())`)
  }, 30_000)
  afterAll(live.drop)

  it('guest favourites survive a product that no longer exists', async () => {
    const { mergeFavorites, addFavorite } = await import('@/app/actions/favorites')
    expect(await mergeFavorites([1, 2, 3, 999, 99_999_999_999])).toEqual([1])
    expect(await addFavorite(999)).toEqual({ success: true })
    const { rows } = await pool.query('SELECT product_id FROM user_favorites ORDER BY 1')
    expect(rows.map((r) => r.product_id)).toEqual([1, 2, 3])
  })

  it('promotions are found by code, articles and pages by the Russian title', async () => {
    const { getPromotions } = await import('@/app/actions/promotions')
    const { getArticles } = await import('@/app/actions/articles')
    const { getPages } = await import('@/app/actions/pages')
    await pool.query(`
      INSERT INTO promotions (name, type, promo_code, discount_type, discount_value, target_type, starts_at)
      VALUES ('Осінь', 'promocode', 'SALE10', 'percentage', 10, 'all', NOW())`)
    await pool.query(`INSERT INTO articles (title, title_ru, slug) VALUES ('Як обрати', 'Как выбрать', 'x')`)
    await pool.query(`INSERT INTO pages (title, title_ru, slug) VALUES ('Про нас', 'О магазине', 'about-x')`)
    expect((await getPromotions({ search: 'sale' })).total).toBe(1)
    expect((await getArticles({ search: 'выбрать' })).total).toBe(1)
    expect((await getPages({ search: 'магазине' })).total).toBe(1)
  })

  it('the checkout funnel counts both languages; a customer is one phone', async () => {
    const { getCheckoutFunnel, getCustomerInsights } = await import('@/app/actions/analytics')
    await pool.query(`
      INSERT INTO analytics_events (type, path, session_id) VALUES
      ('add_to_cart', '/product/a', 's1'), ('add_to_cart', '/ru/product/a', 's2'),
      ('pageview', '/checkout', 's1'), ('pageview', '/ru/checkout', 's2'), ('pageview', '/checkouts', 's3')`)
    await pool.query(`
      INSERT INTO orders (order_number, customer_name, customer_phone, total, status, payment_status, payment_method, created_at) VALUES
      ('1', 'Іван', '+380501112233', 100, 'done', 'paid', 'cod', NOW() - INTERVAL '1 minute'),
      ('2', 'Іван Петренко', '+380501112233', 50, 'done', 'paid', 'cod', NOW())`)
    const funnel = await getCheckoutFunnel()
    expect(funnel.stages.map((s) => s.value).slice(0, 2)).toEqual([2, 2])
    expect((await getCustomerInsights(30)).topCustomers).toEqual([
      { name: 'Іван Петренко', phone: '+380501112233', orders: 2, total: 150 },
    ])
  })

  it('a page marked for the menu gets there, and its SEO fields are used in Ukrainian only', async () => {
    const { getMenuPages, getPageBySlug } = await import('@/lib/shop/pages')
    await pool.query(`
      INSERT INTO pages (title, title_ru, slug, status, show_in_menu, menu_title, meta_title, meta_description) VALUES
      ('Гарантія та повернення', 'Гарантия', 'warranty', 'published', true, 'Гарантія', 'SEO', 'SEO опис'),
      ('Чернетка', NULL, 'draft-x', 'draft', true, NULL, NULL, NULL)`)
    expect(await getMenuPages('uk')).toEqual([{ slug: 'warranty', title: 'Гарантія' }])
    expect(await getMenuPages('ru')).toEqual([{ slug: 'warranty', title: 'Гарантия' }])
    expect(await getPageBySlug('warranty', 'uk')).toMatchObject({ metaTitle: 'SEO', metaDescription: 'SEO опис' })
    expect(await getPageBySlug('warranty', 'ru')).toMatchObject({ metaTitle: null, metaDescription: null })
  })

  it('the account total leaves out refunded and cancelled orders', async () => {
    const { getMyOrderSummary } = await import('@/app/actions/shop')
    await pool.query(`
      INSERT INTO orders (order_number, user_id, total, status, payment_status) VALUES
      ('S1', 'u1', 100, 'done', 'paid'), ('S2', 'u1', 50, 'done', 'refunded'), ('S3', 'u1', 30, 'cancelled', 'unpaid'),
      ('S4', 'u1', 80, 'done', 'partially_refunded')`)
    await pool.query(`INSERT INTO payments (order_reference, gateway_code, amount, refunded_amount, status) VALUES ('S4', 'liqpay', 80, 20, 'partially_refunded')`)
    expect(await getMyOrderSummary()).toEqual({ ordersCount: 4, totalSpent: 160 })
  })
})
