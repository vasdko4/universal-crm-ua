import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('next/cache', () => ({ unstable_cache: (fn: unknown) => fn, revalidatePath: vi.fn(), revalidateTag: vi.fn() }))
const alerts = vi.hoisted(() => ({ securityAlert: vi.fn(async () => {}) }))
vi.mock('@/lib/security/alerts', () => alerts)

import { pool } from '@/lib/db'
import { getAuth } from '@/lib/auth'
import { DEVICE_COOKIE, FAILURES_TO_GUARD } from '@/lib/security/login-guard'

const live = process.env.TEST_DATABASE_URL ? describe : describe.skip

live('password guessing from many addresses', () => {
  const STAFF = 'login-guard-staff@example.com'
  const BUYER = 'login-guard-buyer@example.com'
  const PASSWORD = 'Right-Password-1'
  let next = 0
  // Every address in a network of its own.
  const freshIp = () => `198.18.${next++}.9`

  const signIn = async (email: string, password: string, ip: string, cookie = '') => {
    const auth = await getAuth()
    return auth.handler(
      new Request('http://localhost:3000/api/auth/sign-in/email', {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: 'http://localhost:3000', 'x-forwarded-for': ip, cookie },
        body: JSON.stringify({ email, password }),
      }),
    )
  }
  const clean = async () => {
    await pool.query(`DELETE FROM admin_logs WHERE user_email = $1`, [STAFF])
    await pool.query(`DELETE FROM "user" WHERE email = ANY($1)`, [[STAFF, BUYER]])
    await forget()
  }
  const forget = () => pool.query(`DELETE FROM rate_limits WHERE key LIKE 'login-fail%' OR key LIKE '%198.18.%' OR key LIKE '%203.0.113.%'`)

  beforeAll(async () => {
    // The app does not run without it; the CI database step does not set it.
    vi.stubEnv('BETTER_AUTH_SECRET', 'login-guard-test-secret-0123456789abcdef')
    await clean()
    const auth = await getAuth()
    for (const [email, role] of [[STAFF, 'admin'], [BUYER, 'customer']]) {
      await auth.api.signUpEmail({ body: { name: 'Test', email, password: PASSWORD } })
      await pool.query(`UPDATE "user" SET role = $1 WHERE email = $2`, [role, email])
    }
  })
  beforeEach(async () => {
    alerts.securityAlert.mockClear()
    await forget()
  })
  afterAll(async () => {
    await clean()
    vi.unstubAllEnvs()
  })

  const attack = async (email: string, times: number) => {
    for (let i = 0; i < times; i++) expect((await signIn(email, 'wrong', freshIp())).status).toBe(401)
  }
  const alertKeys = () => alerts.securityAlert.mock.calls.map((c) => String((c as unknown[])[0]).split(':')[0])

  it('closes a staff account to strangers only, and tells the owner', async () => {
    const first = await signIn(STAFF, PASSWORD, '203.0.113.5')
    expect(first.status).toBe(200)
    const device = first.headers.getSetCookie().find((c) => c.startsWith(`${DEVICE_COOKIE}=`))!.split(';')[0]
    expect(alertKeys()).toEqual([])

    await attack(STAFF, FAILURES_TO_GUARD)
    expect(alertKeys()).toEqual(['login-fail'])
    // The right password does not help from an unknown network.
    expect((await signIn(STAFF, PASSWORD, freshIp())).status).toBe(429)
    // The owner's network, and the owner's browser anywhere, still work.
    expect((await signIn(STAFF, PASSWORD, '203.0.113.77')).status).toBe(200)
    expect((await signIn(STAFF, PASSWORD, freshIp(), device)).status).toBe(200)
    expect((await signIn(STAFF, PASSWORD, freshIp(), `${DEVICE_COOKIE}=${'ab'.repeat(32)}`)).status).toBe(429)
    expect(alertKeys()).toContain('new-place')
  }, 60_000)

  it('does not let a stranger lock a shopper out', async () => {
    await attack(BUYER, FAILURES_TO_GUARD + 1)
    const res = await signIn(BUYER, PASSWORD, freshIp())
    expect(res.status).toBe(200)
    expect(res.headers.getSetCookie().join()).not.toContain(DEVICE_COOKIE)
    expect(alertKeys()).toEqual([])
  }, 60_000)

  it('answers about an unknown address as about a staff one', async () => {
    await attack('login-guard-nobody@example.com', FAILURES_TO_GUARD)
    expect((await signIn('login-guard-nobody@example.com', PASSWORD, freshIp())).status).toBe(429)
  }, 60_000)
})
