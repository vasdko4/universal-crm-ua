import { describe, expect, it, vi } from 'vitest'

vi.mock('@/lib/seo', () => ({ getCanonicalSiteUrl: async () => 'https://shop.example.com' }))
vi.mock('@/lib/store-settings', () => ({ getStoreSettingsOrNull: async () => ({ seo: { indexingEnabled: true } }) }))

describe('robots.txt', () => {
  it('lets robots read the photos the feed and the markup point at, and nothing else of the API', async () => {
    const { default: robots } = await import('@/app/robots')
    const rules = (await robots()).rules as { allow: string[]; disallow: string[] }[]
    expect(rules[0].allow).toEqual(['/', '/api/media', '/api/photo'])
    expect(rules[0].disallow).toContain('/api/')
  })
})
