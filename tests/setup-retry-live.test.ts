import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { liveDatabase } from './helpers/live-db'

// A fresh install must never end up with a user but without an admin: the
// wizard would answer "already configured" to everybody.
vi.mock('next/cache', () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn(), unstable_cache: (fn: unknown) => fn }))
vi.mock('next/headers', () => ({
  headers: async () => new Headers(),
  cookies: async () => ({ get: () => undefined, set: () => {} }),
}))
vi.mock('@/lib/i18n/server', () => ({ getLocale: async () => 'uk' }))
vi.mock('@/lib/setup-token', () => ({ authorizeSetupToken: () => true, revokeSetupToken: vi.fn() }))

const live = await liveDatabase('setup_retry_test')

describe.skipIf(!live.available)('setup wizard on a live database', () => {
  let pool: typeof import('@/lib/db').pool
  const users = async () => (await pool.query('SELECT email, role FROM "user" ORDER BY email')).rows
  const input = {
    admin: { name: 'Owner', email: 'owner@gmail.com', password: 'long-password' },
    store: { name: 'Shop', description: '', novaPoshtaApiKey: '' },
    design: { templateId: 'classic' },
    seo: { metaTitle: '', metaDescription: '', googleVerification: '', indexingEnabled: true },
    installDemo: false,
  }
  const signUp = async (email: string) => {
    const { getAuth } = await import('@/lib/auth')
    return (await getAuth()).handler(
      new Request('http://localhost:3000/api/auth/sign-up/email', {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: 'http://localhost:3000' },
        body: JSON.stringify({ name: 'Guest', email, password: 'long-password' }),
      }),
    )
  }

  beforeAll(async () => {
    vi.stubEnv('BETTER_AUTH_SECRET', 'test-secret-that-is-long-enough-123')
    vi.stubEnv('BETTER_AUTH_URL', 'http://localhost:3000')
    pool = await live.create()
  }, 30_000)
  afterAll(live.drop)

  it('takes no shoppers before the shop is set up', async () => {
    expect((await signUp('guest@gmail.com')).status).toBe(403)
    expect(await users()).toEqual([])
  })

  it('can be run again after any step of it failed', async () => {
    const { runSetup } = await import('@/app/actions/setup')
    vi.spyOn(console, 'error').mockImplementation(() => {})
    await pool.query('ALTER TABLE store_settings RENAME TO store_settings_off')
    expect(await runSetup(input)).toMatchObject({ success: false })
    await pool.query('ALTER TABLE store_settings_off RENAME TO store_settings')
    expect(await users()).toEqual([])

    await pool.query(`ALTER TABLE "user" ADD CONSTRAINT no_admin CHECK (role <> 'admin')`)
    expect(await runSetup(input)).toMatchObject({ success: false })
    await pool.query(`ALTER TABLE "user" DROP CONSTRAINT no_admin`)
    expect(await users()).toEqual([])

    expect(await runSetup(input)).toEqual({ success: true })
    expect(await users()).toEqual([{ email: 'owner@gmail.com', role: 'admin' }])
    expect((await signUp('guest@gmail.com')).status).toBe(200)
  })
})
