import { productTrail } from '@/lib/shop/category-trail'
import { PageBlocks } from '@/components/shop/blocks/page-blocks'
import { cache, Fragment, type ReactNode } from 'react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, permanentRedirect } from 'next/navigation'
import { ProductDescription } from '@/components/shop/product-description'
import { ProductDimensions } from '@/components/shop/product-dimensions'
import { productDimensions } from '@/lib/shop/dimensions'
import { ProductTabs } from '@/components/shop/product-tabs'
import { ProductCard } from '@/components/shop/product-card'
import { FrequentlyBoughtTogether } from '@/components/shop/frequently-bought-together'
import { photoFrame, sharePhoto } from '@/lib/shop/photo-source'
import { ProductPurchasePanel } from '@/components/shop/product-purchase-panel'
import { RecentlyViewed } from '@/components/shop/recently-viewed'
import { JsonLd } from '@/components/shop/json-ld'
import { ProductViewTracker } from '@/components/shop/analytics-tracker'
import { getDesign } from '@/lib/design/current'
import { reader } from '@/lib/design/fields'
import { productParts, productTabs } from '@/lib/design/shop-fields'
import { formatPrice } from '@/lib/shop/format'
import {
  getProductBySlug,
  getProductSlugById,
  getRelatedProducts,
  getFrequentlyBoughtTogether,
  getApprovedReviews,
  getReviewSummary,
  getAnsweredQuestions,
  getActiveDeliveryMethods,
  getActivePaymentMethods,
  getActiveGateways,
  getProductPromotionDeadline,
  getShopCategories,
} from '@/lib/shop/queries'
import { getServerDictionary, getLocale } from '@/lib/i18n/server'
import { localizedPath } from '@/lib/i18n/config'
import { getCanonicalSiteUrl, toAbsolute, extractBrand, merchantReturnPolicy, shippingDetails, resolveOgImageUrl, buildBreadcrumbLd, buildFaqPageLd } from '@/lib/seo'
import { formatShippingPrice, normalizeGtin } from '@/lib/shop/google-merchant-feed'
import { getStoreSettingsInternal } from '@/lib/store-settings'
import { stripPromMarketplaceCopy } from '@/lib/prom-import/scraper'
import { storefrontMediaUrl, rewritePromHtmlImages } from '@/lib/shop/own-image-url'
import { toRowId } from '@/lib/shop/row-id'
import { stripTags } from '@/lib/text'
import { REVIEWS_SHOWN, summarizeReviews } from '@/lib/shop/review-summary'

export const dynamic = 'force-dynamic'

// Deduped per request: generateMetadata and the page share a single DB read.
const loadProduct = cache((slug: string, locale: 'uk' | 'ru') => getProductBySlug(slug, locale))

function plainText(html: string | null, max = 160): string {
  if (!html) return ''
  const text = stripTags(html).replace(/\s+/g, ' ').trim()
  return text.length > max ? `${text.slice(0, max - 1)}…` : text
}

/**
 * Builds a unique SEO description from structured product data when the
 * admin-written description is empty. Combines name, brand, top specs and
 * category — each product gets distinct content instead of a generic template.
 */
function buildUniqueSeoDescription(opts: {
  name: string
  brand?: string | null
  specs: Array<{ name: string; value: string }>
  categoryName?: string
  price: string
  locale: 'uk' | 'ru'
}): string {
  const { name, brand, specs, categoryName, price, locale } = opts
  const parts: string[] = []
  const isUk = locale === 'uk'

  // Lead with name + brand (unique per product).
  parts.push(brand ? `${name} ${brand}` : name)

  // Add up to 3 key specs for uniqueness and long-tail keywords.
  const topSpecs = specs
    .filter((s) => s.name && s.value)
    .slice(0, 3)
    .map((s) => `${s.name}: ${s.value}`)
  if (topSpecs.length > 0) parts.push(topSpecs.join(', '))

  // Category context + CTA with price.
  const buy = isUk ? 'Купити' : 'Купить'
  const delivery = isUk ? 'з доставкою по Україні' : 'с доставкой по Украине'
  const cat = categoryName ? ` ${isUk ? 'в категорії' : 'в категории'} «${categoryName}»` : ''
  parts.push(`${buy} ${delivery}${cat}. ${isUk ? 'Ціна' : 'Цена'}: ${price}.`)

  const text = parts.join('. ').replace(/\.\.+/g, '.')
  return text.length > 160 ? `${text.slice(0, 159)}…` : text
}

