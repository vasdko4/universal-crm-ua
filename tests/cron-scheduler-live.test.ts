import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { liveDatabase } from './helpers/live-db'

const { telegram } = vi.hoisted(() => ({
  telegram: vi.fn(async (_token: string, _chat: string, _text: string) => true),
}))
vi.mock('@/lib/server-errors', () => ({ reportError: vi.fn(async () => {}) }))
vi.mock('@/lib/notifications', () => ({ sendTelegramMessage: telegram }))
vi.mock('@/lib/store-settings', () => ({
  getStoreSettingsInternal: async () => ({
    notifications: { telegramEnabled: true, telegramBotToken: 't', telegramChatId: '1' },
  }),
}))

const live = await liveDatabase('cronsched_test')

describe.skipIf(!live.available)('scheduled jobs on a live database', () => {
  let pool: typeof import('@/lib/db').pool
  const calls: string[] = []

  beforeAll(async () => {
    pool = await live.create()
  }, 30_000)

  afterAll(live.drop)

  beforeEach(async () => {
    calls.length = 0
    vi.stubEnv('CRON_SECRET', 'local-cron-secret')
    vi.stubEnv('VERCEL', '')
    await pool.query('TRUNCATE orders, cron_jobs CASCADE')
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })

  it('jobs start on a shop where nobody has opened the Cron tab', async () => {
    const { tick } = await import('@/lib/cron/scheduler')
    answer(async () => new Response('{}'))
    await tick()
    expect(calls).toEqual([])
    const { rows } = await pool.query(`SELECT COUNT(*)::int AS n FROM cron_jobs WHERE last_run_at IS NOT NULL`)
    expect(rows[0].n).toBeGreaterThan(5)
    await tick(Date.now() + 25 * 3_600_000)
    await vi.waitFor(() => expect(calls).toContain('db-backup'))
  })

  function answer(respond: () => Promise<Response>) {
    vi.stubGlobal('fetch', async (url: string) => {
      calls.push(String(url).split('/').pop() ?? '')
      return respond()
    })
  }

  it('keeps the error a job recorded although it answered 200', async () => {
    const { runJob } = await import('@/lib/cron/scheduler')
    const { recordCronRun } = await import('@/lib/cron/store')
    answer(async () => {
      await recordCronRun('db-backup', 'error', 'S3 upload failed')
      return new Response('{"ok":true}')
    })
    await runJob('db-backup')
    const { rows } = await pool.query(`SELECT last_status, last_error FROM cron_jobs WHERE id = 'db-backup'`)
    expect(rows[0]).toEqual({ last_status: 'error', last_error: 'S3 upload failed' })
  })

  it('keeps the cause a failed job recorded, not its general answer', async () => {
    const { runJob } = await import('@/lib/cron/scheduler')
    const { recordCronRun } = await import('@/lib/cron/store')
    const state = async () =>
      (await pool.query(`SELECT last_status, last_error FROM cron_jobs WHERE id = 'db-backup'`)).rows[0]
    answer(async () => {
      await recordCronRun('db-backup', 'error', 'no space left on device')
      return new Response('{"error":"Внутрішня помилка"}', { status: 500 })
    })
    await runJob('db-backup')
    expect(await state()).toEqual({ last_status: 'error', last_error: 'no space left on device' })
    // The route refused before its own work: the answer is all there is.
    answer(async () => new Response('denied', { status: 401 }))
    await runJob('db-backup')
    expect(await state()).toEqual({ last_status: 'error', last_error: 'HTTP 401: denied' })
  })

  it('the anomaly check waits for working hours', async () => {
    const { tick } = await import('@/lib/cron/scheduler')
    answer(async () => new Response('{}'))
    await pool.query(`INSERT INTO cron_jobs (id, enabled, last_run_at)
      VALUES ('anomaly-alert', true, '2026-09-01'), ('db-backup', true, '2026-09-01')`)
    await tick(Date.parse('2026-10-01T02:00:00+03:00'))
    await vi.waitFor(() => expect(calls).toContain('db-backup'))
    expect(calls).not.toContain('anomaly-alert')
    await tick(Date.parse('2026-10-01T10:00:00+03:00'))
    await vi.waitFor(() => expect(calls).toContain('anomaly-alert'))
  })

  it('counts cancellations by the day they happened', async () => {
    const { runAnomalyCheck } = await import('@/lib/analytics/anomaly')
    await pool.query(`INSERT INTO orders (order_number, status, total, created_at, updated_at)
      SELECT 'OLD' || i, 'cancelled', 100, NOW() - INTERVAL '5 days', NOW() FROM generate_series(1, 5) i`)
    const result = await runAnomalyCheck()
    expect(result.alerts.map((a) => a.kind)).toContain('cancel_spike')
    expect(telegram).toHaveBeenCalled()
  })
})
