import { listingPromImageUrl, upgradePromImageUrl } from '@/lib/shop/prom-image'
import { stripTrailingSlashes } from '@/lib/text'

function isPromCdn(hostname: string): boolean {
  const h = hostname.replace(/\.$/, '').toLowerCase()
  return h === 'images.prom.ua' || h.endsWith('.prom.ua') || h.endsWith('.prom.st')
}

function proxyPromPath(src: string): string {
  try {
    if (!isPromCdn(new URL(src).hostname)) return src
    return `/api/media?src=${encodeURIComponent(src)}`
  } catch {
    return src
  }
}

/** Hosts the image optimizer may fetch; mirrors `remotePatterns` in next.config.mjs. */
const OPTIMIZED_HOSTS = /(^images\.unsplash\.com|\.blob\.vercel-storage\.com|\.prom\.ua|\.prom\.st)$/i

/**
 * True when `<Image>` must skip the optimizer: a query string on `/api/media`,
 * or a host it does not know. The S3 bucket is set in the admin panel after the
 * build, so its photos are loaded straight from the bucket.
 */
export function isProxiedMedia(src: string | null | undefined): boolean {
  if (typeof src !== 'string') return false
  if (src.startsWith('/api/media')) return true
  if (!/^https?:\/\//i.test(src)) return false
  try {
    return !OPTIMIZED_HOSTS.test(new URL(src).hostname)
  } catch {
    return true
  }
}

/**
 * The 400px copy stored next to an imported photo, on the local disk or in the
 * S3 bucket (which has no optimizer, so a card would load the original). Photos
 * uploaded by hand have no copy: the card must fall back to the original.
 */
export function cardThumbUrl(src: string): string {
  const own = src.startsWith('/uploads/') || (/^https?:/i.test(src) && isProxiedMedia(src))
  if (!own || src.endsWith('-thumb.webp')) return src
  return src.replace(/(\/products\/[^/?#]+)\.webp$/, '$1-thumb.webp')
}

/**
 * Serve Prom.ua photos from our origin so JSON-LD / Merchant Center / OG
 * don't advertise a marketplace CDN. Local and Blob URLs stay as-is.
 */
export function storefrontMediaUrl(siteOrigin: string, src: string | null | undefined): string {
  const origin = stripTrailingSlashes(siteOrigin)
  if (!src) return origin
  const abs = /^https?:\/\//i.test(src)
    ? src
    : `${origin}${src.startsWith('/') ? '' : '/'}${src}`
  const upgraded = upgradePromImageUrl(abs) ?? abs
  const proxied = proxyPromPath(upgraded)
  if (proxied.startsWith('/')) return `${origin}${proxied}`
  return proxied
}

/**
 * Listing/gallery `<Image>` src. Prom CDN URLs go through `/api/media` so the
 * HTML (and `_next/image?url=`) never names images.prom.ua.
 */
export function promMediaPath(src: string | null | undefined): string | null {
  if (!src) return src ?? null
  if (src.startsWith('/api/media?')) return src
  return proxyPromPath(listingPromImageUrl(src) ?? src)
}

export function promMediaPathList(urls: string[]): string[] {
  return urls.map((u) => promMediaPath(u) ?? u)
}

/** Product page gallery — 1000px Prom derivative, same-origin proxy. */
export function galleryMediaPath(src: string | null | undefined): string | null {
  if (!src) return src ?? null
  if (src.startsWith('/api/media?')) return src
  return proxyPromPath(upgradePromImageUrl(src) ?? src)
}

export function galleryMediaPathList(urls: string[]): string[] {
  return urls.map((u) => galleryMediaPath(u) ?? u)
}

const ABSOLUTE_URL = /https?:\/\/[^\s"'<>]+/gi

/**
 * Prom import leaves raw `<img src="https://images.prom.ua/...">` in product
 * HTML. Point those at `/api/media` so description images match CSP.
 */
export function rewritePromHtmlImages(html: string, _siteOrigin: string): string {
  if (!html) return html
  return html.replace(ABSOLUTE_URL, (url) => {
    try {
      if (!isPromCdn(new URL(url).hostname)) return url
      return proxyPromPath(upgradePromImageUrl(url) ?? url)
    } catch {
      return url
    }
  })
}
