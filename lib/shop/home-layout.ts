import type { TemplateStyle } from '@/lib/shop/templates'
import type { HeroLayout } from '@/lib/shop/template-layouts'

export type HomeSectionId =
  | 'categories'
  | 'benefits'
  | 'popular'
  | 'discounts'
  | 'deal'
  | 'spotlight'
  | 'all'

/** Order of the home page blocks below the first screen. */
export const HOME_SECTION_ORDER: Record<TemplateStyle, HomeSectionId[]> = {
  classic: ['categories', 'benefits', 'popular', 'discounts', 'deal', 'all'],
  editorial: ['categories', 'popular', 'spotlight', 'deal', 'discounts', 'benefits', 'all'],
  soft: ['categories', 'popular', 'benefits', 'deal', 'discounts', 'spotlight', 'all'],
  tech: ['popular', 'categories', 'spotlight', 'deal', 'discounts', 'benefits', 'all'],
  bold: ['categories', 'popular', 'spotlight', 'deal', 'discounts', 'benefits', 'all'],
  market: ['benefits', 'categories', 'deal', 'popular', 'discounts', 'all'],
  natural: ['benefits', 'categories', 'popular', 'spotlight', 'deal', 'discounts', 'all'],
  minimal: ['popular', 'categories', 'spotlight', 'deal', 'discounts', 'benefits', 'all'],
}

/** First screens that already list the categories: the tiles move below the products. */
const LISTS_CATEGORIES: HeroLayout[] = ['index', 'finder']

/** Goods follow the large photo at once, the plain text comes after them. */
const ROOM_ORDER: HomeSectionId[] = ['categories', 'popular', 'benefits', 'spotlight', 'deal', 'discounts', 'all']

export function homeSectionOrder(style: TemplateStyle, hero?: HeroLayout): HomeSectionId[] {
  if (hero === 'room') return ROOM_ORDER
  const order = HOME_SECTION_ORDER[style]
  if (!hero || !LISTS_CATEGORIES.includes(hero)) return order
  const rest = order.filter((id) => id !== 'categories')
  const at = rest.indexOf('popular') + 1
  return [...rest.slice(0, at), 'categories', ...rest.slice(at)]
}

/** Cards per product row block: always a multiple of the grid columns. */
export function homeRowSize(style: TemplateStyle): number {
  return style === 'market' ? 6 : 8
}

/**
 * Tiles of a shop that sells one kind of goods: "Sofas" and "Beds" say more than the
 * "Goods for home" above them. Too few of them = the top level, as everywhere.
 */
export function endCategories<T extends { id: number; parentId?: number | null }>(categories: T[]): T[] {
  const parents = new Set(categories.map((c) => c.parentId))
  const ends = categories.filter((c) => !parents.has(c.id))
  return ends.length > 2 ? ends : categories.filter((c) => !c.parentId)
}

/** Goods the visitor has not met above; the others only fill a short row. */
export function unseenFirst<T extends { id: number }>(items: T[], seen: T[], count: number): T[] {
  const known = new Set(seen.map((p) => p.id))
  return [...items.filter((p) => !known.has(p.id)), ...items.filter((p) => known.has(p.id))].slice(0, count)
}

/** Column counts the category tiles of a style may use on desktop. */
export const CATEGORY_COLUMNS: Partial<Record<TemplateStyle, number[]>> = {
  editorial: [3, 4],
  bold: [3, 4],
  soft: [6, 7, 8],
  market: [5, 6, 7, 8],
}

/**
 * Desktop column count that leaves the category tiles without a ragged last
 * row: the widest option that divides the count, otherwise the one whose last
 * row is the fullest.
 */
export function balancedColumns(count: number, options: number[]): number {
  const sorted = [...options].sort((a, b) => b - a)
  if (count <= sorted[0]) return Math.max(count, 1)
  const even = sorted.find((cols) => count % cols === 0)
  if (even) return even
  return sorted.reduce((best, cols) => ((count % cols) / cols > (count % best) / best ? cols : best), sorted[0])
}
