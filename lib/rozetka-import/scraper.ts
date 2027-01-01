// Scrapes a Rozetka seller's public storefront
// (https://rozetka.com.ua/ua/seller/<slug>/goods/) — product list with
// pagination, then each product page. No login/API key: only public pages.
//
// Rozetka product pages carry a JSON-LD Product block (name, description,
// image, offers.price, offers.availability) — that is the primary source.
// Fallbacks, in order: window.__INITIAL_STATE__-style embedded JSON (deep
// search for price fields), then plain HTML patterns (price blocks,
// availability text, gallery images on content*.rozetka.com.ua,
// characteristics dt/dd pairs, breadcrumbs).
//
// Verified live 2027-01-01 against seller kraftdm (Крафт-Дім) through a
// browser fetch: listing cards show old price, price and
// «Є в наявності»/«Передзамовлення»; product URL is /ua/<id>/p<id>/ and the
// page JSON-LD gives price 33000 UAH + InStock for p649133879. A direct
// curl from a datacenter IP gets a Cloudflare challenge (403) — the import
// therefore reports fetch failures honestly instead of pretending.

import { decodeHtmlEntities } from '@/lib/html-entities'
import { fetchWithTimeout } from '@/lib/http'
import { readCappedText, slugify, toSafePrice, honestOldPrice } from '@/lib/prom-import/scraper'

export { slugify }

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36'
const MAX_REDIRECTS = 5

const SAFE_PATH = /^\/[A-Za-z0-9/._\-]*$/
const SAFE_SEARCH = /^\?[A-Za-z0-9=&._\-]*$/

/**
 * Rebuild a Rozetka URL from host literals (never interpolate the parsed
 * hostname) — same SSRF pattern as sanitizePromUrl.
 */
export function sanitizeRozetkaUrl(value: string): string | null {
  let parsed: URL
  try {
    parsed = new URL(value)
  } catch {
    return null
  }
  if (parsed.protocol !== 'https:') return null
  if (parsed.username || parsed.password) return null
  if (parsed.port && parsed.port !== '443') return null
  const path = parsed.pathname.startsWith('/') ? parsed.pathname : `/${parsed.pathname}`
  if (!SAFE_PATH.test(path)) return null
  const search = parsed.search
  if (search && !SAFE_SEARCH.test(search)) return null
  switch (parsed.hostname.toLowerCase()) {
    case 'rozetka.com.ua':
      return `https://rozetka.com.ua${path}${search}`
    case 'www.rozetka.com.ua':
      return `https://www.rozetka.com.ua${path}${search}`
    default:
      return null
  }
}

export function isAllowedRozetkaUrl(value: string): boolean {
  return sanitizeRozetkaUrl(value) != null
}

/** Seller goods URL: /ua/seller/<slug>/goods/ or /seller/<slug>/goods/. */
export function isRozetkaSellerGoodsUrl(value: string): boolean {
  const safe = sanitizeRozetkaUrl(value)
  if (!safe) return false
  return /^\/(ua\/)?seller\/[A-Za-z0-9._\-]+\/goods\/?$/.test(new URL(safe).pathname)
}

export type RozetkaListItem = { id: number; path: string }

export type RozetkaAvailability = 'in_stock' | 'preorder' | 'out_of_stock'

export type RozetkaProduct = {
  rozetkaId: number
  nameUk: string
  nameRu: string
  descriptionUk: string
  descriptionRu: string
  price: number | null
  oldPrice: number | null
  availability: RozetkaAvailability
  images: string[]
  /** Breadcrumb category names, root first, product itself excluded. */
  categoriesUk: string[]
  categoriesRu: string[]
  brand: string
  attributesUk: { name: string; value: string }[]
  metaTitleUk: string
  metaDescriptionUk: string
  hasRu: boolean
}

/** SKU the importer stores: stable dedup key across re-imports. */
export function rozetkaSku(id: number): string {
  return `RZ-${id}`
}

