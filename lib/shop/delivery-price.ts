/**
 * The shop's own delivery price, set per method in admin → Доставка and kept in
 * delivery_methods.config as `price` / `freeFrom`. Both empty = the buyer pays
 * the carrier, as before.
 */
export type DeliveryPrice = { price: number | null; freeFrom: number | null }

/** "80", "80,50" → a number; empty → null; anything else → undefined. */
export function parseMoneyField(raw: unknown): number | null | undefined {
  const text = String(raw ?? '').replace(/\s/g, '').replace(',', '.')
  if (!text) return null
  return /^\d{1,6}(\.\d{1,2})?$/.test(text) ? Number(text) : undefined
}

/** Takes the whole method, so public routes never touch its `config` (it holds API keys). */
export function deliveryPriceOf(method: { config?: unknown } | undefined): DeliveryPrice {
  const c = (method?.config ?? {}) as Record<string, unknown>
  return { price: parseMoneyField(c.price) ?? null, freeFrom: parseMoneyField(c.freeFrom) ?? null }
}

/** What the buyer pays for delivery when the goods cost `goodsTotal` after discounts. */
export function quoteDelivery(
  { price, freeFrom }: DeliveryPrice,
  goodsTotal: number,
): { cost: number; kind: 'fixed' | 'free' | 'carrier' } {
  if (price === 0 || (freeFrom !== null && goodsTotal >= freeFrom)) return { cost: 0, kind: 'free' }
  return price === null ? { cost: 0, kind: 'carrier' } : { cost: price, kind: 'fixed' }
}
