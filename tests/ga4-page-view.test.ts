import { afterEach, describe, expect, it, vi } from 'vitest'

// Effects run at once and refs live between the calls, as in a mounted layout.
const { page, refs } = vi.hoisted(() => ({ page: { path: '/' }, refs: { list: [] as { current: unknown }[], at: 0 } }))
vi.mock('react', async (original) => ({
  ...(await original<typeof import('react')>()),
  useEffect: (run: () => void) => void run(),
  useRef: (value: unknown) => (refs.list[refs.at++] ??= { current: value }),
}))
vi.mock('next/navigation', () => ({ usePathname: () => page.path }))
vi.mock('@/lib/shop/track', () => ({ sendAnalyticsEvent: vi.fn() }))

import { AnalyticsTracker } from '@/components/shop/analytics-tracker'
import { GoogleAnalyticsPageview } from '@/components/shop/google-ads'

describe('GA4 page_view', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('is sent once per page change, with the remarketing type', () => {
    const gtag = vi.fn()
    const open = (path: string) => {
      page.path = path
      refs.at = 0
      AnalyticsTracker({ gaId: 'G-TEST' })
      GoogleAnalyticsPageview({ gaId: 'G-TEST' })
    }
    // gtag.js reports the landing page itself and is not loaded yet.
    vi.stubGlobal('window', { location: { search: '' } })
    open('/')
    vi.stubGlobal('window', { location: { search: '' }, gtag })
    open('/ru/category/phones')
    open('/articles')
    expect(gtag.mock.calls).toEqual([
      ['event', 'page_view', { page_path: '/ru/category/phones', ecomm_pagetype: 'category' }],
      ['event', 'page_view', { page_path: '/articles' }],
    ])
  })
})
