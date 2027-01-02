import type { MetadataRoute } from 'next'
import { getCanonicalSiteUrl } from '@/lib/seo'
import { getStoreSettingsOrNull } from '@/lib/store-settings'

// Must always reflect the current store domain from DB settings.
// force-dynamic so a stale cached robots.txt never serves localhost URLs.
export const dynamic = 'force-dynamic'

// Uses the domain configured in store settings; honors the global indexing
// switch (pre-launch stores can stay fully hidden from crawlers).
export default async function robots(): Promise<MetadataRoute.Robots> {
  // Unreadable settings (DB error) are a 500: crawlers stop and come back
  // later. Serving "Disallow: /" instead got cached for a day and asked
  // search engines to leave the whole shop because of a short outage.
  const s = await getStoreSettingsOrNull()
  if (s == null) throw new Error('Store settings are unreadable')
  const base = await getCanonicalSiteUrl()
  const indexable = s.seo?.indexingEnabled !== false

  // Private/transactional areas, disallowed for both the default (unprefixed,
  // 'uk') storefront and its /ru counterpart — a bare "/cart" rule only
  // matches the uk URL, not "/ru/cart", so each needs its own entry.
  const privateAreas = ['/admin', '/account', '/cart', '/checkout', '/api/', '/setup', '/sign-in']
  // /feed/ is public on purpose: Merchant Center scheduled fetch uses it.
  const disallow = privateAreas.flatMap((p) => [p, `/ru${p}`])

  return {
    rules: [
      indexable
        ? {
            userAgent: '*',
            // Photos of the Merchant feed, JSON-LD and link previews: a feed whose
            // pictures robots may not read is refused by Google.
            allow: ['/', '/api/media', '/api/photo'],
            disallow,
          }
        : { userAgent: '*', disallow: '/' },
    ],
    sitemap: `${base}/sitemap.xml`,
    host: base,
  }
}
