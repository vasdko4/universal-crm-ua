import type { VariantOptions } from '@/lib/db/schema'

/** For each incoming variant, the stored row it updates: by options, then by SKU, each row once. */
export function matchVariants<T extends { id: number; options: unknown; sku: string | null }>(
  existing: T[],
  variants: { options: VariantOptions; sku?: string | null }[],
): (T | undefined)[] {
  const variantKey = (options: VariantOptions): string =>
    JSON.stringify(
      Object.keys(options)
        .sort((a, b) => a.localeCompare(b))
        .map((k) => [k, options[k]]),
    )
  const byOptions = new Map(existing.map((v) => [variantKey(v.options as VariantOptions), v]))
  const bySku = new Map(
    existing.filter((v) => v.sku?.trim()).map((v) => [v.sku!.trim(), v]),
  )
  const used = new Set<number>()
  return variants.map((v) => {
    const target = byOptions.get(variantKey(v.options)) ?? (v.sku?.trim() ? bySku.get(v.sku.trim()) : undefined)
    if (!target || used.has(target.id)) return undefined
    used.add(target.id)
    return target
  })
}
