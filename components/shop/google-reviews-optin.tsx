'use client'

import Script from 'next/script'
import { useCallback, useEffect, useRef } from 'react'

declare global {
  interface Window {
    gapi?: {
      load: (module: string, cb: () => void) => void
      surveyoptin?: { render: (opts: Record<string, unknown>) => void }
    }
    gcrRenderOptIn?: () => void
  }
}

// The Customer Reviews program must be on in Merchant Center, and this opt-in
// on the order confirmation page is its mandatory step: without it Google
// collects no seller ratings. The account id comes from Настройки → Google Ads.

// Realistic delivery estimate: Nova Poshta transit is 1–3 business days
// plus order handling, so +5 calendar days is a safe promise.
const ESTIMATED_DELIVERY_DAYS = 5

function estimatedDeliveryDate(from: Date, preorderDays: number): string {
  const d = new Date(from.getTime())
  d.setDate(d.getDate() + preorderDays + ESTIMATED_DELIVERY_DAYS)
  return d.toISOString().slice(0, 10) // YYYY-MM-DD, as Google expects
}

// Renders the Google Customer Reviews opt-in on the order confirmation
// screen. Google shows its own overlay dialog offering the buyer a review
// survey — this component renders nothing visible itself. Skipped silently
// when the order has no customer email (Google requires it to send the
// survey), e.g. phone-only checkouts.
export function GoogleReviewsOptIn({
  merchantId,
  orderId,
  email,
  preorderDays = 0,
}: {
  merchantId?: string
  orderId: string
  email?: string | null
  /** The longest term among goods made to order: a survey before they arrive is useless. */
  preorderDays?: number
}) {
  const rendered = useRef(false)

  const trimmedEmail = email?.trim()
  const accountId = Number(merchantId?.trim() || 0)

  const renderOptIn = useCallback(() => {
    if (rendered.current) return
    const surveyoptin = window.gapi?.surveyoptin
    if (!surveyoptin || !trimmedEmail || !accountId) return
    rendered.current = true
    surveyoptin.render({
      merchant_id: accountId,
      order_id: orderId,
      email: trimmedEmail,
      delivery_country: 'UA',
      estimated_delivery_date: estimatedDeliveryDate(new Date(), preorderDays),
    })
  }, [accountId, orderId, preorderDays, trimmedEmail])

  useEffect(() => {
    // platform.js calls this global via the ?onload= query parameter.
    window.gcrRenderOptIn = renderOptIn
    return () => {
      delete window.gcrRenderOptIn
    }
  }, [renderOptIn])

  if (!trimmedEmail || !accountId) return null

  return (
    <Script
      src="https://apis.google.com/js/platform.js?onload=gcrRenderOptIn"
      strategy="afterInteractive"
      onLoad={renderOptIn}
    />
  )
}
