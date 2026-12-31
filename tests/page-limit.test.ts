import { beforeEach, describe, expect, it, vi } from 'vitest'

const dns = vi.hoisted(() => ({ reverse: vi.fn(), resolve4: vi.fn(), resolve6: vi.fn() }))
vi.mock('node:dns/promises', () => ({ ...dns, default: dns }))
vi.mock('@/lib/db', () => ({ pool: { query: vi.fn() } }))

import { isCountedPage, overPageLimit } from '@/lib/security/page-limit'
import { isSearchBot } from '@/lib/security/search-bot'

const GOOGLE = 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)'

describe('page limit', () => {
  it('counts storefront pages only', () => {
    for (const path of ['/', '/catalog', '/ru/product/kabel', '/category/usb']) expect(isCountedPage(path, 'GET')).toBe(true)
    for (const path of ['/admin/orders', '/api/search', '/feed/meta.xml', '/uploads/a.webp', '/sitemap.xml', '/setup'])
      expect(isCountedPage(path, 'GET')).toBe(false)
    expect(isCountedPage('/catalog', 'POST')).toBe(false)
  })

  it('stops an address over the minute limit and lets it on a minute later', () => {
    const now = 1_000_000
    for (let i = 0; i < 100; i++) expect(overPageLimit('203.0.113.1', 100, null, now)).toBe(false)
    expect(overPageLimit('203.0.113.1', 100, null, now)).toBe(true)
    expect(overPageLimit('203.0.113.2', 100, null, now)).toBe(false)
    expect(overPageLimit('203.0.113.1', 100, null, now + 60_001)).toBe(false)
  })

  it('stops a slow copier by the hour', () => {
    let refused = 0
    for (let i = 0; i < 1_500; i++) if (overPageLimit('203.0.113.3', 100, 'document', 5_000_000 + i * 2_000)) refused++
    expect(refused).toBe(300)
  })

  it('pages the browser loads in advance have their own wider limit', () => {
    for (let i = 0; i < 900; i++) expect(overPageLimit('203.0.113.4', 100, 'empty', 1)).toBe(false)
    expect(overPageLimit('203.0.113.4', 100, 'document', 1)).toBe(false)
  })
})

describe('search engine check', () => {
  beforeEach(() => vi.resetAllMocks())

  it('believes the name only when the address confirms it', async () => {
    dns.reverse.mockResolvedValue(['crawl-66-249-66-1.googlebot.com'])
    dns.resolve4.mockResolvedValue(['66.249.66.1'])
    expect(await isSearchBot('66.249.66.1', GOOGLE)).toBe(true)
    await isSearchBot('66.249.66.1', GOOGLE)
    expect(dns.reverse).toHaveBeenCalledTimes(1)
  })

  it('refuses a scraper that calls itself Googlebot', async () => {
    dns.reverse.mockResolvedValue(['1.2.3.4.bc.googleusercontent.com'])
    expect(await isSearchBot('203.0.113.9', GOOGLE)).toBe(false)
    dns.reverse.mockResolvedValue(['crawl.googlebot.com'])
    dns.resolve4.mockResolvedValue(['66.249.66.1'])
    expect(await isSearchBot('203.0.113.10', GOOGLE)).toBe(false)
    dns.reverse.mockRejectedValue(new Error('ENOTFOUND'))
    expect(await isSearchBot('203.0.113.11', GOOGLE)).toBe(false)
  })

  it('does not look an ordinary browser up', async () => {
    expect(await isSearchBot('203.0.113.12', 'Mozilla/5.0 Firefox/140.0')).toBe(false)
    expect(dns.reverse).not.toHaveBeenCalled()
  })
})
