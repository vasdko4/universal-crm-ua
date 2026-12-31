import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { Client } from 'pg'
import { NextRequest } from 'next/server'

// 2FA, receipt retry, retention and the staff journal on a real Postgres.
// Same convention as settle-payment-live.test.ts: skipped without a server,
// runs in a throwaway database.
const ADMIN_URL = process.env.TEST_DATABASE_URL ?? 'postgresql://postgres:postgres@localhost:5432/postgres'
const DB_NAME = `audit_hardening_${process.pid}_${Date.now()}`

const { auth, jar, after, report, fiscalize, settings, ctx } = vi.hoisted(() => ({
  auth: { value: null as unknown },
  jar: new Map<string, string>(),
  after: vi.fn(),
  report: vi.fn(async () => {}),
  fiscalize: vi.fn(),
  settings: { storeName: 'Shop', checkbox: { enabled: true } } as Record<string, unknown>,
  ctx: { ip: '203.0.113.7' },
}))

vi.mock('next/cache', () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn(), unstable_cache: (f: unknown) => f }))
vi.mock('next/navigation', () => ({
  redirect: (to: string) => {
    throw new Error(`redirect ${to}`)
  },
}))
vi.mock('next/headers', () => ({
  headers: async () => new Headers({ 'user-agent': 'UA', 'x-pathname': '/admin/orders' }),
  cookies: async () => ({
    get: (k: string) => (jar.has(k) ? { value: jar.get(k) } : undefined),
    set: (k: string, v: string) => jar.set(k, v),
    delete: (k: string) => jar.delete(k),
  }),
}))
vi.mock('next/server', async (original) => ({ ...(await original<object>()), after }))
vi.mock('@/lib/auth', () => ({ getAuth: async () => ({ api: { getSession: async () => auth.value } }) }))
vi.mock('@/lib/api/rate-limit', () => ({
  isRateLimited: async () => false,
  clientIp: () => ctx.ip,
  clientIpFromHeaders: () => ctx.ip,
}))
vi.mock('@/lib/server-errors', () => ({ reportError: report }))
vi.mock('@/lib/store-settings', () => ({
  STORE_SETTINGS_TAG: 'settings',
  getStoreSettingsInternal: async () => settings,
}))
vi.mock('@/lib/checkbox', () => ({ fiscalizeOrder: fiscalize, isCheckboxConfigured: () => true }))

async function onServer(sql: string) {
  const client = new Client({ connectionString: ADMIN_URL, connectionTimeoutMillis: 2000 })
  await client.connect()
  try {
    await client.query(sql)
  } finally {
    await client.end()
  }
}
const available = await onServer('SELECT 1').then(
  () => true,
  () => false,
)

