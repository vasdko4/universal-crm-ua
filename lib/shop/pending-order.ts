/**
 * The order this browser went to pay online and what it was made from. The pay
 * page empties the cart only for that order: not after "Купити зараз", and not
 * when an old payment link is opened again with new products in the cart.
 */
const KEY = 'checkout-pending-payment'
export type PendingOrder = { orderNumber: string; buyNow: boolean }

export function savePendingOrder(value: PendingOrder) {
  try {
    localStorage.setItem(KEY, JSON.stringify(value))
  } catch {
    // Private mode: the cart just stays as it is.
  }
}

/** What the paid order was made from, once; null for any other order. */
export function takePendingOrder(orderNumber: string): 'cart' | 'buyNow' | null {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as PendingOrder | null
    if (saved?.orderNumber !== orderNumber) return null
    localStorage.removeItem(KEY)
    return saved.buyNow ? 'buyNow' : 'cart'
  } catch {
    return null
  }
}