async function fetchHtml(url: string, lang = 'uk,ru;q=0.9'): Promise<{ html: string; finalUrl: string } | null> {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      let currentUrl = url
      for (let redirects = 0; redirects <= MAX_REDIRECTS; redirects++) {
        const safeUrl = sanitizeRozetkaUrl(currentUrl)
        if (!safeUrl) return null
        const res = await fetchWithTimeout(safeUrl, {
          headers: { 'user-agent': USER_AGENT, 'accept-language': lang },
          redirect: 'manual',
          timeoutMs: 20_000,
          label: 'Rozetka import fetch',
        })
        if (res.status >= 300 && res.status < 400) {
          const location = res.headers.get('location')
          if (!location || redirects === MAX_REDIRECTS) return null
          currentUrl = new URL(location, safeUrl).toString()
          continue
        }
        if (res.ok) return { html: await readCappedText(res, safeUrl), finalUrl: safeUrl }
        if (res.status === 404) return null
        // 403 = Cloudflare challenge from this host; retrying rarely helps,
        // but one spaced retry is cheap. The caller reports the failure.
        break
      }
    } catch {
      // fall through to retry
    }
    await new Promise((r) => setTimeout(r, 1500 * attempt))
  }
  return null
}

/**
 * Product links on a listing page. Rozetka product URL: /ua/<id>/p<id>/
 * (uk) or /<id>/p<id>/ (ru); some links carry a slug segment before p<id>.
 */
export function parseListingHtml(html: string): RozetkaListItem[] {
  const seen = new Map<number, RozetkaListItem>()
  const re = /href="((?:https:\/\/rozetka\.com\.ua)?\/(?:ua\/)?[A-Za-z0-9._\-]*\/?p(\d+)\/?)"/g
  for (const m of html.matchAll(re)) {
    const id = Number(m[2])
    if (!Number.isSafeInteger(id) || id <= 0 || seen.has(id)) continue
    let path = m[1].replace(/^https:\/\/rozetka\.com\.ua/, '')
    if (!path.endsWith('/')) path += '/'
    seen.set(id, { id, path })
  }
  return Array.from(seen.values())
}

/** Next listing page URLs to try, most likely first. */
export function listingPageUrls(baseUrl: string, page: number): string[] {
  const u = new URL(baseUrl)
  const path = u.pathname.endsWith('/') ? u.pathname : `${u.pathname}/`
  const segment = `${u.origin}${path.replace(/page=\d+\/$/, '')}page=${page}/`
  const query = new URL(baseUrl)
  query.searchParams.set('page', String(page))
  return [segment, query.toString()]
}

export async function fetchListingPage(
  url: string,
): Promise<{ items: RozetkaListItem[]; finalUrl: string } | null> {
  const fetched = await fetchHtml(url).catch(() => null)
  if (!fetched) return null
  return { items: parseListingHtml(fetched.html), finalUrl: fetched.finalUrl }
}

// ---------- product page parsing (pure, unit-tested) ----------

function stripTags(html: string): string {
  return decodeHtmlEntities(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(p|div|li|h[1-6])>/gi, '\n')
      .replace(/<[^>]+>/g, ' '),
  )
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n+/g, '\n')
    .trim()
}

