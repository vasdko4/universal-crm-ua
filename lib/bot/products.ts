import { setProductsVisibility, updateProductPrice, updateProductStock } from '@/app/actions/products'
import { can, type BotUser } from '@/lib/bot/access'
import { refusal, type Handler, type Section } from '@/lib/bot/sections'
import { btn, cut, esc, home, idOf, lines, link, pager, uah, type Button, type Screen } from '@/lib/bot/ui'
import { escapeLikeWildcards, sanitizeSearch } from '@/lib/api/helpers'
import { pool } from '@/lib/db'
import { getPublicSiteUrl } from '@/lib/seo'
import { getStoreSettingsInternal } from '@/lib/store-settings'

const PER_PAGE = 8

const NAME = `COALESCE(NULLIF(name_uk, ''), name_ru, '#' || id) AS name_uk`
type Short = { id: number; name_uk: string; quantity: number; price: string; is_visible: boolean }
const row = (p: Short) => [btn(`${p.quantity > 0 ? (p.is_visible ? '🟢' : '⚪️') : '🔴'} ${cut(p.name_uk, 34)} · ${p.quantity} шт · ${uah(p.price)}`, 'p', p.id)]

export async function productRows(search: string, limit: number): Promise<Button[][]> {
  const like = `%${escapeLikeWildcards(sanitizeSearch(search).trim())}%`
  const { rows } = await pool.query<Short>(
    `SELECT id, ${NAME}, quantity, price, is_visible FROM products
      WHERE deleted_at IS NULL AND (name_uk ILIKE $1 OR name_ru ILIKE $1 OR sku ILIKE $1 OR barcode = $2)
      ORDER BY is_visible DESC, orders_count DESC, id DESC LIMIT $3`,
    [like, search.trim(), limit],
  )
  return rows.map(row)
}

async function low(_: BotUser, rawPage = '1'): Promise<Screen> {
  const { lowStockThreshold: threshold } = (await getStoreSettingsInternal()).notifications
  const page = Math.min(idOf(rawPage) || 1, 1000)
  const { rows } = await pool.query<Short & { found: number }>(
    `SELECT id, ${NAME}, quantity, price, is_visible, COUNT(*) OVER ()::int AS found FROM products
      WHERE deleted_at IS NULL AND is_visible AND availability_mode = 'default' AND quantity <= $1
      ORDER BY (quantity > 0) DESC, quantity, orders_count DESC, id LIMIT $2 OFFSET $3`,
    [threshold, PER_PAGE, (page - 1) * PER_PAGE],
  )
  const total = rows[0]?.found ?? 0
  return {
    text: lines(`📉 <b>Закінчуються</b> (${threshold} шт і менше): ${total}`, total === 0 && '\nУсього вистачає. 🎉'),
    rows: [...rows.map(row), ...pager(page, Math.ceil(total / PER_PAGE), 'pl'), [btn('🔍 Знайти товар', 'find'), home]],
  }
}

