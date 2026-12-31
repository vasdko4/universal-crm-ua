import type { TemplateStyle } from '@/lib/shop/templates'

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

/** Cards per product row block: always a multiple of the grid columns. */
export function homeRowSize(style: TemplateStyle): number {
  return style === 'market' ? 6 : 8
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