// Old links were `/product/<numeric id>` — keep them working by resolving to
// the current slug instead of 404ing bookmarks/backlinks/indexed search
// results from before this URL format existed. This must be a 308
// permanent redirect (not redirect(), which sends a 307 temporary one
// that Google refuses to consolidate onto the canonical URL).
async function resolveLegacyNumericSlug(slug: string, locale: 'uk' | 'ru'): Promise<never | void> {
  const id = toRowId(slug)
  if (!id) return
  const resolved = await getProductSlugById(id)
  // The same address again would be an endless redirect.
  if (!resolved || resolved === slug) notFound()
  permanentRedirect(localizedPath(`/product/${resolved}`, locale))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const locale = await getLocale()
  const data = await loadProduct(slug, locale)
  if (!data) notFound()
  const { product, characteristics, categories } = data
  const title = stripPromMarketplaceCopy(product.metaTitle?.trim() || '') || product.name
  const description =
    stripPromMarketplaceCopy(product.metaDescription?.trim() || '') ||
    plainText(product.description) ||
    buildUniqueSeoDescription({
      name: product.name,
      brand: extractBrand(characteristics),
      specs: characteristics,
      categoryName: categories[0]?.name,
      price: formatPrice(product.price, product.currency, locale),
      locale,
    })
  const path = `/product/${product.slug || product.id}`
  const canonical = localizedPath(path, locale)
  const siteUrl = await getCanonicalSiteUrl()
  const settings = await getStoreSettingsInternal().catch(() => null)
  const ogImage = resolveOgImageUrl(siteUrl, (await sharePhoto(product.image)) ?? product.image, settings?.seo?.ogImageUrl, settings?.logoUrl)
  return {
    title,
    description,
    alternates: {
      canonical,
      languages: { uk: path, ru: localizedPath(path, 'ru'), 'x-default': path },
    },
    openGraph: {
      type: 'website',
      title,
      description,
      url: canonical,
      images: [{ url: ogImage, alt: product.name }],
    },
    twitter: { card: 'summary_large_image', title, description, images: [ogImage] },
  }
}