export async function productScreen(user: BotUser, rawId: string): Promise<Screen> {
  const id = idOf(rawId)
  const [{ rows }, { rows: variants }, { rows: sold }, site] = await Promise.all([
    pool.query<Short & { slug: string; sku: string | null; old_price: string | null; variants_enabled: boolean; is_popular: boolean }>(
      `SELECT id, ${NAME}, quantity, price, is_visible, slug, sku, old_price, variants_enabled, is_popular FROM products WHERE id = $1 AND deleted_at IS NULL`,
      [id],
    ),
    pool.query<{ options: Record<string, string> | null; quantity: number; price: string | null }>(
      `SELECT options, quantity, price FROM product_variants WHERE product_id = $1 ORDER BY id LIMIT 20`,
      [id],
    ),
    pool.query<{ n: number }>(
      `SELECT COALESCE(SUM(i.quantity), 0)::int AS n FROM order_items i JOIN orders o ON o.id = i.order_id
        WHERE i.product_id = $1 AND o.status NOT IN ('cancelled', 'pending_payment') AND o.created_at > NOW() - INTERVAL '30 days'`,
      [id],
    ),
    getPublicSiteUrl(),
  ])
  const p = rows[0]
  if (!p) return { text: 'Товар не знайдено.', rows: [[home]] }
  const byVariants = p.variants_enabled && variants.length > 0
  const text = lines(
    `🏷 <b>${esc(cut(p.name_uk, 300))}</b>`,
    p.sku && `Артикул: <code>${esc(p.sku)}</code>`,
    `💰 ${uah(p.price)}${p.old_price ? ` <s>${uah(p.old_price)}</s>` : ''}`,
    `📦 Залишок: ${p.quantity} шт · продано за 30 днів: ${sold[0].n}`,
    p.is_visible ? '👁 Показується в магазині' : '🙈 Сховано',
    byVariants && '\n<b>Варіанти</b> (ціна та залишок змінюються в адмін-центрі)',
    ...(byVariants ? variants.map((v) => `▪️ ${esc(Object.values(v.options ?? {}).join(' / ') || '—')}: ${v.quantity} шт${v.price ? `, ${uah(v.price)}` : ''}`) : []),
  )
  const buttons: Button[][] = []
  if (can(user, 'products', true)) {
    if (!byVariants) buttons.push([btn('📦 Залишок', 'ps', id), btn('💰 Ціна', 'pp', id)])
    buttons.push([btn(p.is_visible ? '🙈 Сховати' : '👁 Показати', 'pv', id, p.is_visible ? 0 : 1)])
  }
  if (site.startsWith('https://')) {
    buttons.push([...(p.is_visible ? [link('🌐 На сайті', `${site}/product/${p.slug}`)] : []), link('🔗 В адмін-центрі', `${site}/admin/products/${id}/edit`)])
  }
  buttons.push([btn('📉 Залишки', 'pl'), btn('🔍 Пошук', 'find'), home])
  return { text, rows: buttons }
}

const change = (run: Handler['run']): Handler => ({ need: 'products', write: true, run })
/** «1 250,50» → 1250.5; NaN for anything that is not a plain number. */
export const numberOf = (text: string) => {
  const clean = text.replace(/[\s\u00a0]|₴|грн\.?|шт\.?/gi, '').replace(',', '.')
  return /^\d+(\.\d{1,2})?$/.test(clean) ? Number(clean) : Number.NaN
}

export const PRODUCTS: Section = {
  buttons: {
    pl: { need: 'products', run: low },
    p: { need: 'products', run: productScreen },
    ps: change(async (_, id) => ({ ask: 'Скільки штук зараз на складі? Надішліть число.', action: `ps:${id}`, hint: '10' })),
    pp: change(async (_, id) => ({ ask: 'Нова ціна в гривнях? Надішліть число.', action: `pp:${id}`, hint: '1250' })),
    pv: change(async (user, id, on) =>
      refusal(await setProductsVisibility([idOf(id)], on === '1')) ?? { toast: on === '1' ? 'Товар показано' : 'Товар сховано', then: await productScreen(user, id) }),
  },
  inputs: {
    ps: change(async (user, id, text) => {
      const qty = numberOf(text)
      if (!Number.isInteger(qty)) return { toast: '⚠️ Потрібне ціле число. Натисніть кнопку ще раз.' }
      return refusal(await updateProductStock(idOf(id), qty)) ?? { toast: `Залишок: ${qty} шт`, then: await productScreen(user, id) }
    }),
    pp: change(async (user, id, text) => {
      const price = numberOf(text)
      // Zero would give the product away.
      if (!(price > 0)) return { toast: '⚠️ Потрібне число більше нуля. Натисніть кнопку ще раз.' }
      return refusal(await updateProductPrice(idOf(id), price)) ?? { toast: `Ціна: ${uah(price)}`, then: await productScreen(user, id) }
    }),
  },
}
