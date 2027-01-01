import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { setCookie, query } = vi.hoisted(() => ({ setCookie: vi.fn(), query: vi.fn() }))
vi.mock('next/headers', () => ({ cookies: async () => ({ set: setCookie }), headers: async () => new Headers() }))
vi.mock('@/lib/db', () => ({ pool: { query } }))
vi.mock('@/lib/auth', () => ({ getAuth: vi.fn() }))
vi.mock('@/lib/audit-log', () => ({ auditBy: vi.fn() }))
vi.mock('@/lib/store-settings', () => ({ getStoreSettingsInternal: vi.fn() }))
vi.mock('@/lib/api/rate-limit', () => ({ isRateLimited: async () => false }))
vi.mock('@/lib/session', () => ({
  getAdminUser: async () => ({ id: 'owner', email: 'o@shop.test', permissions: ['*'] }),
  getStaffSessionId: async () => 'session-1',
}))

import { confirmStaffTwoFactor } from '@/app/actions/staff-2fa'
import { generateTotpSecret, totpAt } from '@/lib/staff-2fa'

beforeEach(() => {
  setCookie.mockClear()
  vi.stubEnv('NODE_ENV', 'production')
  vi.stubEnv('BETTER_AUTH_SECRET', 'test-secret-test-secret-test-secret')
})
afterEach(() => vi.unstubAllEnvs())

// A browser drops a secure cookie on http://<server IP>, and the owner who has
// just switched 2FA on could not enter the admin any more.
describe('the "code entered" cookie', () => {
  it.each([
    ['http://203.0.113.5', false],
    ['https://shop.test', true],
  ])('on %s has secure = %s', async (siteUrl, secure) => {
    vi.stubEnv('BETTER_AUTH_URL', siteUrl)
    const secret = generateTotpSecret()
    query.mockResolvedValue({ rows: [{ two_factor_pending_secret: secret }], rowCount: 1 })
    expect((await confirmStaffTwoFactor(totpAt(secret, Date.now() / 1000))).ok).toBe(true)
    expect(setCookie.mock.calls[0][2]).toMatchObject({ secure, httpOnly: true })
  })
})
