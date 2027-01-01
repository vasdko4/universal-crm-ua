import { shopPreorderDays } from '@/lib/shop/preorder-lines'
import { NextRequest, NextResponse } from 'next/server'
import { clientIp, isRateLimited } from '@/lib/api/rate-limit'
import { getFeedProducts } from '@/lib/shop/queries'
import { getCanonicalSiteUrl } from '@/lib/seo'
import { getStoreSettingsOrNull } from '@/lib/store-settings'
import { localizedPath, type Locale } from '@/lib/i18n/config'
import { storefrontMediaUrl } from '@/lib/shop/own-image-url'
import {
  buildItemXml,
  buildMerchantRss,
  escapeXml,
  expandFeedOffers,
  htmlToPlainText,
  priceTag,
  type MerchantOffer,
} from '@/lib/shop/google-merchant-feed'

export type CatalogFeedFormat = 'google' | 'meta' | 'tiktok'

/**
 * TikTok catalog XML item. TikTok Shop / Ads catalog accepts an XML feed
 * with sku_id/title/description/availability/condition/price/link/
 * image_link/brand fields.
 */
export function buildTiktokItemXml(offer: MerchantOffer, siteUrl: string, locale: Locale): string {
  if (!offer.name?.trim() || !(offer.price > 0)) return ''
  const link = `${siteUrl}${localizedPath(`/product/${offer.slug || offer.id}`, locale)}`
  const image = offer.image ? storefrontMediaUrl(siteUrl, offer.image) : null
  if (!image) return ''
  const additional = offer.images
    .filter((img) => img && img !== offer.image)
    .slice(0, 10)
    .map((img) => `      <additional_image_link>${escapeXml(storefrontMediaUrl(siteUrl, img))}</additional_image_link>`)
    .join('\n')
  const saleTag =
    offer.oldPrice && offer.oldPrice > offer.price
      ? `      <price>${priceTag(offer.oldPrice, offer.currency)}</price>\n      <sale_price>${priceTag(offer.price, offer.currency)}</sale_price>\n`
      : `      <price>${priceTag(offer.price, offer.currency)}</price>\n`
  const brandTag = offer.brand?.trim() ? `      <brand>${escapeXml(offer.brand.trim())}</brand>\n` : ''
  return `    <item>
      <sku_id>${escapeXml(offer.id)}</sku_id>
      <title>${escapeXml(offer.name)}</title>
      <description>${escapeXml(htmlToPlainText(offer.description ?? offer.name))}</description>
      <availability>${offer.isPreorder ? 'preorder' : 'in stock'}</availability>
      <condition>new</condition>
${saleTag}      <link>${escapeXml(link)}</link>
      <image_link>${escapeXml(image)}</image_link>
${additional ? additional + '\n' : ''}${brandTag}    </item>`
}

const FEED_TTL_MS = 15 * 60_000
/**
 * Rendered feeds by format + locale + everything from settings that ends up
 * in the XML. The promise is stored, so parallel requests share one build.
 * In-process on purpose: a 5000-product feed exceeds the 2 MB limit of Next's
 * data cache.
 */
const feedCache = new Map<string, { expires: number; xml: Promise<string> }>()

function cachedFeed(key: string, build: () => Promise<string>): Promise<string> {
  const now = Date.now()
  for (const [k, v] of feedCache) if (v.expires <= now) feedCache.delete(k)
  const hit = feedCache.get(key)
  if (hit) return hit.xml
  const entry = { expires: now + FEED_TTL_MS, xml: build() }
  feedCache.set(key, entry)
  entry.xml.catch(() => {
    if (feedCache.get(key) === entry) feedCache.delete(key)
  })
  return entry.xml
}

/**
 * Shared catalog feed handler:
 * - google: /feed/google-merchant.xml (Merchant Center)
 * - meta:   /feed/meta.xml (Facebook/Instagram catalog — Meta accepts the
 *           same RSS + g: namespace format as Google)
 * - tiktok: /feed/tiktok.xml (TikTok catalog XML)
 * ?locale=ru for the Russian catalog.
 */
export async function catalogFeedResponse(
  req: NextRequest,
  format: CatalogFeedFormat,
): Promise<NextResponse> {
  if (await isRateLimited('catalog-feed', clientIp(req), 30)) {
    return new NextResponse('Too many requests', { status: 429, headers: { 'Retry-After': '60' } })
  }
  const localeParam = req.nextUrl.searchParams.get('locale')
  const locale: Locale = localeParam === 'ru' ? 'ru' : 'uk'

  const settings = await getStoreSettingsOrNull()
  // A 404 would tell the ad service the catalog is gone; a 503 is retried.
  if (settings == null) {
    return new NextResponse('Store settings are unreadable', { status: 503, headers: { 'Retry-After': '300' } })
  }
  // Same indexing switch as robots/sitemap.
  if (settings.seo?.indexingEnabled === false) {
    return new NextResponse('Store indexing is disabled', { status: 404 })
  }

  const siteUrl = await getCanonicalSiteUrl()
  const merchant = settings?.merchantFeed ?? {
    googleProductCategory: '',
    shippingPrice: '',
    shippingCountry: 'UA',
  }

  const storeName = settings?.storeName || 'Online Store'
  const storeDescription = settings?.storeDescription || storeName
  const shopDays = await shopPreorderDays()
  const key = JSON.stringify([shopDays, format, locale, siteUrl, storeName, storeDescription, merchant])
  const xml = await cachedFeed(key, async () => {
    const offers = (await getFeedProducts(locale)).flatMap((p) => expandFeedOffers({ ...p, preorderDays: p.preorderDays ?? shopDays }))
    const items = offers
      .map((offer) =>
        format === 'tiktok'
          ? buildTiktokItemXml(offer, siteUrl, locale)
          : buildItemXml(offer, siteUrl, locale, merchant),
      )
      .filter(Boolean)
      .join('\n')
    return buildMerchantRss({ storeName, storeDescription, siteUrl, itemsXml: items })
  })

  return new NextResponse(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=900, stale-while-revalidate=3600',
    },
  })
}
