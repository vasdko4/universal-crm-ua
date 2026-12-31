import { describe, expect, it } from 'vitest'
import { socialHrefs, telegramHref, viberHref, whatsappHref } from '@/lib/shop/contact-links'
import { carrierTrackingUrl, isNovaPoshtaOrder } from '@/lib/delivery/ttn'

describe('contact widget links', () => {
  it('opens the chat for a number typed in the local form', () => {
    expect(whatsappHref('067 123 45 67')).toBe('https://wa.me/380671234567')
    expect(viberHref('0671234567')).toBe('viber://chat?number=%2B380671234567')
    expect(telegramHref('+380 67 123 45 67')).toBe('https://t.me/+380671234567')
  })

  it('keeps a foreign number', () => {
    expect(whatsappHref('+48 123 456 789')).toBe('https://wa.me/48123456789')
  })

  it('accepts a name, a link and a link without https', () => {
    expect(telegramHref('@my_shop')).toBe('https://t.me/my_shop')
    expect(telegramHref('t.me/my_shop')).toBe('https://t.me/my_shop')
    expect(telegramHref('https://t.me/my_shop')).toBe('https://t.me/my_shop')
    expect(whatsappHref('https://wa.me/380671234567')).toBe('https://wa.me/380671234567')
    expect(whatsappHref('wa.me/380671234567')).toBe('https://wa.me/380671234567')
    expect(viberHref('viber://pa?chatURI=shop')).toBe('viber://pa?chatURI=shop')
  })

  it('never lets a script through', () => {
    expect(telegramHref('javascript:alert(1)')).toMatch(/^https:\/\/t\.me\//)
    expect(viberHref('javascript:alert(1)')).toMatch(/^viber:\/\//)
  })
})

describe('social links in the footer', () => {
  const on = (url: string) => ({ url, enabled: true })

  it('turns a name or a link without https into a working link', () => {
    expect(
      socialHrefs({ instagram: on('@my.shop'), telegram: on(' t.me/my_shop '), viber: on('0671234567'), tiktok: on('my_shop') }),
    ).toEqual({
      instagram: 'https://www.instagram.com/my.shop',
      telegram: 'https://t.me/my_shop',
      viber: 'viber://chat?number=%2B380671234567',
      tiktok: 'https://www.tiktok.com/@my_shop',
    })
    expect(socialHrefs({ instagram: on('instagram.com/shop'), tiktok: on('www.tiktok.com/@shop') })).toEqual({
      instagram: 'https://instagram.com/shop',
      tiktok: 'https://www.tiktok.com/@shop',
    })
    expect(socialHrefs({ instagram: on('https://instagram.com/shop') }).instagram).toBe('https://instagram.com/shop')
  })

  it('skips blank and switched off networks', () => {
    expect(socialHrefs({ instagram: on('  '), tiktok: { url: '@shop', enabled: false } })).toEqual({})
    expect(socialHrefs(undefined)).toEqual({})
  })
})

describe('waybill by delivery method', () => {
  it('sends each parcel to its own carrier', () => {
    expect(new URL(carrierTrackingUrl('nova_poshta', '2045')!).host).toBe('novaposhta.ua')
    expect(new URL(carrierTrackingUrl('ukrposhta', '0500')!).host).toBe('track.ukrposhta.ua')
    expect(carrierTrackingUrl('courier', '1')).toBeNull()
    expect(carrierTrackingUrl(null, '1')).toBeNull()
  })

  it('prints Nova Poshta labels only', () => {
    expect(isNovaPoshtaOrder('nova_poshta')).toBe(true)
    expect(isNovaPoshtaOrder(null)).toBe(true)
    expect(isNovaPoshtaOrder('ukrposhta')).toBe(false)
  })
})
