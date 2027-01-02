import { describe, it, expect, vi } from 'vitest'

vi.mock('@/lib/db', () => ({ pool: { query: vi.fn() } }))
vi.mock('@/lib/store-settings', () => ({
  getStoreSettingsInternal: vi.fn(),
}))

import { buildAdminOrderHtml, buildAdminOrderTelegramHtml } from '@/lib/notifications'

const order = {
  id: 42,
  orderNumber: 'A-1001',
  customerName: 'Іван <b>Петренко</b>',
  customerPhone: '+380 99 123 45 67',
  customerEmail: 'ivan@example.com',
  deliveryMethod: 'nova_poshta',
  deliveryCity: 'Київ',
  deliveryBranch: 'Відділення 5',
  deliveryAddress: null,
  paymentMethod: 'cod',
  paymentStatus: 'pending',
  itemsTotal: '1000',
  total: '1060',
  currency: 'UAH',
  status: 'new',
  note: null,
} as never

const items = [
  {
    id: 1,
    productId: 7,
    name: 'Кросівки <script>',
    variantLabel: '43',
    sku: 'SN-1',
    image: '/uploads/sn.jpg',
    price: '1000',
    quantity: 1,
    total: '1000',
  },
] as never

describe('buildAdminOrderHtml', () => {
  it('renders a rich admin alert with escaped customer data', () => {
    const html = buildAdminOrderHtml(order, items, 'https://shop.test', { 7: 'krosivky' })
    expect(html).toContain('Нове замовлення №A-1001')
    expect(html).toContain('Іван &lt;b&gt;Петренко&lt;/b&gt;')
    expect(html).not.toContain('<b>Петренко</b>')
    expect(html).toContain('Кросівки &lt;script&gt;')
    expect(html).not.toContain('Кросівки <script>')
    expect(html).toContain('https://shop.test/product/krosivky')
    expect(html).toContain('https://shop.test/admin/orders/42')
    expect(html).toContain('1 060 ₴')
    expect(html).toContain('⏳ Не оплачено')
    // hidden preheader for the inbox preview
    expect(html).toContain('display:none')
    expect(html).toContain('A-1001')
  })

  it('omits optional rows when data is missing', () => {
    const minimal = buildAdminOrderHtml(
      { ...order, customerEmail: null, deliveryMethod: null, deliveryCity: null, deliveryBranch: null, note: null } as never,
      [],
      '',
    )
    expect(minimal).not.toContain('mailto:')
    expect(minimal).not.toContain('Доставка')
    expect(minimal).toContain('Нове замовлення №A-1001')
  })
})

describe('admin alert totals and links', () => {
  const build = [buildAdminOrderHtml, buildAdminOrderTelegramHtml]

  it('shows the discount with its code, and only when there is one', () => {
    const discounted = { ...(order as object), discountTotal: '150', promoCode: 'A<B' } as never
    for (const f of build) {
      expect(f(discounted, items, '')).toContain('Знижка (A&lt;B)')
      expect(f(discounted, items, '')).toContain('−150 ₴')
      expect(f(order, items, '')).not.toContain('Знижка')
    }
  })

  it('shows what the delivery adds to the total', () => {
    for (const f of build) {
      const after = f({ ...(order as object), deliveryCost: '60.00' } as never, items, '').split('Вартість доставки')[1]
      // Nothing but the price stands between the name of the line and the total.
      expect(after.split('Разом')[0]).toMatch(/[ >]60 ₴/)
      expect(f({ ...(order as object), deliveryCost: '0.00' } as never, items, '')).not.toContain('Вартість доставки')
    }
  })

  it('does not link a deleted product', () => {
    for (const f of build) {
      expect(f(order, items, 'https://shop.test', { 7: 'krosivky' })).toContain('/product/krosivky')
      expect(f(order, items, 'https://shop.test', {})).not.toContain('/product/')
    }
  })
})

describe('buildAdminOrderTelegramHtml', () => {
  it('fits a big order into one Telegram message', () => {
    const many = Array.from({ length: 90 }, () => ({ ...(items as object[])[0], name: 'Н'.repeat(200) })) as never
    const html = buildAdminOrderTelegramHtml({ ...(order as object), note: 'к'.repeat(3000) } as never, many, 'https://shop.test')
    expect(html.length).toBeLessThan(4096)
    expect(html).toMatch(/… та ще \d+/)
    expect(html).toContain('Товари (90)')
    expect(buildAdminOrderTelegramHtml(order, items, '')).not.toContain('та ще')
  })
})

describe('buildOrderMessage', () => {
  it('explains the total with the discount, and only when there is one', async () => {
    const { buildOrderMessage } = await import('@/lib/order-messages')
    const mail = (discountTotal: string) =>
      buildOrderMessage('confirmation', { ...(order as object), discountTotal } as never, items, { locale: 'uk' })
    expect(mail('150').text).toContain('Знижка: −150 ₴')
    expect(mail('150').html).toContain('−150 ₴')
    expect(mail('0').html + mail('0').text).not.toContain('Знижка')
  })
})
