import 'server-only'

import { getStoreSettingsInternal } from '@/lib/store-settings'
import { storefrontMediaUrl } from '@/lib/shop/own-image-url'
import { stripTrailingSlashes } from '@/lib/text'

/**
 * Resolves the canonical public origin of the store from environment only.
 *
 * Priority:
 *  1. NEXT_PUBLIC_SITE_URL   — set this to your real domain in production.
 *  2. BETTER_AUTH_URL        — already configured for auth callbacks.
 *  3. VERCEL_URL             — automatic per-deployment URL on Vercel.
 *  4. http://localhost:3000  — local development fallback.
 */
export function getSiteUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.BETTER_AUTH_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '') ||
    'http://localhost:3000'
  return stripTrailingSlashes(raw)
}

/**
 * Canonical origin with the domain configured in store settings (setup wizard
 * or Настройки → SEO) taking priority over environment variables. This is what
 * sitemap, robots, canonical links and structured data should use, so the
 * script works on any hosting without editing env vars.
 */
export async function getCanonicalSiteUrl(): Promise<string> {
  try {
    const s = await getStoreSettingsInternal()
    const fromDb = s.seo?.siteUrl?.trim()
    if (fromDb) return normalizeOrigin(fromDb)
  } catch {
    // DB unavailable (e.g. during setup) — fall back to env resolution.
  }
  return getSiteUrl()
}

/** Normalizes user input like "mystore.com/" into "https://mystore.com".
 *  Keeps an explicit `http://` the admin typed (FIX-37) so http-only
 *  deploys do not get https canonicals. Bare hostnames still default to https. */
export function normalizeOrigin(input: string): string {
  let v = stripTrailingSlashes(input.trim())
  if (!/^https?:\/\//i.test(v)) v = `https://${v}`
  try {
    const url = new URL(v)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return getSiteUrl()
    return url.origin
  } catch {
    return getSiteUrl()
  }
}

/**
 * Joins a base origin with a path. If `path` is already an absolute URL
 * (e.g. a Vercel Blob / external image URL stored in the DB), it is returned
 * unchanged instead of being incorrectly appended to the origin.
 */
export function toAbsolute(base: string, path = '/'): string {
  if (!path) return base
  if (/^https?:\/\//i.test(path)) return path
  return `${base}${path.startsWith('/') ? '' : '/'}${path}`
}

/** Build an absolute URL from a path against the site origin (env-based). */
export function absoluteUrl(path = '/'): string {
  return toAbsolute(getSiteUrl(), path)
}

/**
 * Async variant of absoluteUrl that honors the domain configured in store
 * settings (Настройки → SEO) over env vars — use this (not `absoluteUrl`) for
 * canonical links, JSON-LD and breadcrumbs on storefront pages, matching what
 * sitemap.xml / robots.txt / metadataBase already do.
 */
export async function canonicalUrl(path = '/'): Promise<string> {
  const base = await getCanonicalSiteUrl()
  return toAbsolute(base, path)
}

/**
 * Resolves the absolute URL of an Open Graph image with a fallback chain:
 * the page's own image (category photo, article cover, product photo) →
 * the store-wide default from Настройки → SEO → ogImageUrl → the store
 * logo → the stock hero. The logo step keeps a shop that never set an OG
 * image from sharing links with the stock "techno store" preview.
 *
 * Per-page `openGraph.images` overrides the root layout's global OG image,
 * so pages must always resolve an image themselves instead of leaving the
 * field empty — otherwise shares of those pages lose their preview image.
 */
export function resolveOgImageUrl(
  siteOrigin: string,
  pageImage: string | null | undefined,
  storeOgImage: string | null | undefined,
  storeLogo?: string | null | undefined,
): string {
  return storefrontMediaUrl(
    siteOrigin,
    pageImage?.trim() || storeOgImage?.trim() || storeLogo?.trim() || '/og-techno-store.png',
  )
}

export interface BreadcrumbLdItem {
  name: string
  /** Internal page path (already locale-prefixed), or an absolute URL. */
  path: string
}

/**
 * Builds a BreadcrumbList JSON-LD object from ordered crumb name/path pairs.
 * Used by storefront pages (product, category, catalog) — kept here so the
 * construction logic is unit-testable rather than inlined in each page.
 */
export function buildBreadcrumbLd(items: BreadcrumbLdItem[], siteOrigin: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: toAbsolute(siteOrigin, item.path),
    })),
  }
}

export interface FaqLdQuestion {
  question: string
  answer: string | null | undefined
}

/**
 * Builds a FAQPage JSON-LD object from the product's answered questions
 * (the "Питання" module, `product_questions` table). Questions without an
 * answer are skipped — an FAQ entry without acceptedAnswer is invalid for
 * rich results. Returns null when nothing renderable remains.
 */
export function buildFaqPageLd(questions: FaqLdQuestion[]): Record<string, unknown> | null {
  const mainEntity = questions
    .filter((q) => q.question?.trim() && q.answer?.trim())
    .map((q) => ({
      '@type': 'Question',
      name: q.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: q.answer,
      },
    }))
  if (mainEntity.length === 0) return null
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity,
  }
}

/**
 * Extracts a brand/manufacturer name from a product's characteristic list.
 * Recognizes both Ukrainian and Russian keys used across the catalog.
 */
export function extractBrand(characteristics: { name: string; value: string }[]): string | null {
  const keys = ['бренд', 'виробник', 'производитель', 'марка', 'brand', 'manufacturer']
  for (const c of characteristics) {
    if (keys.includes(c.name.trim().toLowerCase()) && c.value.trim()) return c.value.trim()
  }
  return null
}

/**
 * A merchant return policy that reflects Ukrainian consumer law (14-day
 * return window). Included in Product structured data so listings can show
 * return info in rich results. returnFees is ReturnFeesCustomerResponsibility:
 * the buyer sends the return back by Nova Poshta at their own expense (see
 * the /povernennya page) — return shipping is not free by default.
 */
export function merchantReturnPolicy() {
  return {
    '@type': 'MerchantReturnPolicy',
    // Google requires returnPolicyCountry since March 2025.
    returnPolicyCountry: 'UA',
    applicableCountry: 'UA',
    returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
    merchantReturnDays: 14,
    returnMethod: 'https://schema.org/ReturnByMail',
    returnFees: 'https://schema.org/ReturnFeesCustomerResponsibility',
  }
}

/**
 * Basic shipping details (Nova Poshta / Ukrposhta, delivery across Ukraine).
 * No shippingRate claim: delivery is charged by carrier tariff, there is no
 * configured free-shipping rule — a hardcoded 0 misled search results.
 */
export function shippingDetails() {
  return {
    '@type': 'OfferShippingDetails',
    shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'UA' },
    deliveryTime: {
      '@type': 'ShippingDeliveryTime',
      handlingTime: { '@type': 'QuantitativeValue', minValue: 0, maxValue: 1, unitCode: 'DAY' },
      transitTime: { '@type': 'QuantitativeValue', minValue: 1, maxValue: 3, unitCode: 'DAY' },
    },
  }
}

/**
 * Canonical origin for links that leave the shop (emails, payment gateways),
 * or '' when no real domain is configured — a localhost link is useless there.
 */
export async function getPublicSiteUrl(): Promise<string> {
  const url = await getCanonicalSiteUrl()
  return /^https?:\/\/(localhost|127\.0\.0\.1)([:/]|$)/i.test(url) ? '' : url
}
