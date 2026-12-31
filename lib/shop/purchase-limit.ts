import { CHECKOUT_LIMITS } from '@/lib/shop/checkout-validation'

/** How many can go into the cart: a preorder product sells beyond its stock, as checkout does. */
export function purchaseLimit(product: { isPreorder?: boolean }, stock: number): number {
  return product.isPreorder ? CHECKOUT_LIMITS.maxQuantityPerLine : stock
}
