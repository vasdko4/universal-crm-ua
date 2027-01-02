'use server'

import { type CartPreorder, preorderTerm } from '@/lib/shop/preorder'
import type { Locale } from '@/lib/i18n/config'
import { headers } from 'next/headers'
import { and, eq, inArray, isNull } from 'drizzle-orm'
import { db } from '@/lib/db'
import { products, productVariants } from '@/lib/db/schema'
import { clientIpFromHeaders, isRateLimited } from '@/lib/api/rate-limit'
import { CHECKOUT_LIMITS, toIntInRange } from '@/lib/shop/checkout-validation'

/** Above the checkout limit: a line missing from the answer is shown as no longer for sale. */
const MAX_LINES = 200

export type FreshCartLine = { id: number; variantId: number | null; name?: string; price: number; maxQuantity: number; preorder?: CartPreorder }

/**
 * Current name, price and stock for cart lines: the cart lives in the browser and can
 * be weeks old, while checkout always charges the price from the database.
 * Lines that are no longer for sale are left out. Null: too many requests, nothing is known.
 */
export async function getFreshCartLines(
  lines: { id: number; variantId?: number | null }[],
  locale: Locale = 'uk',
): Promise<FreshCartLine[] | null> {
  if (!Array.isArray(lines)) return []
  if (await isRateLimited('cart-refresh', clientIpFromHeaders(await headers()), 60)) return null
  const wanted = lines.slice(0, MAX_LINES).flatMap((l) => {
    const id = toIntInRange(l?.id, 1, 2_147_483_647)
    return id == null ? [] : [{ id, variantId: toIntInRange(l.variantId, 1, 2_147_483_647) }]
  })
  if (wanted.length === 0) return []
  const variantIds = wanted.flatMap((l) => (l.variantId == null ? [] : [l.variantId]))
  const [rows, variants] = await Promise.all([
    db
      .select({
        id: products.id,
        nameUk: products.nameUk,
        nameRu: products.nameRu,
        price: products.price,
        quantity: products.quantity,
        isInStock: products.isInStock,
        availabilityMode: products.availabilityMode,
        preorderDays: products.preorderDays,
        variantsEnabled: products.variantsEnabled,
      })
      .from(products)
      .where(
        and(
          inArray(products.id, wanted.map((l) => l.id)),
          isNull(products.deletedAt),
          eq(products.isVisible, true),
        ),
      ),
    variantIds.length > 0
      ? db
          .select({
            id: productVariants.id,
            productId: productVariants.productId,
            price: productVariants.price,
            quantity: productVariants.quantity,
            isInStock: productVariants.isInStock,
          })
          .from(productVariants)
          .where(inArray(productVariants.id, variantIds))
      : [],
  ])
  return wanted.flatMap(({ id, variantId }) => {
    const p = rows.find((r) => r.id === id)
    // Checkout ignores the variant of a product whose variants are switched off.
    const v = p?.variantsEnabled && variantId != null ? variants.find((r) => r.id === variantId && r.productId === id) : p
    if (!p || !v) return []
    // Preorder sells beyond the stock, as checkout does.
    const stock = v.isInStock ? v.quantity : 0
    // The cart remembers the name in the language it was added in.
    const name = (locale === 'ru' ? p.nameRu || p.nameUk : p.nameUk || p.nameRu) ?? undefined
    const line = { id, variantId, name, price: Number(v.price) }
    return p.availabilityMode === 'preorder'
      ? [{ ...line, maxQuantity: CHECKOUT_LIMITS.maxQuantityPerLine, preorder: { days: preorderTerm(p.preorderDays), stock } }]
      : [{ ...line, maxQuantity: stock }]
  })
}