function paragraphsToHtml(text: string): string {
  if (!text) return ''
  if (/<(p|ul|ol|div|br)\b/i.test(text)) return text
  return text
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p>${p}</p>`)
    .join('')
}

/** All JSON-LD blocks of the page, flattened (arrays and @graph included). */
export function extractJsonLd(html: string): Record<string, unknown>[] {
  const out: Record<string, unknown>[] = []
  const re = /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi
  for (const m of html.matchAll(re)) {
    try {
      const parsed = JSON.parse(m[1].trim())
      const items = Array.isArray(parsed) ? parsed : [parsed]
      for (const item of items) {
        if (item && typeof item === 'object') {
          out.push(item as Record<string, unknown>)
          const graph = (item as Record<string, unknown>)['@graph']
          if (Array.isArray(graph)) {
            for (const g of graph) if (g && typeof g === 'object') out.push(g as Record<string, unknown>)
          }
        }
      }
    } catch {
      // broken block — other fallbacks still apply
    }
  }
  return out
}

function asRecord(v: unknown): Record<string, unknown> | null {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null
}

function jsonLdProduct(html: string): Record<string, unknown> | null {
  return (
    extractJsonLd(html).find((b) => {
      const t = b['@type']
      return t === 'Product' || (Array.isArray(t) && t.includes('Product'))
    }) ?? null
  )
}

function jsonLdBreadcrumbs(html: string): string[] {
  const block = extractJsonLd(html).find((b) => b['@type'] === 'BreadcrumbList')
  const items = Array.isArray(block?.itemListElement) ? block.itemListElement : []
  return items
    .map((it) => {
      const r = asRecord(it)
      const item = asRecord(r?.item)
      return String(r?.name ?? item?.name ?? '').trim()
    })
    .filter(Boolean)
}

export function parsePriceText(text: string): number | null {
  const cleaned = text.replace(/[\s  ]/g, '').replace(',', '.').replace(/[^\d.]/g, '')
  return toSafePrice(cleaned === '' ? null : Number(cleaned))
}

export function availabilityFromText(text: string): RozetkaAvailability | null {
  const t = text.toLowerCase()
  if (/передзамовлення|предзаказ|preorder|pre-order/.test(t)) return 'preorder'
  if (/немає в наявності|нет в наличии|закінчився|закончился|outofstock|out of stock|soldout/.test(t)) {
    return 'out_of_stock'
  }
  if (/є в наявності|есть в наличии|в наявності|instock|in stock/.test(t)) return 'in_stock'
  return null
}

/** Gallery images on Rozetka's content CDN, largest known size, deduped. */
export function parseGalleryImages(html: string): string[] {
  const seen = new Map<string, string>()
  const re = /https:\/\/content\d*\.rozetka\.com\.ua\/goods\/images\/(?:big_tile|big|original|preview|small)\/(\d+)\.(jpg|jpeg|png|webp)/gi
  for (const m of html.matchAll(re)) {
    const key = m[1]
    if (!seen.has(key)) {
      seen.set(key, m[0].replace(/\/goods\/images\/(?:big_tile|preview|small)\//, '/goods/images/big/'))
    }
  }
  return Array.from(seen.values())
}

/** Characteristics from dt/dd pairs or name/value list items. */
export function parseCharacteristics(html: string): { name: string; value: string }[] {
  const out: { name: string; value: string }[] = []
  const seen = new Set<string>()
  const push = (name: string, value: string) => {
    const n = stripTags(name).replace(/:$/, '').trim()
    const v = stripTags(value).trim()
    if (!n || !v || n.length > 120 || v.length > 500 || seen.has(n.toLowerCase())) return
    seen.add(n.toLowerCase())
    out.push({ name: n, value: v })
  }
  for (const m of html.matchAll(/<dt[^>]*>([\s\S]*?)<\/dt>\s*<dd[^>]*>([\s\S]*?)<\/dd>/gi)) push(m[1], m[2])
  if (out.length === 0) {
    const re = /characteristics[^"]*"[^>]*>[\s\S]*?<(?:span|div)[^>]*class="[^"]*(?:name|label)[^"]*"[^>]*>([\s\S]*?)<\/(?:span|div)>[\s\S]*?<(?:span|div)[^>]*class="[^"]*value[^"]*"[^>]*>([\s\S]*?)<\/(?:span|div)>/gi
    for (const m of html.matchAll(re)) push(m[1], m[2])
  }
  return out.slice(0, 60)
}

function htmlPrice(html: string, classNeedle: string): number | null {
  const re = new RegExp(`class="[^"]*${classNeedle}[^"]*"[^>]*>([\\s\\S]*?)<`, 'i')
  const m = html.match(re)
  return m ? parsePriceText(stripTags(m[1])) : null
}

export type ParsedRozetkaPage = Omit<
  RozetkaProduct,
  'nameRu' | 'descriptionRu' | 'categoriesRu' | 'hasRu'
> & { name: string; description: string; categories: string[] }

/** Parse one product page (either language) into the shared shape. */
export function parseProductHtml(html: string, fallbackId: number): ParsedRozetkaPage | null {
  const ld = jsonLdProduct(html)
  const offersRaw = ld?.offers
  const offers = asRecord(Array.isArray(offersRaw) ? offersRaw[0] : offersRaw)

  const titleTag = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? ''
  const h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1] ?? ''
  const name = decodeHtmlEntities(
    String(ld?.name ?? stripTags(h1) ?? '').trim() ||
      stripTags(titleTag).replace(/\s*[–—-]\s*купити.*$/i, '').trim(),
  )
  if (!name) return null

  const codeMatch = html.match(/(?:Код|код)\s*[:：]?\s*(\d{6,})/)
  const rozetkaId = Number(ld?.sku ?? ld?.mpn ?? codeMatch?.[1] ?? fallbackId) || fallbackId

  let price = toSafePrice(offers?.price as number | string | undefined)
  if (price == null) {
    price =
      htmlPrice(html, 'product-prices__big') ??
      htmlPrice(html, 'goods-tile__price-value') ??
      htmlPrice(html, 'price-value')
  }
  let oldPrice =
    htmlPrice(html, 'product-prices__small') ??
    htmlPrice(html, 'goods-tile__price--old') ??
    htmlPrice(html, 'price--old')
  oldPrice = honestOldPrice(price, oldPrice)

  const availability =
    availabilityFromText(String(offers?.availability ?? '')) ??
    availabilityFromText(stripTags(html.slice(0, 200_000))) ??
    'out_of_stock'

  const ldImages = (Array.isArray(ld?.image) ? ld.image : ld?.image ? [ld.image] : [])
    .map((im) => (typeof im === 'string' ? im : String(asRecord(im)?.url ?? '')))
    .filter((u) => u.startsWith('https://content'))
  const images = Array.from(new Set([...parseGalleryImages(html), ...ldImages])).slice(0, 20)

  const descriptionRaw = String(ld?.description ?? '')
  const description = paragraphsToHtml(
    descriptionRaw.includes('<') ? descriptionRaw : stripTags(descriptionRaw),
  )

  const brandRaw = ld?.brand
  const brand = String(asRecord(brandRaw)?.name ?? (typeof brandRaw === 'string' ? brandRaw : '')).trim()

  const crumbs = jsonLdBreadcrumbs(html)
  // Last breadcrumb is the product itself; first is usually the home page.
  const categories = crumbs
    .slice(0, -1)
    .filter((c) => !/^(rozetka|головна|главная)$/i.test(c))
    .slice(-3)

  const metaDescription =
    html.match(/<meta[^>]+name=["']description["'][^>]*content=["']([^"']*)["']/i)?.[1] ?? ''

  return {
    rozetkaId,
    name,
    nameUk: name,
    description,
    descriptionUk: description,
    price,
    oldPrice,
    availability,
    images,
    categories,
    categoriesUk: categories,
    brand,
    attributesUk: parseCharacteristics(html),
    metaTitleUk: stripTags(titleTag).replace(/\s*[–—-]\s*купити.*$/i, '').slice(0, 255),
    metaDescriptionUk: decodeHtmlEntities(metaDescription).trim(),
  }
}

export type FetchRozetkaResult =
  | { ok: true; product: RozetkaProduct }
  | { ok: false; reason: string; url: string }

/**
 * Fetches one product (uk + ru). The uk path comes from the listing;
 * the ru page is the same path without the /ua prefix.
 */
export async function fetchRozetkaProductDetailed(
  item: RozetkaListItem,
  skipRu = false,
): Promise<FetchRozetkaResult> {
  const ukPath = item.path.startsWith('/ua/') ? item.path : `/ua${item.path}`
  const urlUk = `https://rozetka.com.ua${ukPath}`
  const fetchedUk = await fetchHtml(urlUk).catch(() => null)
  if (!fetchedUk) return { ok: false, reason: 'fetch_failed', url: urlUk }
  const uk = parseProductHtml(fetchedUk.html, item.id)
  if (!uk) return { ok: false, reason: 'parse_failed', url: fetchedUk.finalUrl }

  // Characteristics often live on their own tab; merge if the main page
  // carried none. Best-effort: a missing tab never fails the product.
  let attributes = uk.attributesUk
  if (attributes.length === 0) {
    const chars = await fetchHtml(`${urlUk}characteristics/`).catch(() => null)
    if (chars) attributes = parseCharacteristics(chars.html)
  }

  let ru: ParsedRozetkaPage | null = null
  if (!skipRu) {
    const urlRu = `https://rozetka.com.ua${ukPath.replace(/^\/ua/, '')}`
    const fetchedRu = await fetchHtml(urlRu, 'ru,uk;q=0.8').catch(() => null)
    if (fetchedRu) ru = parseProductHtml(fetchedRu.html, item.id)
  }

  return {
    ok: true,
    product: {
      rozetkaId: uk.rozetkaId || item.id,
      nameUk: uk.name,
      nameRu: ru?.name || uk.name,
      descriptionUk: uk.description,
      descriptionRu: ru?.description || uk.description,
      price: uk.price,
      oldPrice: uk.oldPrice,
      availability: uk.availability,
      images: uk.images,
      categoriesUk: uk.categories,
      categoriesRu: ru?.categories?.length ? ru.categories : uk.categories,
      brand: uk.brand,
      attributesUk: attributes,
      metaTitleUk: uk.metaTitleUk,
      metaDescriptionUk: uk.metaDescriptionUk,
      hasRu: ru !== null,
    },
  }
}
