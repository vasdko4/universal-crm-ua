import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'

vi.mock('@/lib/net/storage-origin', () => ({ storageImageOrigin: async () => null }))

const live = process.env.TEST_DATABASE_URL ? describe : describe.skip

live('IP bans against a real database', () => {
  const IP = '198.51.100.23'
  const load = async () => {
    vi.resetModules()
    delete (globalThis as { __ipBans?: unknown }).__ipBans
    const [{ pool }, bans, { proxy }] = await Promise.all([
      import('@/lib/db'),
      import('@/lib/security/ip-bans'),
      import('@/proxy'),
    ])
    const get = async (path: string, headers: Record<string, string> = {}) =>
      (await proxy(new NextRequest(`http://shop.test${path}`, { headers: { 'x-forwarded-for': IP, ...headers } }))).status
    const row = async () =>
      (
        await pool.query(
          `SELECT hits, source, round(extract(epoch FROM banned_until - now()) / 60)::int AS minutes
             FROM ip_bans WHERE ip = $1`,
          [IP],
        )
      ).rows[0]
    const settled = (hits: number) => vi.waitFor(async () => expect((await row())?.hits).toBe(hits))
    return { pool, bans, get, row, settled }
  }
  const clean = async () => {
    const { pool } = await load()
    await pool.query(`DELETE FROM ip_bans WHERE ip = $1`, [IP])
  }
  beforeEach(clean)
  afterAll(clean)

  it('bans a scanner at once, for longer each time', async () => {
    let shop = await load()
    expect(await shop.get('/catalog')).toBe(200)
    expect(await shop.get('/.env')).toBe(403)
    await shop.settled(1)
    expect(await shop.get('/catalog')).toBe(403)
    expect(await shop.get('/api/auth/sign-in/email')).toBe(403)
    expect(await shop.get('/api/payments/liqpay/callback')).toBe(200)
    expect((await shop.row()).minutes).toBe(10)

    for (const [hits, minutes] of [[2, 30], [3, 90], [4, 180], [5, 180]]) {
      await shop.pool.query(`UPDATE ip_bans SET banned_until = now() - interval '1 second' WHERE ip = $1`, [IP])
      shop = await load()
      expect(await shop.get('/.env')).toBe(403)
      await shop.settled(hits)
      expect((await shop.row()).minutes).toBe(minutes)
    }
  })

  it('refuses a doubtful request but bans only from the third', async () => {
    const { get, row, settled } = await load()
    const bad = '/catalog?q=%3Cscript%3E'
    expect(await get(bad)).toBe(403)
    expect(await get(bad)).toBe(403)
    expect(await get('/catalog')).toBe(200)
    expect(await row()).toBeUndefined()
    expect(await get(bad)).toBe(403)
    await settled(1)
    expect(await get('/catalog')).toBe(403)
  })

  it('does not ban a visitor lured by another site', async () => {
    const { get, row } = await load()
    for (let i = 0; i < 5; i++) expect(await get('/.env', { 'sec-fetch-site': 'cross-site' })).toBe(403)
    expect(await get('/catalog')).toBe(200)
    expect(await row()).toBeUndefined()
  })

  it('keeps a permanent ban and lifts it on request', async () => {
    const { bans, get, row } = await load()
    await bans.addManualBan(IP, 'test', null, 'owner')
    await bans.autoBanIp(IP, 'x')
    expect(await row()).toMatchObject({ source: 'manual', minutes: null })
    expect(await get('/catalog')).toBe(403)
    const listed = (await bans.listIpBans()).find((b) => b.ip === IP)
    await bans.removeBan(listed!.id)
    expect(await get('/catalog')).toBe(200)
  })
})
