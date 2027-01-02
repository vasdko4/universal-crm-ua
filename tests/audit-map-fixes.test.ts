import { describe, expect, it } from 'vitest'
import { combineDiscounts } from '@/lib/shop/combine-discounts'
import { withFreshPrices, type CartItem } from '@/lib/shop/cart-context'
import { buildInternetDocumentPayload, parcelBoxCm } from '@/lib/delivery/ttn'
import { parseRequisitesBody, publicRequisitesFromConfig, formatRequisitesPreview } from '@/lib/payments/public-requisites'

const pct = (discount: number, noStacking = false) => ({ discount, discountType: 'percentage' as const, noStacking })
const fixed = (discount: number) => ({ discount, discountType: 'fixed' as const, noStacking: false })

describe('combineDiscounts', () => {
  it('applies the code to what the promotion left', () => {
    expect(combineDiscounts(1000, pct(500), pct(500))).toEqual({ manual: 250, auto: 500, total: 750 })
    expect(combineDiscounts(1000, fixed(300), pct(900))).toEqual({ manual: 100, auto: 900, total: 1000 })
  })
  it('reports a code with nothing left to reduce as not used', () => {
    expect(combineDiscounts(100, pct(10), fixed(100))).toEqual({ manual: 0, auto: 100, total: 100 })
  })
  it('takes only the larger one when either forbids combining', () => {
    expect(combineDiscounts(1000, pct(100, true), pct(200))).toEqual({ manual: 0, auto: 200, total: 200 })
    expect(combineDiscounts(1000, pct(200), pct(200, true))).toEqual({ manual: 200, auto: 0, total: 200 })
  })
  it('leaves a single discount alone', () => {
    expect(combineDiscounts(1000, pct(100), null)).toEqual({ manual: 100, auto: 0, total: 100 })
    expect(combineDiscounts(1000, null, null).total).toBe(0)
  })
})

describe('requisites shown to the shopper', () => {
  const saved = { recipientName: 'ФОП', edrpou: '123', iban: 'UA1', cardNumber: '4444', cardHolder: 'I I' }
  it('shows only the chosen kind of account', () => {
    expect(publicRequisitesFromConfig({ ...saved, mode: 'card' })).toEqual({ cardNumber: '4444', cardHolder: 'I I' })
    expect(publicRequisitesFromConfig({ ...saved, mode: 'requisites' })).toEqual({ recipientName: 'ФОП', edrpou: '123', iban: 'UA1' })
  })
  it('reads the account back from the order note', () => {
    const text = formatRequisitesPreview({ ...saved, mode: 'requisites' } as never, { amount: 5, locale: 'ru', orderNumber: '1' })
    expect(text).not.toContain('4444')
    expect(parseRequisitesBody(text)).toEqual({ recipientName: 'ФОП', edrpou: '123', iban: 'UA1' })
  })
})

describe('cart lines after the stock changed', () => {
  const line = { key: '1::', id: 1, name: 'A', price: 10, image: null, quantity: 2, maxQuantity: 5 } as CartItem
  it('marks what can no longer be bought and clears the mark when it is back', () => {
    const [gone] = withFreshPrices([line], [])
    expect(gone.unavailable).toBe(true)
    expect(withFreshPrices([line], [{ id: 1, variantId: null, price: 10, maxQuantity: 0 }])[0].unavailable).toBe(true)
    expect(withFreshPrices([line], [{ id: 1, variantId: null, name: 'Стол', price: 10, maxQuantity: 5 }])[0].name).toBe('Стол')
    expect(withFreshPrices([gone], [{ id: 1, variantId: null, price: 10, maxQuantity: 5 }])[0].unavailable).toBeUndefined()
  })
})

describe('parcel for a locker', () => {
  it('stacks the items by their smallest side', () => {
    expect(parcelBoxCm([{ width: 10, length: 30, height: 5, quantity: 2 }, { width: 20, length: 20, height: 3.5, quantity: 1 }])).toEqual({
      width: 20, length: 30, height: 14,
    })
    expect(parcelBoxCm([{ width: 10, length: null, height: 5, quantity: 1 }])).toBeNull()
  })
  it('sends the size and who pays', () => {
    const props = buildInternetDocumentPayload({
      sender: { cityRef: 'c', senderRef: 's', senderAddressRef: 'a', contactSenderRef: 'p', phone: '0670000000' },
      recipient: { name: 'I', phone: '0670000000', cityName: 'Київ', warehouseRef: 'w' },
      cargo: { description: '', cost: 1, weightKg: 1, seats: 1, box: { width: 1, length: 2, height: 3 } },
      payerType: 'Recipient',
    })
    expect(props.PayerType).toBe('Recipient')
    expect(props.OptionsSeat).toEqual([{ volumetricWidth: '1', volumetricLength: '2', volumetricHeight: '3', weight: '1' }])
  })
})
