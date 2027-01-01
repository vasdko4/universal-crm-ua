import { and, desc, eq, gte, isNull } from 'drizzle-orm'
import { db } from '@/lib/db'
import { productReviews, products } from '@/lib/db/schema'
import type { Locale } from '@/lib/i18n/config'

export type ShopReview = { id: number; author: string; rating: number; body: string; product: string; slug: string }

/** Approved reviews with a text, newest first, about products still on sale. */
export async function getBestReviews(limit: number, minRating: number, locale: Locale): Promise<ShopReview[]> {
  const rows = await db
    .select({
      id: productReviews.id, author: productReviews.authorName, rating: productReviews.rating, body: productReviews.body,
      uk: products.nameUk, ru: products.nameRu, slug: products.slug,
    })
    .from(productReviews)
    .innerJoin(products, eq(products.id, productReviews.productId))
    .where(and(eq(productReviews.status, 'approved'), gte(productReviews.rating, minRating), isNull(products.deletedAt), eq(products.isVisible, true)))
    .orderBy(desc(productReviews.createdAt), desc(productReviews.id))
    .limit(limit * 2)
  return rows
    .filter((r) => r.body?.trim() && r.slug)
    .slice(0, limit)
    .map((r) => ({
      id: r.id, author: r.author, rating: r.rating, body: r.body!.trim(), slug: r.slug!,
      product: (locale === 'ru' ? r.ru || r.uk : r.uk || r.ru) ?? '',
    }))
}
