/**
 * One id of a product for Google: the feed of Merchant Center and every event of
 * the shop must name it alike, or remarketing cannot find the product it has seen.
 */
export function adsItemId(productId: number, variantId?: number | null): string {
  return variantId ? `${productId}-${variantId}` : String(productId)
}
