import { afterEach, describe, expect, it, vi } from 'vitest'
import { trackAddToCart, trackViewItem } from '@/components/shop/google-ads'
import { expandFeedOffers } from '@/lib/shop/google-merchant-feed'

const sent = () => {
  const gtag = vi.fn()
  vi.stubGlobal('window', { gtag })
  return gtag
}
afterEach(() => vi.unstubAllGlobals())

describe('ids of products for Google', () => {
  it('events and the Merchant feed name a product alike', () => {
    const variant = { id: 45, sku: 'RED-42', price: 100, oldPrice: null, inStock: true, quantity: 3, image: null, options: { Розмір: '42' } }
    const product = {
      id: 12, slug: 'krosivky', name: 'Кросівки', description: '', price: 100, oldPrice: null, currency: 'UAH', sku: 'KR',
      barcode: null, brand: null, weight: null, image: '/a.jpg', images: [], inStock: true, isPreorder: false, preorderDays: null,
      variantsEnabled: true, variants: [variant],
    }
    const feed = [
      ...expandFeedOffers(product as unknown as Parameters<typeof expandFeedOffers>[0]),
      ...expandFeedOffers({ ...product, variantsEnabled: false, variants: [] } as unknown as Parameters<typeof expandFeedOffers>[0]),
    ].map((o) => o.id)

    const gtag = sent()
    trackViewItem('G-TEST', { id: 12, variantId: 45, name: 'Кросівки', price: 100, quantity: 1 })
    trackAddToCart('G-TEST', { id: 12, name: 'Кросівки', price: 100, quantity: 1 })
    const events = gtag.mock.calls.map((c) => c[2] as { items: { item_id: string }[]; ecomm_prodid: string[] })
    expect(events.map((e) => e.items[0].item_id)).toEqual(feed)
    expect(events.flatMap((e) => e.ecomm_prodid)).toEqual(feed)
  })
})
