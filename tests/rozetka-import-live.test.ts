import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { liveDatabase } from './helpers/live-db'

const { fetchRozetkaProductDetailed, downloadImagesLocally } = vi.hoisted(() => ({
  fetchRozetkaProductDetailed: vi.fn(),
  downloadImagesLocally: vi.fn(),
}))
vi.mock('next/cache', () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }))
vi.mock('@/lib/session', () => {
  const staff = async () => ({ id: 'r', name: 'R', email: 'r@example.com', locale: 'uk' })
  return { assertPermission: staff, assertWritePermission: staff }
})
vi.mock('@/lib/rozetka-import/scraper', async (original) => ({
  ...(await original<typeof import('@/lib/rozetka-import/scraper')>()),
  fetchRozetkaProductDetailed,
}))
vi.mock('@/lib/prom-import/download-images', () => ({ downloadImagesLocally }))

const live = await liveDatabase('rozetka_import_test')

describe.skipIf(!live.available)('Rozetka import on a live database', () => {
  let pool: typeof import('@/lib/db').pool
  beforeAll(async () => {
    pool = await live.create()
  }, 30_000)
  afterAll(live.drop)

  const sofa = {
    rozetkaId: 777, nameUk: 'Диван', nameRu: 'Диван прямой', descriptionUk: '<p>Опис дивана</p>', descriptionRu: '<p>О диване</p>',
    price: 9000, oldPrice: null, availability: 'in_stock', images: ['https://content.rozetka.com.ua/1.jpg'],
    categoriesUk: ['Меблі'], categoriesRu: ['Мебель'], brand: 'Крафт', metaTitleUk: 'Диван', metaDescriptionUk: 'Опис', hasRu: true,
    attributesUk: [{ name: 'Ширина', value: '200 см' }, { name: 'Колір', value: 'Синій' }], attributesRu: [],
  }
  const run = async (product: Record<string, unknown>) => {
    const { continueRozetkaImport } = await import('@/app/actions/rozetka-import')
    fetchRozetkaProductDetailed.mockResolvedValue({ ok: true, product })
    downloadImagesLocally.mockResolvedValue(['/uploads/products/r.webp'])
    const { rows } = await pool.query(
      `INSERT INTO import_tasks (file_name, source_type, status, total_items, state) VALUES ('r', 'rozetka', 'processing', 1, $1) RETURNING id`,
      [JSON.stringify({ shopUrl: '', capped: false, pending: [{ id: 777, path: '/ua/777/p777/' }] })],
    )
    expect(await continueRozetkaImport(Number(rows[0].id))).toMatchObject({ done: true, success_count: 1 })
    const goods = (await pool.query(`SELECT * FROM products WHERE sku = 'RZ-777'`)).rows[0]
    const chars = (await pool.query(`SELECT name FROM product_characteristics WHERE product_id = $1 ORDER BY sort_order`, [goods.id])).rows
    return { goods, names: chars.map((c) => c.name) }
  }

  it('keeps the description and characteristics Rozetka did not answer with', async () => {
    expect((await run(sofa)).names).toEqual(['Бренд', 'Ширина', 'Колір'])
    const again = await run({ ...sofa, price: 8000, descriptionUk: '', metaDescriptionUk: '', attributesUk: [], hasRu: false })
    expect(Number(again.goods.price)).toBe(8000)
    expect(again.goods).toMatchObject({ description_uk: '<p>Опис дивана</p>', description_ru: '<p>О диване</p>', meta_description_uk: 'Опис' })
    expect(again.names).toEqual(['Бренд', 'Ширина', 'Колір'])
  })

  it('asks for the Russian text until it comes', async () => {
    await pool.query(`DELETE FROM products WHERE sku = 'RZ-777'`)
    await run({ ...sofa, nameRu: 'Диван', descriptionRu: '<p>Опис дивана</p>', hasRu: false })
    const { goods } = await run(sofa)
    expect(fetchRozetkaProductDetailed).toHaveBeenLastCalledWith(expect.anything(), false)
    expect(goods).toMatchObject({ name_ru: 'Диван прямой', feed_title_ru: 'Диван прямой', description_ru: '<p>О диване</p>' })
    await run(sofa)
    expect(fetchRozetkaProductDetailed).toHaveBeenLastCalledWith(expect.anything(), true)
  })

  it('cuts a name longer than the column instead of losing the product', async () => {
    const { goods } = await run({ ...sofa, nameUk: 'Д'.repeat(300), nameRu: 'М'.repeat(300) })
    expect([goods.name_uk.length, goods.name_ru.length]).toEqual([255, 255])
  })

  it('replaces characteristics when new ones came', async () => {
    expect((await run({ ...sofa, attributesUk: [{ name: 'Глибина', value: '90 см' }] })).names).toEqual(['Бренд', 'Глибина'])
  })

  it('keeps the product and its characteristics when a name is longer than the column', async () => {
    const { names } = await run({ ...sofa, attributesUk: [{ name: 'Х'.repeat(300), value: '1' }, { name: 'Колір', value: 'Синій' }] })
    expect(names).toEqual(['Бренд', 'Х'.repeat(255), 'Колір'])
  })

  it('leaves the old characteristics when the new ones were not written', async () => {
    const { goods } = await run(sofa)
    const { replaceCharacteristics } = await import('@/lib/import-characteristics')
    await expect(replaceCharacteristics(goods.id, [{ name: 'Вага', value: 'x\0' }])).rejects.toThrow()
    const { rows } = await pool.query(`SELECT name FROM product_characteristics WHERE product_id = $1 ORDER BY sort_order`, [goods.id])
    expect(rows.map((r) => r.name)).toEqual(['Бренд', 'Ширина', 'Колір'])
  })
})