export default async function ProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const { review: orderKey } = await searchParams
  const { slug } = await params
  const { locale, dict } = await getServerDictionary()

  const data = await loadProduct(slug, locale)
  if (!data) {
    await resolveLegacyNumericSlug(slug, locale)
    notFound()
  }

  const { product, characteristics, categories } = data
  const productId = product.id
  const brand = extractBrand(characteristics)
  const [related, boughtTogether, reviews, questions, settings, deliveryRows, paymentRows, gateways, promo, allCategories] =
    await Promise.all([
      getRelatedProducts(productId, categories.map((c) => c.id), 4, locale, brand),
      getFrequentlyBoughtTogether(productId, 4, locale),
      getApprovedReviews(productId),
      getAnsweredQuestions(productId),
      getStoreSettingsInternal().catch(() => null),
      getActiveDeliveryMethods(),
      getActivePaymentMethods(),
      getActiveGateways(),
      getProductPromotionDeadline(productId, categories.map((c) => c.id)),
      getShopCategories(locale),
    ])
  // Single source of truth for the review count/average: derived from the same
  // approved-reviews array that renders the cards and the tab label (see
  // lib/shop/review-summary.ts). A separate aggregate query used to live in its
  // own cache entry and could disagree with the list (stale entry) — e.g. the
  // header showing "4.0 (3)" while the review cards rendered empty.
  // With more reviews than the list shows, only the database knows the average.
  const summary = reviews.length < REVIEWS_SHOWN ? summarizeReviews(reviews) : await getReviewSummary(productId)
  const trail = productTrail(allCategories, categories.map((c) => c.id))
  const gaId = settings?.googleAds.gaEnabled ? settings.googleAds.gaMeasurementId : undefined

  // SECURITY: never forward the raw `config` column to the client (Nova
  // Poshta apiKey, bank IBAN/EDRPOU, gateway credentials) — same rule as
  // app/(shop)/checkout/page.tsx. Only code+name are safe to render as badges.
  const hasGateway = gateways.length > 0
  const deliveryMethods = deliveryRows.map((d) => ({ code: d.code, name: d.name }))
  const paymentMethods = paymentRows
    .filter((p) => (p.code === 'online' ? hasGateway : true))
    .map((p) => ({ code: p.code, name: p.name }))

  // Admin SEO settings (if configured) take priority over env vars, matching
  // the domain used by sitemap.xml / robots.txt / metadataBase.
  const siteUrl = await getCanonicalSiteUrl()
  const abs = (path: string) => toAbsolute(siteUrl, path)
  // Locale-prefixes an internal page path (not an asset URL — see images below).
  const lp = (path: string) => localizedPath(path, locale)
  // Gallery images improve product rich results; fall back to the main image.
  const images = (product.images.length ? product.images : [product.image ?? '']).filter(Boolean).map((src) =>
    storefrontMediaUrl(siteUrl, src),
  )

  const gtin = normalizeGtin(product.barcode)
  const shippingPrice = formatShippingPrice(settings?.merchantFeed?.shippingPrice ?? '', product.currency)
  // The shipping rate is emitted only when a real configured price exists —
  // the old default was a hardcoded 0 (free shipping) that was never true.
  const shippingLd = {
    ...shippingDetails(),
    ...(shippingPrice
      ? {
          shippingRate: {
            '@type': 'MonetaryAmount',
            value: Number(shippingPrice.split(' ')[0]),
            currency: product.currency,
          },
        }
      : {}),
  }

  // What the owner chose to show; search engines are told only about that.
  const { shop, layout } = await getDesign()
  const frame = layout?.card === 'room' ? await photoFrame(product.images[0] ?? product.image) : undefined
  const inside = reader(shop, locale)
  const order = productParts(shop)
  const tabs = productTabs(shop)
  // The letter asking for a review leads to the form even in a shop that hides reviews.
  if (typeof orderKey === 'string') {
    if (!order.includes('info')) order.unshift('info')
    if (!tabs.includes('reviews')) tabs.push('reviews')
  }
  const sizes = inside.on('pdSizes') ? productDimensions(characteristics) : {}
  const shows = (tab: string) => order.includes('info') && tabs.includes(tab)

  const productLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    ...(images.length > 0 ? { image: images } : {}),
    description: plainText(product.description, 500) || buildUniqueSeoDescription({
      name: product.name,
      brand,
      specs: characteristics,
      categoryName: categories[0]?.name,
      price: formatPrice(product.price, product.currency, locale),
      locale,
    }),
    ...(product.sku ? { sku: product.sku } : {}),
    ...(gtin ? { gtin } : {}),
    ...(brand ? { brand: { '@type': 'Brand', name: brand } } : {}),
    offers: {
      '@type': 'Offer',
      priceCurrency: product.currency,
      price: product.price,
      itemCondition: 'https://schema.org/NewCondition',
      availability: product.isPreorder
        ? 'https://schema.org/PreOrder'
        : product.inStock
          ? 'https://schema.org/InStock'
          : 'https://schema.org/OutOfStock',
      url: abs(lp(`/product/${product.slug || product.id}`)),
      hasMerchantReturnPolicy: merchantReturnPolicy(),
      shippingDetails: shippingLd,
    },
    ...(summary.count > 0 && shows('reviews')
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: Number(summary.avg.toFixed(1)),
            reviewCount: summary.count,
            bestRating: 5,
            worstRating: 1,
          },
        }
      : {}),
    // Individual reviews (limited) enrich the product rich result.
    ...(reviews.length > 0 && shows('reviews')
      ? {
          review: reviews.slice(0, 5).map((r) => ({
            '@type': 'Review',
            author: { '@type': 'Person', name: r.authorName },
            ...(r.createdAt ? { datePublished: new Date(r.createdAt).toISOString() } : {}),
            reviewRating: { '@type': 'Rating', ratingValue: r.rating, bestRating: 5, worstRating: 1 },
            ...(r.body ? { reviewBody: r.body } : {}),
          })),
        }
      : {}),
  }

  const breadcrumbLd = buildBreadcrumbLd(
    [
      { name: dict.common.home, path: lp('/') },
      { name: dict.common.catalog, path: lp('/catalog') },
      ...trail.map((c) => ({ name: c.name, path: lp(`/category/${c.slug}`) })),
      { name: product.name, path: lp(`/product/${product.slug || product.id}`) },
    ],
    siteUrl,
  )

  // FAQ structured data from the Q&A section — improves product rich results.
  const faqLd = shows('questions') ? buildFaqPageLd(questions) : null

  const parts: Record<string, ReactNode> = {
    info: tabs.length > 0 && (
      <div className="mt-6 lg:mt-12">
        <ProductTabs
          productId={product.id}
          parts={tabs}
          view={inside.str('pdView')}
          orderKey={typeof orderKey === 'string' ? orderKey : undefined}
          description={
            product.description ? <ProductDescription html={rewritePromHtmlImages(product.description, siteUrl)} /> : null
          }
          characteristics={characteristics}
          reviewCount={summary.count}
          reviews={reviews.map((r) => ({
            id: r.id,
            authorName: r.authorName,
            rating: r.rating,
            body: r.body,
            pros: r.pros,
            cons: r.cons,
            adminReply: r.adminReply,
            images: r.images,
            isVerifiedPurchase: r.isVerifiedPurchase,
            createdAt: r.createdAt,
          }))}
          questions={questions.map((q) => ({
            id: q.id,
            authorName: q.authorName,
            question: q.question,
            answer: q.answer,
            createdAt: q.createdAt,
          }))}
        />
      </div>
    ),
    // Frequently bought together — bundle builder with real co-purchase data
    bought: boughtTogether.length > 0 && <FrequentlyBoughtTogether main={product} items={boughtTogether} />,
    // Related — hidden when fewer than 2 items: a single lonely card looks broken, and the query deliberately
    // has no "popular from the whole shop" fallback (it mixed inverters with rollers).
    related: related.length >= 2 && (
      <section className="mt-8 lg:mt-14">
        <h2 className="mb-3 text-lg font-bold tracking-tight text-foreground lg:mb-5 lg:text-2xl">{dict.product.relatedProducts}</h2>
        <div className="product-grid">
          {related.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>
    ),
    recent: <RecentlyViewed productId={product.id} />,
  }

  return (
    <PageBlocks page="product" locale={locale}>
      <div className="mx-auto max-w-7xl px-3 py-3 sm:px-4 lg:px-8 lg:py-8">
        <JsonLd data={[productLd, breadcrumbLd, ...(faqLd ? [faqLd] : [])]} />
        <ProductViewTracker
          productId={product.id}
          slug={product.slug}
          gaId={gaId}
          name={product.name}
          price={product.price}
          variantId={(product.variants.find((v) => v.inStock) ?? product.variants[0])?.id}
          currency={product.currency}
        />
        <nav className="mb-3 hidden flex-wrap items-center gap-y-1 text-xs text-muted-foreground lg:mb-6 lg:flex lg:text-sm">
          <Link href={lp('/')} className="hover:text-primary">{dict.common.home}</Link>
          <span className="mx-2">/</span>
          <Link href={lp('/catalog')} className="hover:text-primary">{dict.common.catalog}</Link>
          {trail.map((c) => (
            <Fragment key={c.id}>
              <span className="mx-2">/</span>
              <Link href={lp(`/category/${c.slug}`)} className="hover:text-primary">
                {c.name}
              </Link>
            </Fragment>
          ))}
        </nav>

        <ProductPurchasePanel
          product={product}
          reviewAvg={summary.avg}
          reviewCount={summary.count}
          labels={{
            locale,
            sku: dict.product.sku,
            inStock: dict.product.inStock,
            outOfStock: dict.product.outOfStock,
            noPhoto: locale === 'ru' ? 'Нет фото' : 'Немає фото',
          }}
          deliveryMethods={deliveryMethods}
          paymentMethods={paymentMethods}
          promo={promo}
          inside={{
            gallery: inside.str('pdGallery'), frame, photo: inside.str('pdPhoto'), note: inside.text('pdNote'), noOneClick: inside.on('pdNoOneClick'),
            noSku: inside.on('pdNoSku'), noSold: inside.on('pdNoSold'), noTrust: inside.on('pdNoTrust'), noPay: inside.on('pdNoPay'),
          }}
          stockAlerts={Boolean(settings?.emailSettings.enabled && settings.notifications.stockAlertEnabled)}
        />

        {Object.keys(sizes).length > 0 && <ProductDimensions sizes={sizes} />}
        {order.map((id) => <Fragment key={id}>{parts[id]}</Fragment>)}
      </div>
    </PageBlocks>
  )
}
