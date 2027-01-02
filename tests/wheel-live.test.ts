import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { EMPTY_WHEEL, type WheelConfig } from '@/lib/shop/wheel'
import { liveDatabase } from './helpers/live-db'

const jar = new Map<string, string>()
const limited = vi.hoisted(() => ({ on: false }))
vi.mock('next/headers', () => ({
  headers: async () => new Headers(),
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { value: jar.get(name) } : undefined),
    set: (name: string, value: string) => void jar.set(name, value),
  }),
}))
vi.mock('next/cache', () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn(), unstable_cache: (fn: unknown) => fn }))
vi.mock('@/lib/api/rate-limit', () => ({ clientIpFromHeaders: () => '1.2.3.4', isRateLimited: async () => limited.on }))
vi.mock('@/lib/audit-log', () => ({ auditLog: vi.fn() }))
const user = { id: 'u', name: 'A', email: 'a@example.com', locale: 'uk' }
vi.mock('@/lib/session', () => ({ assertPermission: async () => user, assertWritePermission: async () => user, getShopUser: async () => user }))

const live = await liveDatabase('wheel')

describe.skipIf(!live.available)('discount wheel on a live database', () => {
  let pool: typeof import('@/lib/db').pool
  let actions: typeof import('@/app/actions/wheel')
  let wheel: WheelConfig

  beforeAll(async () => {
    pool = await live.create()
    actions = await import('@/app/actions/wheel')
    await pool.query(`INSERT INTO promotions (id, type, name, discount_type, discount_value, promo_code, is_active, min_order_amount, ends_at)
      VALUES (1, 'promocode', 'Ten', 'percentage', 10, 'TEN', true, 500, now() + interval '5 day'),
             (2, 'promocode', 'Old', 'percentage', 50, 'OLD', true, NULL, now() - interval '1 day')`)
  }, 30_000)
  afterAll(() => live.drop())

  beforeEach(async () => {
    jar.clear()
    limited.on = false
    await pool.query('TRUNCATE wheel_spins')
    await pool.query('UPDATE promotions SET is_active = true')
    wheel = {
      ...EMPTY_WHEEL,
      isActive: true,
      segments: [
        { id: 'ten', labelUk: '', labelRu: '', promotionId: 1, weight: 100 },
        { id: 'old', labelUk: '', labelRu: '', promotionId: 2, weight: 100 },
        { id: 'none', labelUk: '', labelRu: '', promotionId: null, weight: 1 },
      ],
    }
    expect(await actions.saveWheel(wheel)).toEqual({ success: true })
  })

  const spins = async () => (await pool.query('SELECT count(*)::int AS n FROM wheel_spins')).rows[0].n

  it('shows no codes to the storefront and hides ended ones', async () => {
    const shown = await actions.getPublicWheel('ru')
    expect(shown?.segments).toEqual([{ id: 'ten', label: '−10%' }, { id: 'none', label: 'Без приза' }])
    expect(JSON.stringify(shown)).not.toContain('TEN')
  })

  it('refuses to switch on without a working prize', async () => {
    expect((await actions.saveWheel({ ...wheel, segments: wheel.segments.slice(1) })).success).toBe(false)
    expect((await actions.saveWheel({ ...wheel, segments: [] })).success).toBe(false)
    expect(await actions.saveWheel({ ...wheel, isActive: false, segments: [] })).toEqual({ success: true })
    expect(await actions.getPublicWheel('uk')).toBeNull()
    expect(await actions.spinWheel('uk')).toEqual({ ok: false, reason: 'closed' })
  })

  it('draws one prize per visitor, even for clicks at the same moment', async () => {
    const first = await actions.spinWheel('uk')
    const again = await Promise.all([actions.spinWheel('uk'), actions.spinWheel('uk')])
    if (!first.ok) throw new Error('no spin')
    for (const res of again) expect(res).toEqual({ ...first, repeated: true })
    expect(await spins()).toBe(1)
    jar.clear()
    expect(await actions.spinWheel('uk')).toMatchObject({ ok: true, repeated: false })
    expect(await spins()).toBe(2)
  })

  it('lets the visitor spin again after the set number of days', async () => {
    await actions.spinWheel('uk')
    await pool.query(`UPDATE wheel_spins SET created_at = now() - interval '31 day'`)
    expect(await actions.spinWheel('uk')).toMatchObject({ repeated: false })
    await pool.query(`UPDATE wheel_spins SET created_at = now() - interval '900 day'`)
    await actions.saveWheel({ ...wheel, repeatDays: 0 })
    expect(await actions.spinWheel('uk')).toMatchObject({ repeated: true })
  })

  it('returns the code with its conditions, and no code once it is switched off', async () => {
    await actions.saveWheel({ ...wheel, segments: [wheel.segments[0], { ...wheel.segments[0], id: 'ten2' }] })
    expect(await actions.spinWheel('uk')).toMatchObject({
      ok: true,
      prize: { label: '−10%', promo: true, code: 'TEN', minOrderAmount: 500, endsAt: expect.any(String) },
    })
    await pool.query(`INSERT INTO promotions (id, type, name, discount_value, promo_code, is_active) VALUES (3, 'promocode', 'New', 5, 'NEW', true) ON CONFLICT DO NOTHING`)
    await actions.saveWheel({ ...wheel, segments: [{ ...wheel.segments[0], promotionId: 3 }, wheel.segments[2]] })
    await pool.query('UPDATE promotions SET is_active = false WHERE id = 1')
    expect(await actions.spinWheel('uk')).toMatchObject({ repeated: true, prize: { promo: true, code: null } })
  })

  it('keeps prize codes out of the account until they are won', async () => {
    const { getMyPromocodes } = await import('@/app/actions/customer-promos')
    const codes = async () => (await getMyPromocodes()).map((p) => p.code)
    await pool.query(`INSERT INTO promotions (id, type, name, discount_value, promo_code, is_active) VALUES (4, 'promocode', 'All', 5, 'FORALL', true) ON CONFLICT DO NOTHING`)
    await actions.saveWheel({ ...wheel, segments: [wheel.segments[0], { ...wheel.segments[0], id: 'ten2' }] })
    expect(await codes()).toContain('FORALL')
    expect(await codes()).not.toContain('TEN')
    await actions.spinWheel('uk')
    expect(await codes()).toContain('TEN')
    jar.clear()
    expect(await codes()).not.toContain('TEN')
    await actions.saveWheel({ ...wheel, isActive: false })
    expect(await codes()).toContain('TEN')
  })

  it('runs holiday games beside the wheel: own prize, own dates, own switch', async () => {
    const festive = await import('@/app/actions/festive')
    const { normalizeGame } = await import('@/lib/shop/festive-games')
    const game = normalizeGame({ ...wheel, segments: [wheel.segments[0], { ...wheel.segments[0], id: 'ten2' }], from: '01-01', to: '12-31' })
    expect((await festive.saveGame('egg', { ...game, segments: [] })).success).toBe(false)
    expect((await festive.saveGame('chess' as never, game)).success).toBe(false)
    expect(await festive.saveGame('egg', game)).toEqual({ success: true })

    const shown = await festive.getPublicFestive('uk')
    expect(shown).toMatchObject({ effect: null, game: { id: 'egg', level: 'normal' } })
    expect(JSON.stringify(shown)).not.toContain('TEN')

    await actions.spinWheel('uk')
    const won = await Promise.all([festive.playGame('egg', 'uk', 3), festive.playGame('egg', 'uk', 3)])
    expect(won.map((r) => r.ok && r.repeated).sort()).toEqual([false, true])
    expect(won[0]).toMatchObject({ ok: true, prize: { code: 'TEN' } })
    expect(await spins()).toBe(2)
    expect(await festive.playGame('sled', 'uk', 3)).toEqual({ ok: false, reason: 'closed' })

    const admin = await festive.getFestiveAdmin()
    expect(Object.values(admin.plays.egg ?? {})).toEqual([1])
    expect(Object.values((await actions.getWheelAdmin()).spins)).toEqual([1])

    // A better prize asks for more stars; a low result does not use up the try.
    const steep = { ...game, segments: game.segments.map((s) => ({ ...s, stars: 2 })) }
    await festive.saveGame('bee', steep)
    expect(await festive.playGame('bee', 'uk', 1)).toEqual({ ok: false, reason: 'low' })
    expect(await festive.playGame('bee', 'uk', Number.NaN)).toEqual({ ok: false, reason: 'low' })
    expect(await festive.playGame('bee', 'uk', 2)).toMatchObject({ ok: true, repeated: false, prize: { code: 'TEN' } })

    // Out of codes or switched off: the game leaves the storefront.
    await pool.query('UPDATE promotions SET is_active = false WHERE id = 1')
    expect((await festive.getPublicFestive('uk')).game).toBeNull()
    await festive.saveGame('egg', { ...game, isActive: false })
    expect(await festive.playGame('egg', 'uk', 3)).toEqual({ ok: false, reason: 'closed' })
    expect(await festive.saveEffects({ ...admin.effects, enabled: true, mode: 'autumn' })).toEqual({ success: true })
    expect((await festive.getPublicFestive('uk')).effect).toMatchObject({ occasion: 'autumn', motion: 'sway' })
  })

  it('stops a visitor who keeps trying and counts results for the admin', async () => {
    await actions.spinWheel('uk')
    const { spins: counted, promos } = await actions.getWheelAdmin()
    expect(Object.values(counted)).toEqual([1])
    expect(promos.map((p) => [p.code, p.live])).toContainEqual(['OLD', false])
    limited.on = true
    expect(await actions.spinWheel('uk')).toEqual({ ok: false, reason: 'limit' })
  })
})
