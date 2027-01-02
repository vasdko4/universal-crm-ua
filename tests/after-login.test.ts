import { describe, expect, it } from 'vitest'
import { afterLoginPath, googleLoginFailed } from '@/lib/shop/after-login'

describe('after sign-in', () => {
  it('returns to the page that asked for it, and only inside the shop', () => {
    expect(afterLoginPath('/account/login', '?redirect=%2Faccount%2Ffavorites', 'uk')).toBe('/account/favorites')
    expect(afterLoginPath('/ru/account/login', '', 'ru')).toBe('/ru/account')
    expect(afterLoginPath('/account/login', '?redirect=https%3A%2F%2Fevil.example', 'uk')).toBe('/account')
    expect(afterLoginPath('/catalog', '?redirect=%2Fcart', 'uk')).toBe('/account')
  })
  it('keeps a buyer at the checkout', () => {
    expect(afterLoginPath('/checkout', '', 'uk')).toBe('/checkout')
    expect(afterLoginPath('/ru/checkout', '', 'ru')).toBe('/ru/checkout')
  })
  it('knows a refused Google sign-in', () => {
    expect(googleLoginFailed('/ru/account/login', '?error=google&error=access_denied')).toBe(true)
    expect(googleLoginFailed('/catalog', '?error=google')).toBe(false)
  })
})