describe.skipIf(!available)('audit hardening on a live database', () => {
  let pool: typeof import('@/lib/db').pool
  const one = async (sql: string, args: unknown[] = []) => (await pool.query(sql, args)).rows[0]

  function login(role: string, ip = ctx.ip) {
    auth.value = {
      user: { id: 'u1', name: 'Олена', email: 'o@example.com', role, is_active: true },
      session: { id: 's1', ipAddress: ip, userAgent: 'UA', createdAt: new Date() },
    }
  }

  beforeAll(async () => {
    await onServer(`CREATE DATABASE ${DB_NAME}`)
    const url = new URL(ADMIN_URL)
    url.pathname = `/${DB_NAME}`
    vi.stubEnv('DATABASE_URL', url.toString())
    vi.stubEnv('BETTER_AUTH_SECRET', 'test-secret-test-secret-test-secret')
    vi.stubEnv('CRON_SECRET', 'cron-secret-cron-secret-cron-secret')
    ;({ pool } = await import('@/lib/db'))
    for (const file of ['db/schema.sql', 'db/migrate.sql']) {
      await pool.query(readFileSync(resolve(import.meta.dirname, '..', file), 'utf8'))
    }
    await pool.query(`INSERT INTO roles (code, name, permissions) VALUES ('owner_t', 'Owner', '["*"]')`)
    await pool.query(`INSERT INTO "user" (id, name, email, role) VALUES ('u1', 'Олена', 'o@example.com', 'owner_t')`)
  }, 30_000)

  afterAll(async () => {
    await new Promise((r) => setTimeout(r, 200)) // fire-and-forget journal writes
    await pool?.end()
    await onServer(`DROP DATABASE IF EXISTS ${DB_NAME} WITH (FORCE)`)
    vi.unstubAllEnvs()
  })

  beforeEach(async () => {
    vi.clearAllMocks()
    jar.clear()
    login('owner_t')
    await pool.query(`DELETE FROM session`)
    await pool.query(
      `INSERT INTO session (id, "userId", token, "expiresAt") VALUES ('s1', 'u1', 't1', NOW() + INTERVAL '1 day')`,
    )
  })

  describe('2FA', () => {
    let secret = ''
    let codes: string[] = []
    let tick = 0
    /** A fresh, never used code: each call moves the clock one step on. */
    async function nextCode() {
      const { totpAt } = await import('@/lib/staff-2fa')
      vi.setSystemTime(Date.now() + 60_000 * ++tick)
      return totpAt(secret, Math.floor(Date.now() / 1000))
    }
    beforeAll(() => {
      vi.useFakeTimers({ toFake: ['Date'] })
    })
    afterAll(() => {
      vi.useRealTimers()
    })

    beforeEach(async () => {
      const a = await import('@/app/actions/staff-2fa')
      await pool.query(`UPDATE "user" SET two_factor_enabled = false, two_factor_secret = NULL WHERE id = 'u1'`)
      const begun = await a.beginStaffTwoFactor()
      if (!begun.ok) throw new Error(begun.error)
      secret = begun.secret
      const done = await a.confirmStaffTwoFactor(await nextCode())
      expect(done.ok).toBe(true)
      codes = done.recoveryCodes ?? []
      jar.clear()
    })

    it('accepts a code once, also under parallel requests', async () => {
      const { verifyStaffTwoFactorLogin } = await import('@/app/actions/staff-2fa')
      const code = await nextCode()
      const results = await Promise.all([1, 2, 3].map(() => verifyStaffTwoFactorLogin(code)))
      expect(results.filter((r) => r.ok)).toHaveLength(1)
      expect((await verifyStaffTwoFactorLogin(await nextCode())).ok).toBe(true)
    })

    it('lets in with a recovery code exactly once and stores only hashes', async () => {
      const { verifyStaffTwoFactorLogin, getStaffTwoFactorState } = await import('@/app/actions/staff-2fa')
      expect(codes).toHaveLength(8)
      const row = await one(`SELECT two_factor_recovery_codes::text AS t FROM "user" WHERE id = 'u1'`)
      expect(row.t).not.toContain(codes[0].replace('-', ''))
      const results = await Promise.all([1, 2].map(() => verifyStaffTwoFactorLogin(codes[0].toLowerCase())))
      expect(results.filter((r) => r.ok)).toHaveLength(1)
      expect((await getStaffTwoFactorState()).recoveryLeft).toBe(7)
      expect((await verifyStaffTwoFactorLogin('AAAAA-AAAAA')).ok).toBe(false)
    })

    it('still accepts a correct code before the migration is applied', async () => {
      const { verifyStaffTwoFactorLogin } = await import('@/app/actions/staff-2fa')
      await pool.query('ALTER TABLE "user" RENAME two_factor_last_step TO x')
      try {
        expect((await verifyStaffTwoFactorLogin('000000')).ok).toBe(false)
        expect((await verifyStaffTwoFactorLogin(await nextCode())).ok).toBe(true)
      } finally {
        await pool.query('ALTER TABLE "user" RENAME x TO two_factor_last_step')
      }
    })

    it('regenerates codes only for a verified session with a fresh code', async () => {
      const a = await import('@/app/actions/staff-2fa')
      expect((await a.regenerateRecoveryCodes(await nextCode())).ok).toBe(false)
      await a.verifyStaffTwoFactorLogin(await nextCode())
      const res = await a.regenerateRecoveryCodes(await nextCode())
      expect(res.recoveryCodes).toHaveLength(8)
      expect((await a.verifyStaffTwoFactorLogin(codes[1])).ok).toBe(false)
    })

    it('mandatory 2FA blocks staff without it, but never the owner who set it', async () => {
      const a = await import('@/app/actions/staff-2fa')
      const { assertPermission, requireAdmin } = await import('@/lib/session')
      await a.verifyStaffTwoFactorLogin(await nextCode())
      expect(await a.setStaffTwoFactorRequired(true)).toEqual({ ok: true })
      await expect(assertPermission('orders')).resolves.toMatchObject({ id: 'u1' })

      expect((await a.disableStaffTwoFactor(await nextCode())).ok).toBe(true)
      await expect(assertPermission('orders')).rejects.toThrow('2FA')
      await expect(requireAdmin()).rejects.toThrow('redirect /admin/security')

      await pool.query('UPDATE store_settings SET require_staff_2fa = false')
      expect((await a.setStaffTwoFactorRequired(true)).ok).toBe(false)
    })
  })

  it('a changed network logs out staff, but not a shopper', async () => {
    const { getAdminUser, getShopUser } = await import('@/lib/session')
    login('customer', '198.51.100.1')
    expect(await getShopUser()).toMatchObject({ id: 'u1' })
    expect(await getAdminUser()).toBeNull()
    expect(await one(`SELECT count(*)::int AS n FROM session`)).toEqual({ n: 1 })
    login('owner_t', '198.51.100.1')
    expect(await getAdminUser()).toBeNull()
    expect(await one(`SELECT count(*)::int AS n FROM session`)).toEqual({ n: 0 })
  })

  describe('fiscal receipts', () => {
    let n = 0
    const order = async (extra = '') =>
      (
        await one(
          `INSERT INTO orders (order_number, status, payment_status, total) VALUES ($1, 'new', 'paid', 100) RETURNING id`,
          [`F${++n}${extra}`],
        )
      ).id as number
    const state = (id: number) =>
      one(
        `SELECT fiscal_attempts AS attempts, fiscal_retry_at IS NOT NULL AS queued,
                fiscal_retry_at > NOW() AS later FROM orders WHERE id = $1`,
        [id],
      )
    beforeEach(() => pool.query('UPDATE orders SET fiscal_retry_at = NULL'))

    it('is issued after the response, and is already queued if the process dies', async () => {
      const { queueFiscalReceipt } = await import('@/lib/checkbox-queue')
      const id = await order()
      await queueFiscalReceipt(id)
      expect(fiscalize).not.toHaveBeenCalled()
      expect(await state(id)).toEqual({ attempts: 0, queued: true, later: true })
      fiscalize.mockResolvedValue({ ok: true, status: 'done' })
      await after.mock.calls[0][0]()
      expect(await state(id)).toMatchObject({ queued: false })
    })

    it('retries only due orders, backs off, then gives up and alerts', async () => {
      const { retryDueFiscalReceipts } = await import('@/lib/checkbox-queue')
      const old = await order('-old')
      await pool.query(`UPDATE orders SET fiscal_status = 'error' WHERE id = $1`, [old])
      const id = await order()
      fiscalize.mockResolvedValue({ ok: false, status: 'error' })
      for (let i = 1; i <= 8; i++) {
        await pool.query(`UPDATE orders SET fiscal_retry_at = NOW() - INTERVAL '1 second' WHERE id = $1`, [id])
        expect(await retryDueFiscalReceipts()).toEqual({ receiptsRetried: 1 })
        expect(await state(id)).toMatchObject({ attempts: i, queued: i < 8 })
      }
      expect(await retryDueFiscalReceipts()).toEqual({ receiptsRetried: 0 })
      expect(fiscalize.mock.calls.every(([o]) => o === id)).toBe(true)
      expect(report).toHaveBeenCalledTimes(1)
      expect(report).toHaveBeenCalledWith('checkbox.receipt-gave-up', expect.any(Error), {
        alertAdmin: true,
        context: { orderId: id },
      })
    })

    it('does not repeat a receipt Checkbox rejected', async () => {
      const { runFiscalReceipt } = await import('@/lib/checkbox-queue')
      const id = await order()
      fiscalize.mockResolvedValue({ ok: false, status: 'error', final: true })
      await runFiscalReceipt(id)
      expect(await state(id)).toMatchObject({ queued: false })
      expect(report).toHaveBeenCalledWith('checkbox.receipt-rejected', expect.any(Error), expect.anything())
    })
  })

  it('retention removes old rows and keeps fresh ones', async () => {
    await pool.query(`INSERT INTO admin_logs (action, entity, created_at) VALUES ('x', 'old', NOW() - INTERVAL '400 days'), ('x', 'fresh', NOW())`)
    await pool.query(`INSERT INTO session (id, "userId", token, "expiresAt") VALUES ('dead', 'u1', 't2', NOW() - INTERVAL '1 hour')`)
    await pool.query(`INSERT INTO locale_by_ip (ip, locale, updated_at) VALUES ('h1', 'uk', NOW() - INTERVAL '100 days'), ('h2', 'uk', NOW())`)
    const { GET } = await import('@/app/api/cron/analytics-retention/route')
    const res = await GET(
      new NextRequest('http://x/api', { headers: { authorization: 'Bearer cron-secret-cron-secret-cron-secret' } }),
    )
    expect(await res.json()).toMatchObject({ ok: true, deletedAdminLogs: 1, deletedSessions: 1, deletedLocales: 1 })
    expect(await one(`SELECT count(*)::int AS n FROM session WHERE id = 's1'`)).toEqual({ n: 1 })
    expect(await one(`SELECT count(*)::int AS n FROM admin_logs WHERE entity = 'fresh'`)).toEqual({ n: 1 })
  })

  it('remembers the language by IP hash, not by IP', async () => {
    const { setLocale, getLocaleForCurrentIp } = await import('@/app/actions/locale')
    await setLocale('ru')
    expect(await getLocaleForCurrentIp()).toBe('ru')
    expect(await one(`SELECT count(*)::int AS n FROM locale_by_ip WHERE ip = $1`, [ctx.ip])).toEqual({ n: 0 })
  })

  describe('staff journal', () => {
    const lastLog = async (entity: string) => {
      await vi.waitFor(async () => {
        expect(await one(`SELECT 1 AS ok FROM admin_logs WHERE entity = $1 AND user_id = 'u1'`, [entity])).toBeTruthy()
      })
      return (await one(`SELECT details, user_name FROM admin_logs WHERE entity = $1 ORDER BY id DESC LIMIT 1`, [entity])) as {
        details: string
        user_name: string
      }
    }

    it('names changed gateway fields without their values', async () => {
      const { updateGateway } = await import('@/app/actions/payments')
      const res = await updateGateway('liqpay', {
        isActive: true,
        isTestMode: true,
        config: { publicKey: 'pub-value', privateKey: 'priv-value' },
      })
      expect(res.ok).toBe(true)
      const log = await lastLog('payment')
      expect(log).toMatchObject({ user_name: 'Олена' })
      expect(log.details).toContain('privateKey')
      expect(log.details).not.toContain('priv-value')
    })

    it('records a refund and names the employee in the order history', async () => {
      const { refundPayment } = await import('@/app/actions/payments')
      const order = await one(
        `INSERT INTO orders (order_number, status, payment_status, total) VALUES ('R1', 'new', 'paid', 100) RETURNING id`,
      )
      const pay = await one(
        `INSERT INTO payments (gateway_code, order_reference, invoice_id, amount, status) VALUES ('liqpay', 'R1', 'TEST-R1', 100, 'paid') RETURNING id`,
      )
      expect((await refundPayment(pay.id, 40)).ok).toBe(true)
      await vi.waitFor(async () => expect((await lastLog('payment')).details).toContain('40.00'))
      expect(await one(`SELECT actor FROM order_history WHERE order_id = $1`, [order.id])).toEqual({ actor: 'Олена' })
    })

    it('records roles', async () => {
      const { saveRole } = await import('@/app/actions/users')
      expect((await saveRole({ code: 'mgr_t', name: 'Менеджер', permissions: ['orders'] })).success).toBe(true)
      expect((await lastLog('role')).details).toContain('orders')
    })
  })
})
