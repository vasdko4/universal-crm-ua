import { describe, expect, it } from 'vitest'
import { combineDiscounts } from '@/lib/shop/combine-discounts'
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
