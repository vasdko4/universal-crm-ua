import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { liveDatabase } from './helpers/live-db'

vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))
vi.mock('@/lib/session', () => ({ getShopUser: async () => ({ id: 'buyer-1' }) }))

const live = await liveDatabase('addresses_test')

describe.skipIf(!live.available)('saved addresses on a live database', () => {
  let actions: typeof import('@/app/actions/addresses')

  beforeAll(async () => {
    const pool = await live.create()
    await pool.query(`INSERT INTO "user" (id, name, email, "emailVerified", "createdAt", "updatedAt") VALUES ('buyer-1', 'Олена', 'o@example.com', true, NOW(), NOW())`)
    actions = await import('@/app/actions/addresses')
  }, 30_000)
  afterAll(live.drop)

  it('keeps one copy of an address saved again at the checkout', async () => {
    const address = { firstName: 'Олена', lastName: 'Коваль', phone: '+380671112233', deliveryMethod: 'nova_poshta', city: 'Київ', branch: 'Відділення №1' }
    const first = await actions.saveUserAddress(address)
    expect(first.ok).toBe(true)
    expect(await actions.saveUserAddress({ ...address, phone: '067 111 22 33', firstName: ' Олена ', lastName: 'Коваль' })).toEqual(first)
    expect((await actions.saveUserAddress({ ...address, branch: 'Відділення №2' })).id).not.toBe(first.id)
    expect(await actions.getUserAddresses()).toHaveLength(2)
  })

  it('makes the known address the only default one when asked to', async () => {
    const second = (await actions.getUserAddresses()).find((a) => !a.isDefault)!
    expect((await actions.saveUserAddress({ ...second, id: undefined, isDefault: true })).id).toBe(second.id)
    expect((await actions.getUserAddresses()).filter((a) => a.isDefault).map((a) => a.id)).toEqual([second.id])
  })
})
