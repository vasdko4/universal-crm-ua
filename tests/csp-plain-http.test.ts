import { afterEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'

vi.mock('@/lib/net/storage-origin', () => ({ storageImageOrigin: async () => '' }))

import { proxy } from '@/proxy'

afterEach(() => vi.unstubAllEnvs())

const csp = async (siteUrl: string) => {
  vi.stubEnv('BETTER_AUTH_URL', siteUrl)
  const res = await proxy(new NextRequest('http://shop.test/catalog'))
  return res.headers.get('Content-Security-Policy') ?? ''
}

// vps-install.sh without DOMAIN serves the shop on http://<server IP>: there is
// no https to upgrade to, and the browser would load no script at all.
describe('upgrade-insecure-requests', () => {
  it('is not sent by a shop without https', async () => {
    const policy = await csp('http://203.0.113.5')
    expect(policy).toContain("script-src 'self'")
    expect(policy).not.toContain('upgrade-insecure-requests')
  })

  it('stays on for a shop with https', async () => {
    expect(await csp('https://shop.test')).toContain('upgrade-insecure-requests')
  })
})
