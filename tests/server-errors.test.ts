import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

vi.mock('@/lib/store-settings', () => ({
  getStoreSettingsInternal: vi.fn(),
}))

import { getStoreSettingsInternal } from '@/lib/store-settings'
import { reportError } from '@/lib/server-errors'

const mockedSettings = vi.mocked(getStoreSettingsInternal)

describe('reportError', () => {
  let errSpy: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    errSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true }))
    mockedSettings.mockReset()
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('writes a structured, PII-safe console.error line and never throws', async () => {
    await expect(
      reportError('test.tag', new Error('failed for alice@example.com, +1 555 123 4567'), {
        context: { gateway: 'way_for_pay', status: 502 },
      }),
    ).resolves.toBeUndefined()
    expect(errSpy).toHaveBeenCalledTimes(1)
    const line = JSON.parse(String(errSpy.mock.calls[0][0]))
    expect(line).toEqual({
      level: 'error',
      tag: 'test.tag',
      errorType: 'Error',
      gateway: 'way_for_pay',
      status: 502,
    })
  })

  it('names the error class and machine code, never the message', async () => {
    const pg = Object.assign(new Error('Key (email)=(private@example.com) exists'), { name: 'error', code: '23505' })
    await reportError('test.tag', new TypeError('fetch failed private', { cause: { code: 'ECONNREFUSED' } }))
    await reportError('test.tag', new Error('Failed query private', { cause: pg }))
    await reportError('test.tag', Object.assign(new Error('x'), { name: 'a@b.c', code: 'private value' }))
    const types = errSpy.mock.calls.map((c) => JSON.parse(String(c[0])).errorType)
    expect(types).toEqual(['TypeError ECONNREFUSED', 'Error 23505', 'Error'])
  })

  it('handles non-Error values without logging their contents', async () => {
    await reportError('test.tag', 'private@example.com')
    const line = JSON.parse(String(errSpy.mock.calls[0][0]))
    expect(line.errorType).toBe('string')
    expect(JSON.stringify(line)).not.toContain('private@example.com')
  })

  it('does not touch Telegram or settings without alertAdmin', async () => {
    await reportError('test.tag', new Error('x'))
    expect(fetch).not.toHaveBeenCalled()
    expect(mockedSettings).not.toHaveBeenCalled()
  })

  it('pings the admin Telegram chat when alertAdmin and Telegram are configured', async () => {
    mockedSettings.mockResolvedValue({
      notifications: {
        telegramEnabled: true,
        telegramBotToken: 'tok',
        telegramChatId: 'chat',
      },
    } as never)
    await reportError('cron.delivery-sync', new Error('private@example.com'), {
      alertAdmin: true,
    })
    expect(fetch).toHaveBeenCalledTimes(1)
    const [url, init] = (fetch as ReturnType<typeof vi.fn>).mock.calls[0] as [string, RequestInit]
    expect(url).toBe('https://api.telegram.org/bottok/sendMessage')
    const body = JSON.parse(String(init.body))
    expect(body.chat_id).toBe('chat')
    expect(body.text).toContain('cron.delivery-sync')
    expect(body.text).not.toContain('private@example.com')
  })

  it('names the order in the Telegram alert when the context has one', async () => {
    mockedSettings.mockResolvedValue({
      notifications: { telegramEnabled: true, telegramBotToken: 'tok', telegramChatId: 'chat' },
    } as never)
    await reportError('payments.paid-after-cancel', new Error('x'), { alertAdmin: true, context: { orderId: 42 } })
    const [, init] = (fetch as ReturnType<typeof vi.fn>).mock.calls[0] as [string, RequestInit]
    expect(JSON.parse(String(init.body)).text).toContain('/admin/orders/42')
  })

  it('escapes the tag in the Telegram alert', async () => {
    mockedSettings.mockResolvedValue({
      notifications: {
        telegramEnabled: true,
        telegramBotToken: 'tok',
        telegramChatId: 'chat',
      },
    } as never)
    await reportError('<b>private@example.com</b>', new Error('failure'), { alertAdmin: true })
    const [, init] = (fetch as ReturnType<typeof vi.fn>).mock.calls[0] as [string, RequestInit]
    const body = JSON.parse(String(init.body))
    expect(body.text).toContain('server.error')
    expect(body.text).not.toContain('private@example.com')
  })

  it('skips Telegram when not configured and never throws', async () => {
    mockedSettings.mockResolvedValue({ notifications: {} } as never)
    await expect(reportError('x', new Error('y'), { alertAdmin: true })).resolves.toBeUndefined()
    expect(fetch).not.toHaveBeenCalled()
  })

  it('never throws even when the settings lookup fails', async () => {
    mockedSettings.mockRejectedValue(new Error('db down'))
    await expect(reportError('x', new Error('y'), { alertAdmin: true })).resolves.toBeUndefined()
  })

  it('never throws when console.error itself fails', async () => {
    errSpy.mockImplementation(() => {
      throw new Error('logging unavailable')
    })
    await expect(reportError('x', new Error('y'))).resolves.toBeUndefined()
  })
})
