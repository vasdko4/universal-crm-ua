import { NextRequest } from 'next/server'
import { catalogFeedResponse } from '@/lib/shop/catalog-feed'

export const dynamic = 'force-dynamic'

// TikTok catalog feed (XML). ?locale=ru for the Russian catalog.
export async function GET(req: NextRequest) {
  return catalogFeedResponse(req, 'tiktok')
}
