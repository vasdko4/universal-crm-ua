export type DiscountLeg = { discount: number; discountType: 'percentage' | 'fixed'; noStacking: boolean }

/**
 * Sums of prices drift off the exact cent (148.77 + 73.55 + … = 299.99999999999994),
 * and a limit of 300 then refuses an order of exactly 300.
 */
export const cents = (n: number) => Math.round(n * 100) / 100

/**
 * How a promo code and an automatic promotion add up on one order. Used by the
 * checkout preview and by order creation, so the two can never disagree.
 *
 * The automatic discount goes first and the code works on what is left:
 * 50% + 50% is 75%, not a free order. A code that has nothing left to reduce is
 * reported as 0, i.e. not used.
 */
export function combineDiscounts(
  subtotal: number,
  manual: DiscountLeg | null,
  auto: DiscountLeg | null,
): { manual: number; auto: number; total: number } {
  const m = Math.min(manual?.discount ?? 0, subtotal)
  const a = Math.min(auto?.discount ?? 0, subtotal)
  let result = { manual: m, auto: a }
  if (manual && auto && m > 0 && a > 0) {
    if (manual.noStacking || auto.noStacking) {
      result = m >= a ? { manual: m, auto: 0 } : { manual: 0, auto: a }
    } else {
      const left = cents(subtotal - a)
      const second = manual.discountType === 'percentage' ? cents((m * left) / subtotal) : Math.min(m, left)
      result = { manual: second, auto: a }
    }
  }
  return { ...result, total: cents(result.manual + result.auto) }
}
