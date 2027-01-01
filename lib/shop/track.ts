'use client'

import { BROWSER_KEYS } from '@/lib/shop/browser-keys'
import { readConsentCookie } from '@/lib/shop/consent'
import { newUuid } from '@/lib/uuid'

// Lightweight client-side analytics sender. Fire-and-forget: failures are
// silently ignored so tracking never breaks the storefront UX.

const SESSION_KEY = BROWSER_KEYS.analytics

export function getAnalyticsSessionId(): string {
  // Declined cookies: the visit is counted, the visitor is not recognised.
  if (readConsentCookie() === 'denied') {
    try {
      localStorage.removeItem(SESSION_KEY)
    } catch {
      // nothing was stored
    }
    return 'anonymous'
  }
  try {
    let id = localStorage.getItem(SESSION_KEY)
    if (!id) {
      id = newUuid()
      localStorage.setItem(SESSION_KEY, id)
    }
    return id
  } catch {
    return 'anonymous'
  }
}

// External referrer for traffic-source reports; internal navigation is
// ignored so each visit's source is counted only once.
function getExternalReferrer(): string | undefined {
  try {
    if (!document.referrer) return undefined
    const ref = new URL(document.referrer)
    if (ref.origin === window.location.origin) return undefined
    return document.referrer.slice(0, 300)
  } catch {
    return undefined
  }
}

export function sendAnalyticsEvent(event: {
  type: 'pageview' | 'product_view' | 'add_to_cart'
  path?: string
  productId?: number
}) {
  try {
    const payload = JSON.stringify({
      ...event,
      sessionId: getAnalyticsSessionId(),
      referrer: event.type === 'pageview' ? getExternalReferrer() : undefined,
    })
    // sendBeacon survives page navigations; fetch keepalive is the fallback —
    // also when sendBeacon refuses the payload (returns false).
    const sendViaFetch = () => {
      fetch('/api/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
        keepalive: true,
      }).catch(() => {})
    }
    if (navigator.sendBeacon) {
      const blob = new Blob([payload], { type: 'application/json' })
      let queued = false
      try {
        queued = navigator.sendBeacon('/api/track', blob)
      } catch {
        queued = false
      }
      if (!queued) sendViaFetch()
    } else {
      sendViaFetch()
    }
  } catch {
    // ignore
  }
}
