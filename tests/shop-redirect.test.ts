import { describe, expect, it } from 'vitest'
import { redirectToReturnPage } from '@/lib/api/shop-redirect'

describe('coming back from a payment page', () => {
  it('keeps the shopper on the address they opened', () => {
    const to = (ref: string | null) => redirectToReturnPage(ref).headers.get('location')
    expect(to('77')).toBe('/checkout/return?orderReference=77')
    expect(to('a&b=//evil')).toBe('/checkout/return?orderReference=a%26b%3D%2F%2Fevil')
    expect(to(null)).toBe('/checkout/return')
    expect(redirectToReturnPage('77').status).toBe(303)
  })
})
