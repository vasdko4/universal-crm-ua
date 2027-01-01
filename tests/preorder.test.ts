import { describe, expect, it, vi } from 'vitest'
import { withFreshPrices, type CartItem } from '@/lib/shop/cart-context'
import { buildItemXml, expandFeedOffers } from '@/lib/shop/google-merchant-feed'
import { cartLineNote, orderLineDetails, preorderLabel, preorderTerm } from '@/lib/shop/preorder'

vi.mock('server-only', () => ({}))

describe('preorder term', () => {
  it('is written the same way everywhere', () => {
    expect([1, 14, 21, 111].map((d) => preorderLabel(d, 'uk'))).toEqual([
      'Передзамовлення, до 1 дня', 'Передзамовлення, до 14 днів', 'Передзамовлення, до 21 дня', 'Передзамовлення, до 111 днів',
    ])
    expect(preorderLabel(22, 'ru')).toBe('Предзаказ, до 22 дней')
    expect([0, null, undefined].map((d) => preorderLabel(d, 'uk'))).toEqual(Array(3).fill('Передзамовлення'))
    expect(orderLineDetails({ variantLabel: 'Сірий', preorderDays: 14 })).toBe('Сірий; Передзамовлення, до 14 днів')
    expect(orderLineDetails({ variantLabel: null, preorderDays: null })).toBe('')
  })

  it('takes whole days within a year only', () => {
    expect(['14', 14, '', ' ', '1.5', -3, 0, 366, null, 'x'].map(preorderTerm)).toEqual([14, 14, ...Array(8).fill(null)])
  })

  it('the cart marks only what is above the stock', () => {
    const preorder = { days: null, stock: 2 }
    expect(cartLineNote({ quantity: 2, preorder }, 14, 'uk')).toBeNull()
    expect(cartLineNote({ quantity: 3, preorder }, 14, 'uk')).toBe('Передзамовлення, до 14 днів')
    expect(cartLineNote({ quantity: 3, preorder: { days: 30, stock: 2 } }, 14, 'uk')).toBe('Передзамовлення, до 30 днів')
    expect(cartLineNote({ quantity: 9 }, 14, 'uk')).toBeNull()
  })

  it('a saved cart learns a new term', () => {
    const item: CartItem = { key: '1::', id: 1, name: 'Диван', price: 10, image: null, quantity: 1, maxQuantity: 99 }
    const fresh = [{ id: 1, variantId: null, price: 10, maxQuantity: 99, preorder: { days: 7, stock: 0 } }]
    const [next] = withFreshPrices([item], fresh)
    expect(next.preorder).toEqual({ days: 7, stock: 0 })
    const same = [next]
    expect(withFreshPrices(same, fresh)).toBe(same)
  })

  it('Google gets the date of a preorder', () => {
    const base = {
      id: 1, slug: 'd', name: 'Диван', feedTitle: null, description: 'x', price: 10, oldPrice: null, currency: 'UAH', image: '/a.jpg', images: [],
      sku: null, barcode: null, weight: null, variantsEnabled: false, variants: [], brand: null, inStock: true,
    }
    const xml = (isPreorder: boolean) =>
      buildItemXml(expandFeedOffers({ ...base, isPreorder, preorderDays: 14 })[0], 'https://s.ua', 'uk', { googleProductCategory: '', shippingPrice: '', shippingCountry: 'UA' })
    const day = new Date(Date.now() + 14 * 86_400_000).toISOString().slice(0, 10)
    expect(xml(true)).toContain(`<g:availability_date>${day}T`)
    expect(xml(false)).not.toContain('availability_date')
  })
})
