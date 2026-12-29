import { NextRequest } from 'next/server'
import { catalogFeedResponse } from '@/lib/shop/catalog-feed'

export const dynamic = 'force-dynamic'
// Merchant Center re-fetches on its own schedule (usually every few hours to
// once a day); no need to regenerate this on every crawl hit.
export const revalidate = 900

// Google Merchant Center product feed (RSS 2.0 + the `g:` product namespace).
// Register this URL directly as a "scheduled fetch" feed in Merchant Center —
// https://support.google.com/merchants/answer/7439558 — no API/OAuth wiring
// needed on our side.
//
// Usage: /feed/google-merchant.xml            → 'uk' catalog (site default)
//        /feed/google-merchant.xml?locale=ru  → 'ru' catalog, if you want a
//                                                separate feed for Russian-
//                                                language Shopping ads.
export async function GET(req: NextRequest) {
  return catalogFeedResponse(req, 'google')
}
