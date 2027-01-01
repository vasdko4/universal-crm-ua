import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { liveDatabase } from './helpers/live-db'

const mails: string[] = []
vi.mock('next/cache', () => ({
  unstable_cache: (fn: unknown) => fn,
  revalidateTag: vi.fn(),
  revalidatePath: vi.fn(),
}))
vi.mock('@/lib/mailer', () => ({ sendMail: vi.fn(async (m: { text: string }) => void mails.push(m.text)) }))
vi.mock('@/lib/server-errors', () => ({ reportError: vi.fn(async () => {}) }))

const live = await liveDatabase('auth_otp')
const ORIGIN = 'http://shop.test'
const EMAIL = 'buyer@gmail.com'

describe.skipIf(!live.available)('codes by e-mail', () => {
  let pool: typeof import('@/lib/db').pool
  let auth: Awaited<ReturnType<typeof import('@/lib/auth').getAuth>>

  const post = (path: string, body: object) =>
    auth.handler(
      new Request(`${ORIGIN}/api/auth${path}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: ORIGIN },
        body: JSON.stringify(body),
      }),
    )
  const sessions = async () => (await pool.query('SELECT count(*)::int AS n FROM session')).rows[0].n

  beforeAll(async () => {
    vi.stubEnv('BETTER_AUTH_URL', ORIGIN)
    vi.stubEnv('BETTER_AUTH_SECRET', 'test-secret-test-secret-test-secret')
    pool = await live.create()
    auth = await (await import('@/lib/auth')).getAuth()
  }, 30_000)

  afterAll(() => live.drop())

  beforeEach(async () => {
    mails.length = 0
    await pool.query('DELETE FROM session')
    await pool.query('DELETE FROM account')
    await pool.query('DELETE FROM "user"')
    await pool.query('DELETE FROM verification')
    // Sign-up opens only when the shop has an owner.
    await pool.query(`INSERT INTO "user" (id, name, email, "emailVerified", role) VALUES ('owner', 'Owner', 'owner@example.com', true, 'admin')`)
    expect((await post('/sign-up/email', { name: 'Buyer', email: EMAIL, password: 'old-password' })).status).toBe(200)
  })

  it('a new password set with a code signs out everyone who knew the old one', async () => {
    expect(await sessions()).toBe(1)
    expect((await post('/forget-password/email-otp', { email: EMAIL })).status).toBe(200)
    const otp = /\b\d{6}\b/.exec(mails[0])?.[0]
    const res = await post('/email-otp/reset-password', { email: EMAIL, otp, password: 'new-password' })
    expect(res.status).toBe(200)
    expect(await sessions()).toBe(0)
    expect((await post('/sign-in/email', { email: EMAIL, password: 'new-password' })).status).toBe(200)
  })

  it('a code nobody was sent does not open a session', async () => {
    await pool.query('DELETE FROM session')
    await post('/email-otp/send-verification-otp', { email: EMAIL, type: 'sign-in' })
    expect(mails).toEqual([])
    // What an attacker has to guess; the shop itself never offers this sign-in.
    const { rows } = await pool.query(`SELECT value FROM verification WHERE identifier LIKE 'sign-in-otp-%'`)
    const otp = String(rows[0]?.value ?? '000000').split(':')[0]
    expect((await post('/sign-in/email-otp', { email: EMAIL, otp })).status).toBe(404)
    expect(await sessions()).toBe(0)
  })
})
