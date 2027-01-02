'use client'

import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'
import { sendAnalyticsEvent } from '@/lib/shop/track'
import { trackViewItem } from '@/components/shop/google-ads'
import { captureUtmFromLocation } from '@/lib/shop/utm'

// Tracks a pageview on every storefront route change. Mounted once in the
// shop layout so all public pages are covered automatically. Also captures
// ?utm_* attribution params (lib/shop/utm.ts). The GA4 page_view is sent by
// GoogleAnalyticsPageview in components/shop/google-ads.tsx.
export function AnalyticsTracker() {
  const pathname = usePathname()
  const lastTracked = useRef<string | null>(null)

  useEffect(() => {
    if (!pathname || lastTracked.current === pathname) return
    lastTracked.current = pathname
    sendAnalyticsEvent({ type: 'pageview', path: pathname })
    captureUtmFromLocation()
  }, [pathname])

  return null
}

// Tracks a product detail view. Mount on the product page with the product id.
// Optional gaId/name/price/variantId/currency also fire the GA4 view_item event
// alongside our own internal analytics_events row.
export function ProductViewTracker({
  productId,
  slug,
  gaId,
  name,
  price,
  variantId,
  currency,
}: {
  productId: number
  slug?: string
  gaId?: string
  name?: string
  price?: number
  /** The one shown first: the Merchant feed knows only the variants of such a product. */
  variantId?: number | null
  currency?: string
}) {
  const tracked = useRef(false)

  useEffect(() => {
    if (tracked.current) return
    tracked.current = true
    sendAnalyticsEvent({
      type: 'product_view',
      productId,
      path: `/product/${slug || productId}`,
    })
    if (gaId && name != null && price != null) {
      trackViewItem(gaId, { id: productId, name, price, quantity: 1, variantId }, currency)
    }
  }, [productId, slug, gaId, name, price, variantId, currency])

  return null
}
