import { newBlock, normalizeBlocks, type Block, type PageKind } from '@/lib/design/blocks'
import type { Text } from '@/lib/design/fields'

/** Pages that take blocks around their own content. Info pages are `p:<slug>`, one category is `c:<id>`. */
export const SHOP_PAGES = {
  catalog: ['Каталог', 'Каталог'],
  category: ['Усі категорії', 'Все категории'],
  product: ['Сторінка товару', 'Страница товара'],
  promotions: ['Акції', 'Акции'],
  articles: ['Статті', 'Статьи'],
  cart: ['Кошик', 'Корзина'],
  checkout: ['Оформлення замовлення', 'Оформление заказа'],
  account: ['Кабінет покупця', 'Кабинет покупателя'],
} as const satisfies Record<string, Text>

export type ShopPage = keyof typeof SHOP_PAGES
export type PageKey = ShopPage | `p:${string}` | `c:${number}`

const MAX_PAGES = 120
const INFO_PAGE = /^p:[a-z0-9][\w-]{0,120}$/i
const CATEGORY_PAGE = /^c:[1-9]\d{0,8}$/
export const infoPage = (slug: string): PageKey => `p:${slug}`
export const categoryPage = (id: number): PageKey => `c:${id}`
const isInfoPage = (key: string): key is `p:${string}` => INFO_PAGE.test(key)
export const isCategoryPage = (key: string): key is `c:${number}` => CATEGORY_PAGE.test(key)
const isPageKey = (key: string): key is PageKey => Object.hasOwn(SHOP_PAGES, key) || isInfoPage(key) || isCategoryPage(key)

export const pageKind = (key: string): PageKind => {
  if (key === 'home') return 'home'
  return key === 'checkout' || key === 'account' ? 'quiet' : 'page'
}

/** The page itself; the same id everywhere, the preview finds it by it. */
export const contentBlock = (): Block => ({ ...newBlock('content'), id: 'content' })

/** Only a page written by the owner may give way to blocks: a shop page without goods is broken. */
export const canHideContent = (page: string) => isInfoPage(page)

export function normalizePage(key: PageKey, raw: unknown): Block[] {
  const blocks = normalizeBlocks(raw, pageKind(key)).map((b) =>
    b.type === 'content' ? { ...contentBlock(), hidden: b.hidden && canHideContent(key) } : b,
  )
  return blocks.some((b) => b.type === 'content') ? blocks : [contentBlock(), ...blocks]
}

/**
 * Pages nobody added anything to are not kept. A category without blocks is:
 * that is how the owner says "not the blocks of all categories here".
 */
export function normalizePages(raw: unknown): Record<string, Block[]> {
  const out: Record<string, Block[]> = {}
  for (const [key, value] of Object.entries((raw as object | null) ?? {})) {
    if (!isPageKey(key) || Object.keys(out).length >= MAX_PAGES) continue
    const blocks = normalizePage(key, value)
    if (blocks.length > 1 || isCategoryPage(key)) out[key] = blocks
  }
  return out
}

/** Blocks of the first of these pages that has its own: the category, its parent, all categories. */
export const pageBlocks = (pages: Record<string, Block[]>, keys: readonly PageKey[]): Block[] | undefined =>
  keys.map((key) => pages[key]).find(Boolean)
