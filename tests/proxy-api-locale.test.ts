import { describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'

vi.mock('@/lib/net/storage-origin', () => ({ storageImageOrigin: async () => null }))

import { proxy } from '@/proxy'

async function forwardedLocale(path: string, headers: Record<string, string> = {}) {
  const res = await proxy(new NextRequest(`http://shop.test${path}`, { headers }))
  return res.headers.get('x-middleware-request-x-locale')
}

describe('language passed on to the API', () => {
  it('is the one the client asked for', async () => {
    expect(await forwardedLocale('/api/v1/orders')).toBe('uk')
    expect(await forwardedLocale('/api/v1/orders', { 'x-locale': 'ru' })).toBe('ru')
    expect(await forwardedLocale('/api/v1/orders?locale=ru')).toBe('ru')
    expect(await forwardedLocale('/api/track', { referer: 'http://shop.test/ru/cart' })).toBe('ru')
  })

  it('a page keeps the language of its URL', async () => {
    expect(await forwardedLocale('/catalog', { 'x-locale': 'ru' })).toBe('uk')
    expect(await forwardedLocale('/ru/catalog', { 'x-locale': 'uk' })).toBe('ru')
  })
})
