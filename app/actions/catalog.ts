'use server'

import { headers } from 'next/headers'
import { clientIpFromHeaders, isRateLimited } from '@/lib/api/rate-limit'
import { getCatalogProducts, toListingCard, type CatalogParams } from '@/lib/shop/queries'

/**
 * Server action used by the client-side "show more" list to fetch the next
 * page of products. Returns plain serializable data, slimmed to the fields a
 * listing card renders (see toListingCard) so paging stays cheap.
 *
 * Returns null when the visitor pages too fast; the button stays usable.
 */
export async function loadMoreProducts(params: CatalogParams) {
  if (await isRateLimited('catalog-more', clientIpFromHeaders(await headers()), 60)) return null
  const { items, total, page, perPage } = await getCatalogProducts(params)
  return { items: items.map(toListingCard), total, page, perPage }
}
