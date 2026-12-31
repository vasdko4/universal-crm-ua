import type { ProductOption, VariantOptions } from '@/lib/db/schema'
import type { VariantInput } from '@/app/actions/products'

/** Cartesian product of every axis's values: one entry per combination. */
function buildCombinations(options: ProductOption[]): VariantOptions[] {
  const axes = options.filter((o) => o.name.trim() && o.values.length > 0)
  if (axes.length === 0) return []
  let combos: VariantOptions[] = [{}]
  for (const axis of axes) {
    combos = combos.flatMap((combo) => axis.values.map((value) => ({ ...combo, [axis.name]: value })))
  }
  return combos
}

export function sameOptions(a: VariantOptions, b: VariantOptions): boolean {
  const keys = Object.keys(a)
  return keys.length === Object.keys(b).length && keys.every((k) => a[k] === b[k])
}

/** Agrees on every axis both have, and they have at least one in common. */
function overlaps(a: VariantOptions, b: VariantOptions): boolean {
  const shared = Object.keys(a).filter((k) => k in b)
  return shared.length > 0 && shared.every((k) => a[k] === b[k])
}

/**
 * Rebuilds the matrix after the axes changed, keeping what was typed. A new
 * axis splits a variant: every part gets its price and photo, only the first
 * one its SKU and stock. A removed axis merges variants and sums their stock.
 */
export function generateVariants(options: ProductOption[], variants: VariantInput[]): VariantInput[] {
  const combos = buildCombinations(options)
  const free = new Set(variants.filter((v) => !combos.some((c) => sameOptions(v.options, c))))
  return combos.map((combo) => {
    const exact = variants.find((v) => sameOptions(v.options, combo))
    if (exact) return exact
    const sources = variants.filter((v) => overlaps(v.options, combo))
    if (sources.length === 0) {
      return { options: combo, sku: '', price: '', oldPrice: '', quantity: 0, image: '' }
    }
    const unused = sources.filter((v) => free.has(v))
    for (const v of unused) free.delete(v)
    const from = unused[0] ?? sources[0]
    return {
      options: combo,
      sku: unused.length > 0 ? from.sku : '',
      price: from.price,
      oldPrice: from.oldPrice,
      image: from.image,
      quantity: unused.reduce((sum, v) => sum + v.quantity, 0),
      // Only a row standing for one stored variant can be compared with its stock.
      initialQuantity: unused.length === 1 ? from.initialQuantity : undefined,
    }
  })
}

/** Why saving would silently lose variants: the server drops such rows. */
export function variantProblem(
  options: ProductOption[],
  variants: VariantInput[],
): 'outdated' | 'price' | null {
  const combos = buildCombinations(options)
  if (variants.some((v) => !combos.some((c) => sameOptions(v.options, c)))) return 'outdated'
  if (variants.some((v) => String(v.price).trim() === '')) return 'price'
  return null
}
