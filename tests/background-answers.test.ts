import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { mustEnroll, query, backup } = vi.hoisted(() => ({
  mustEnroll: { value: false },
  query: vi.fn(async () => ({ rows: [], rowCount: 0 })),
  backup: { value: { acquired: true } as { acquired: boolean } },
}))
const me = { id: 'o', name: 'Owner', email: 'o@example.com', role: 'admin', permissions: ['*'], locale: 'uk' }
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))
vi.mock('@/lib/auth', () => ({ getAuth: vi.fn() }))
vi.mock('@/lib/db', () => ({ pool: { query }, db: {} }))
vi.mock('@/lib/session', () => ({
  getAdminUser: async () => me,
  assertOwner: async () => me,
  staffTwoFactorSatisfied: async () => true,
  mustEnrollTwoFactor: async () => mustEnroll.value,
}))
vi.mock('@/lib/audit-log', () => ({ auditBy: vi.fn(), auditLog: vi.fn() }))
vi.mock('@/lib/server-errors', () => ({ reportError: vi.fn() }))
vi.mock('@/lib/i18n/server', () => ({ getLocale: async () => 'uk' }))
vi.mock('@/lib/api/rate-limit', () => ({ isRateLimited: async () => false }))
vi.mock('@/lib/shop/backup-crypto', () => ({ hasBackupEncryptionKey: () => true }))
vi.mock('@/lib/shop/db-backup', () => ({ runDatabaseBackup: vi.fn() }))
vi.mock('@/lib/cron/with-cron-lock', () => ({ withCronLock: async () => backup.value }))
const syncPromProducts = vi.hoisted(() => vi.fn(async () => ({ ok: true, summary: 'direct' })))
vi.mock('@/lib/prom/sync', () => ({ syncPromProducts }))

const SECRET = 'a-real-secret-of-the-shop-0123456789'
const fetchMock = vi.fn()
beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock.mockReset())
  vi.stubEnv('CRON_SECRET', SECRET)
  syncPromProducts.mockClear()
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})
/** Never answers, but ends when the caller stops waiting. */
const silent = (_url: string, init: { signal: AbortSignal }) =>
  new Promise((_, reject) => init.signal.addEventListener('abort', () => reject(init.signal.reason)))

describe('"Run now" of a background job', () => {
  it('is no failure when the job takes longer than the wait', async () => {
    const { runCronJobNow } = await import('@/app/actions/cron')
    vi.useFakeTimers()
    fetchMock.mockImplementation(silent)
    const answer = runCronJobNow('db-backup')
    await vi.advanceTimersByTimeAsync(56_000)
    expect(await answer).toEqual({ ok: true, stillRunning: true })
  })

  it('says the same when the job is already running, and still reports real failures', async () => {
    const { runCronJobNow } = await import('@/app/actions/cron')
    fetchMock.mockResolvedValue(new Response('{}', { status: 409 }))
    expect(await runCronJobNow('db-backup')).toEqual({ ok: true, stillRunning: true })
    fetchMock.mockResolvedValue(new Response('{}', { status: 500 }))
    expect((await runCronJobNow('db-backup')).ok).toBe(false)
    vi.spyOn(console, 'error').mockImplementation(() => {})
    fetchMock.mockRejectedValue(new Error('refused'))
    expect(await runCronJobNow('db-backup')).toEqual({ ok: false, error: 'cron_failed' })
  })
})

describe('self-update', () => {
  it('waits for a backup that is running now', async () => {
    vi.stubEnv('UPDATER_URL', 'http://updater:8787')
    vi.stubEnv('UPDATER_SECRET', 's')
    const { triggerSelfUpdate } = await import('@/app/actions/system-update')
    backup.value = { acquired: false }
    expect(await triggerSelfUpdate()).toEqual({ ok: false, error: 'backup_running' })
    expect(fetchMock).not.toHaveBeenCalled()
    backup.value = { acquired: true }
    fetchMock.mockResolvedValue(new Response('{}', { status: 202 }))
    expect(await triggerSelfUpdate()).toEqual({ ok: true })
  })
})

describe('Prom sync by timer', () => {
  it('goes through the endpoint, where the storefront cache can be cleared', async () => {
    const { runSync } = await import('@/lib/prom/scheduler')
    fetchMock.mockResolvedValue(Response.json({ ok: true, summary: 'by route' }))
    expect(await runSync()).toMatchObject({ summary: 'by route' })
    expect(fetchMock.mock.calls[0][0]).toMatch(/\/api\/cron\/prom-sync$/)
    expect(syncPromProducts).not.toHaveBeenCalled()
    fetchMock.mockResolvedValue(new Response('{}', { status: 409 }))
    expect(await runSync()).toBeNull()
    vi.stubEnv('CRON_SECRET', '')
    expect(await runSync()).toMatchObject({ summary: 'direct' })
  })
})

describe('user management', () => {
  it('is closed until a required 2FA is switched on', async () => {
    const { deleteUser, listUsers } = await import('@/app/actions/users')
    mustEnroll.value = true
    query.mockClear()
    expect(await listUsers()).toEqual([])
    await expect(deleteUser('x')).rejects.toThrow('2FA')
    expect(query).not.toHaveBeenCalled()
  })
})
