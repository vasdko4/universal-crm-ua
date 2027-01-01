import { describe, it, expect, vi } from 'vitest'
import crypto from 'node:crypto'

vi.mock('@/lib/shop/queries', () => ({ getFeedProducts: async () => [] }))
vi.mock('@/lib/store-settings', () => ({ getStoreSettingsOrNull: async () => null }))
vi.mock('@/lib/seo', () => ({ getCanonicalSiteUrl: async () => 'https://shop.example' }))

import { buildTiktokItemXml } from '@/lib/shop/catalog-feed'
import { liqpayStatusFromPayment, liqpayVerifyCallback } from '@/lib/payments/clients'
import { buildIbanQrPayload } from '@/lib/payments/iban-qr'

describe('TikTok feed item', () => {
  it('renders sku_id, price and sale price', () => {
    const xml = buildTiktokItemXml(
      {
        id: '42',
        name: 'Кабель',
        slug: 'kabel',
        description: '<p>Опис</p>',
        price: 150,
        oldPrice: 200,
        currency: 'UAH',
        image: '/uploads/products/a.webp',
        images: [],
        sku: 'CB-1',
        barcode: null,
        brand: 'PowerFox',
        weight: null,
        isPreorder: false,
      },
      'https://shop.example',
      'uk',
    )
    expect(xml).toContain('<sku_id>42</sku_id>')
    expect(xml).toContain('<price>200.00 UAH</price>')
    expect(xml).toContain('<sale_price>150.00 UAH</sale_price>')
    expect(xml).toContain('<brand>PowerFox</brand>')
  })
})

describe('LiqPay', () => {
  it('maps statuses, unknown stays null', () => {
    expect(liqpayStatusFromPayment('success')).toBe('paid')
    expect(liqpayStatusFromPayment('reversed')).toBe('refunded')
    expect(liqpayStatusFromPayment('something_new')).toBeNull()
  })

  it('verifies callback signature', () => {
    const privateKey = 'sandbox_private'
    const payload = { order_id: '123', status: 'success', amount: 250, currency: 'UAH' }
    const data = Buffer.from(JSON.stringify(payload)).toString('base64')
    const signature = crypto
      .createHash('sha1')
      .update(privateKey + data + privateKey)
      .digest('base64')
    const ok = liqpayVerifyCallback(privateKey, data, signature)
    expect(ok.valid).toBe(true)
    expect(ok.status).toBe('paid')
    expect(ok.orderReference).toBe('123')
    expect(liqpayVerifyCallback(privateKey, data, 'bad').valid).toBe(false)
  })
})

describe('IBAN QR payload', () => {
  it('builds the NBU format', () => {
    const payload = buildIbanQrPayload({
      recipientName: 'ФОП Тест',
      iban: 'UA12 3456 7890',
      amount: 499.5,
      edrpou: '1234567890',
      purpose: 'Оплата замовлення №1',
    })
    const read = (link: string) => {
      expect(link.startsWith('https://bank.gov.ua/qr/')).toBe(true)
      return Buffer.from(link.slice('https://bank.gov.ua/qr/'.length), 'base64url').toString('utf8')
    }
    const lines = read(payload).split('\n')
    expect(lines[0]).toBe('BCD')
    expect(lines[3]).toBe('UCT')
    expect(lines[4]).toBe('')
    expect(lines[5]).toBe('ФОП Тест')
    expect(lines[6]).toBe('UA1234567890')
    expect(lines[7]).toBe('UAH499.50')
    expect(lines[11]).toBe('Оплата замовлення №1')
    const long = buildIbanQrPayload({ recipientName: 'Ж'.repeat(90), iban: 'UA1', amount: 1, purpose: 'Ж'.repeat(200) })
    expect(Buffer.byteLength(read(long))).toBeLessThanOrEqual(331)
  })
})
