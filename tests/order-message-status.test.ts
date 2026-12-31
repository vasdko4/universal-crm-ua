import { describe, expect, it } from 'vitest'
import { buildOrderMessage } from '@/lib/order-messages'

const order = { orderNumber: '1', itemsTotal: '10', discountTotal: '0', deliveryCost: '0', total: '10', currency: 'UAH' }

describe('order status in customer messages', () => {
  it.each([
    ['pending_payment', 'uk', 'Очікує оплати'],
    ['pending_payment', 'ru', 'Ожидает оплаты'],
    ['shipped', 'ru', 'Отправлен'],
  ] as const)('%s in %s reads «%s»', (status, locale, label) => {
    const { text, html } = buildOrderMessage('status', { ...order, status } as never, [], { locale })
    expect(text).toContain(label)
    expect(text + html).not.toContain('pending_payment')
  })
})
