import { describe, it, expect, vi } from 'vitest'

// lib/checkbox.ts reads settings through lib/store-settings (DB pool) —
// the pure payload builder under test does not, so stub the modules out.
vi.mock('@/lib/store-settings', () => ({
  getStoreSettingsInternal: async () => ({ checkbox: {} }),
}))
vi.mock('@/lib/db', () => ({ pool: { query: async () => ({ rows: [] }) } }))

import { buildReceiptPayload, checkboxApiBase, isCheckboxConfigured } from '@/lib/checkbox'
import type { CheckboxSettings } from '@/lib/store-settings-normalize'

const settings: CheckboxSettings = {
  enabled: true,
  testMode: false,
  licenseKey: 'license',
  pinCode: '1234',
  autoOpenShift: true,
  paymentLabel: 'Інтернет еквайринг',
}

describe('Checkbox receipt payload', () => {
  it('converts prices to kopiyky and quantities to thousandths', () => {
    const payload = buildReceiptPayload({
      receiptId: 'uuid-1',
      items: [{ name: 'Кабель', sku: 'CB-1', price: 199.5, quantity: 2 }],
      discountTotal: 0,
      deliveryCost: 0,
      total: 399,
      paymentType: 'CASHLESS',
      paymentLabel: 'Інтернет еквайринг',
    })
    expect(payload.goods[0].good).toEqual({ code: 'CB-1', name: 'Кабель', price: 19950 })
    expect(payload.goods[0].quantity).toBe(2000)
    expect(payload.payments[0]).toEqual({ type: 'CASHLESS', value: 39900, label: 'Інтернет еквайринг' })
    expect(payload.delivery).toBeUndefined()
  })

  it('adds delivery as a good line and discount on the first good', () => {
    const payload = buildReceiptPayload({
      receiptId: 'uuid-2',
      items: [{ name: 'Товар', sku: null, price: 1000, quantity: 1 }],
      discountTotal: 100,
      deliveryCost: 80,
      total: 980,
      paymentType: 'CASH',
      email: 'buyer@example.com',
    })
    expect(payload.goods).toHaveLength(2)
    expect(payload.goods[1].good).toEqual({ code: 'delivery', name: 'Доставка', price: 8000 })
    expect(payload.goods[0].discounts).toEqual([{ type: 'DISCOUNT', mode: 'VALUE', value: 10000 }])
    expect(payload.payments[0]).toEqual({ type: 'CASH', value: 98000 })
    expect(payload.delivery).toEqual({ email: 'buyer@example.com' })
  })

  it('shares a discount that is bigger than the first good', () => {
    const parts = (discountTotal: number, prices = [30, 500, 0.05]) =>
      buildReceiptPayload({
        receiptId: 'uuid-4',
        items: prices.map((price) => ({ name: 'Товар', sku: null, price, quantity: 1 })),
        discountTotal,
        deliveryCost: 0,
        total: prices.reduce((a, b) => a + b, 0) - discountTotal,
        paymentType: 'CASH',
      }).goods.map((g) => g.discounts?.[0].value ?? 0)
    for (const d of [30, 53, 100.01, 529.99, 530.05]) {
      const got = parts(d)
      expect(got.reduce((a, b) => a + b, 0)).toBe(Math.round(d * 100))
      expect(got.every((v, i) => v <= [3000, 50000, 5][i])).toBe(true)
    }
    expect(parts(20)).toEqual([2000, 0, 0])
  })

  it('sends the phone in the only format Checkbox accepts, or not at all', () => {
    const phone = (value: string) =>
      buildReceiptPayload({
        receiptId: 'uuid-3',
        items: [{ name: 'Товар', sku: null, price: 10, quantity: 1 }],
        discountTotal: 0,
        deliveryCost: 0,
        total: 10,
        paymentType: 'CASH',
        phone: value,
      }).delivery?.phone
    expect(phone('+380 50 123 45 67')).toBe('+380501234567')
    expect(phone('050 123-45-67')).toBe('+380501234567')
    expect(phone('+48 501 234 5678')).toBeUndefined()
  })

  it('picks the API base by test mode and requires both secrets', () => {
    expect(checkboxApiBase(settings)).toBe('https://api.checkbox.ua/api/v1')
    expect(checkboxApiBase({ ...settings, testMode: true })).toBe('https://api.checkbox.in.ua/api/v1')
    expect(isCheckboxConfigured(settings)).toBe(true)
    expect(isCheckboxConfigured({ ...settings, pinCode: ' ' })).toBe(false)
  })
})
