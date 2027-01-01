import { newBlock, normalizeBlocks, type Block } from '@/lib/design/blocks'
import type { Text } from '@/lib/design/fields'

/** Pages that take blocks around their own content. Info pages are `p:<slug>`. */
export const SHOP_PAGES = {
  catalog: ['Каталог', 'Каталог'],
  category: ['Категорії', 'Категории'],
  product: ['Сторінка товару', 'Страница товара'],
  promotions: ['Акції', 'Акции'],
  articles: ['Статті', 'Статьи'],
  cart: ['Кошик', 'Корзина'],
} as const satisfies Record<string, Text>

export type ShopPage = keyof typeof SHOP_PAGES
export type PageKey = ShopPage | `p:${string}`

const MAX_PAGES = 60
const INFO_PAGE = /^p:[a-z0-9][\w-]{0,120}$/i
export const infoPage = (slug: string): PageKey => `p:${slug}`
const isInfoPage = (key: string): key is `p:${string}` => INFO_PAGE.test(key)
const isPageKey = (key: string): key is PageKey => Object.hasOwn(SHOP_PAGES, key) || isInfoPage(key)

/** The page itself; the same id everywhere, the preview finds it by it. */
export const contentBlock = (): Block => ({ ...newBlock('content'), id: 'content' })

/** Only a page written by the owner may give way to blocks: a shop page without goods is broken. */
export const canHideContent = (page: string) => isInfoPage(page)

export function normalizePage(key: PageKey, raw: unknown): Block[] {
  const blocks = normalizeBlocks(raw, false).map((b) =>
    b.type === 'content' ? { ...contentBlock(), hidden: b.hidden && canHideContent(key) } : b,
  )
  return blocks.some((b) => b.type === 'content') ? blocks : [contentBlock(), ...blocks]
}

/** Pages nobody added anything to are not kept. */
export function normalizePages(raw: unknown): Record<string, Block[]> {
  const out: Record<string, Block[]> = {}
  for (const [key, value] of Object.entries((raw as object | null) ?? {})) {
    if (!isPageKey(key) || Object.keys(out).length >= MAX_PAGES) continue
    const blocks = normalizePage(key, value)
    if (blocks.length > 1) out[key] = blocks
  }
  return out
}
