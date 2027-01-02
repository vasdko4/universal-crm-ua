import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { OrderPurchase } from '@/components/shop/order-purchase'

type Gads = NonNullable<Parameters<typeof OrderPurchase>[0]['gads']>
const data = {
  order: { orderNumber: '1001', total: '250.50', customerEmail: 'a@b.ua', customerPhone: null },
  items: [{ productId: 7, variantId: null, name: 'Стіл', price: '125.25', quantity: 2 }],
}
const gads = (own: Partial<Gads>) => own as Gads

describe('sale of a stored order', () => {
  it('goes to the services that are switched on', () => {
    const both = OrderPurchase({ data, gads: gads({ enabled: true, conversionId: 'AW-1', conversionLabel: 'x', gaEnabled: true, gaMeasurementId: 'G-1' }) })
    expect(both?.props).toMatchObject({
      conversionId: 'AW-1', gaId: 'G-1', orderNumber: '1001', value: 250.5, items: [{ id: 7, price: 125.25, quantity: 2 }],
    })
    const ga = OrderPurchase({ data, gads: gads({ enabled: false, conversionId: 'AW-1', conversionLabel: 'x', gaEnabled: true, gaMeasurementId: 'G-1' }) })
    expect(ga?.props.conversionId).toBeUndefined()
    expect(OrderPurchase({ data, gads: gads({ enabled: false, gaEnabled: false, gaMeasurementId: 'G-1' }) })).toBeNull()
    expect(OrderPurchase({ data, gads: null })).toBeNull()
  })

  it('is counted on the page a buyer returns to from the payment', () => {
    expect(readFileSync('app/(shop)/checkout/pay/[orderNumber]/page.tsx', 'utf8')).toContain('<OrderPurchase')
    const form = readFileSync('components/shop/pay-form.tsx', 'utf8')
    expect(form.match(/\{children\}/g)).toHaveLength(1)
    expect(form.indexOf('{children}')).toBeGreaterThan(form.indexOf('if (success) {\n'))
    expect(form.indexOf('{children}')).toBeLessThan(form.indexOf('const gatewayName'))
  })
})
