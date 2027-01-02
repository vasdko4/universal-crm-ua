import { afterEach, describe, expect, it, vi } from 'vitest'
import { secureCookies } from '@/lib/secure-cookies'

describe('secure cookies', () => {
  afterEach(() => vi.unstubAllEnvs())
  it('follows the address of the shop, not the build', () => {
    vi.stubEnv('NODE_ENV', 'production')
    vi.stubEnv('VERCEL', '')
    vi.stubEnv('BETTER_AUTH_URL', 'http://203.0.113.5')
    expect(secureCookies()).toBe(false)
    vi.stubEnv('BETTER_AUTH_URL', 'https://shop.example.com')
    expect(secureCookies()).toBe(true)
  })
})
