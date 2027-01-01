import type { ReactElement } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { query, settings, returned } = vi.hoisted(() => ({
  query: vi.fn(),
  settings: { value: {} as Record<string, unknown> },
  returned: { rows: [] as { id: number }[] },
}))
vi.mock('next/cache', () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn(), unstable_cache: (fn: unknown) => fn }))
vi.mock('next/headers', () => ({ headers: async () => new Headers(), cookies: async () => ({ get: () => undefined }) }))
vi.mock('@/lib/store-settings', () => ({
  STORE_SETTINGS_TAG: 'settings',
  getStoreSettingsInternal: async () => settings.value,
}))
vi.mock('@/lib/session', () => ({ assertWritePermission: async () => ({ id: 'u1', locale: 'uk' }) }))
vi.mock('@/lib/server-errors', () => ({ reportError: vi.fn() }))
vi.mock('@/lib/shop/queries', async (original) => ({
  ...(await original<typeof import('@/lib/shop/queries')>()),
  getProductSlugMap: async () => ({}),
}))
vi.mock('@/lib/db', () => ({
  pool: { query },
  db: { update: () => ({ set: () => ({ where: () => ({ returning: async () => returned.rows }) }) }) },
  dbForClient: vi.fn(),
  withDbClient: vi.fn(),
}))

const order = { id: 5, order_number: 'A-5', customer_name: 'Іван', customer_phone: '+380501112233', items_total: '100', total: '100', currency: 'UAH', status: 'new' }

describe('order alert in Telegram', () => {
  const fetchMock = vi.fn(async (..._args: unknown[]) => new Response('{}'))
  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock)
    fetchMock.mockClear()
    query.mockImplementation(async (sql: string) => ({ rows: /FROM orders WHERE id/.test(sql) ? [order] : [] }))
  })

  it('links to the domain typed without https, with a token pasted with a space', async () => {
    settings.value = {
      storeName: 'Shop',
      defaultLocale: 'uk',
      seo: { siteUrl: 'mystore.com/' },
      contact: {},
      emailSettings: { enabled: false },
      notifications: { telegramEnabled: true, telegramBotToken: '123:abc ', telegramChatId: ' 77 ' },
    }
    const { notifyNewOrder } = await import('@/lib/notifications')
    await notifyNewOrder(5)
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalled())
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, { body: string }]
    const body = JSON.parse(init.body)
    expect(url).toBe('https://api.telegram.org/bot123:abc/sendMessage')
    expect(body.chat_id).toBe('77')
    expect(body.text).toContain('"https://mystore.com/admin/orders/5"')
  })
})

describe('promotion deleted while its form is open', () => {
  it('is reported, not "saved"', async () => {
    const { updatePromotion } = await import('@/app/actions/promotions')
    const input = { name: 'Літо', type: 'discount', discountType: 'percentage', discountValue: 10, targetType: 'all', startsAt: '2026-01-01' }
    returned.rows = []
    expect(await updatePromotion(404, input as never)).toEqual({ success: false, error: 'Акцію не знайдено' })
    returned.rows = [{ id: 1 }]
    expect(await updatePromotion(1, input as never)).toEqual({ success: true })
  })
})

describe('campaign report', () => {
  it('starts a fresh spend form for other dates', async () => {
    const { AnalyticsDashboard } = await import('@/components/analytics/analytics-dashboard')
    const keyOf = (from: string, to: string) => {
      const props = { report: { from, to, rows: [] }, funnel: { stages: [] } } as never
      return (AnalyticsDashboard(props) as ReactElement).key
    }
    expect(keyOf('2026-06-01', '2026-06-30')).toBe(keyOf('2026-06-01', '2026-06-30'))
    expect(keyOf('2026-06-01', '2026-06-30')).not.toBe(keyOf('2026-07-01', '2026-07-31'))
  })
})
