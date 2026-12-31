import { beforeEach, describe, expect, it, vi } from 'vitest'

const { fetchMock } = vi.hoisted(() => ({ fetchMock: vi.fn() }))
vi.mock('@/lib/http', () => ({ fetchWithTimeout: fetchMock }))
import { resolveRecipientWarehouse } from '@/lib/delivery/nova-poshta'

type Call = { calledMethod: string; methodProperties: Record<string, string> }
const cities = [
  { Ref: 'kyiv', Description: 'Київ', AreaDescription: 'Київська' },
  { Ref: 'v1', Description: 'Іванівка', AreaDescription: 'Одеська' },
  { Ref: 'v2', Description: 'Іванівка', AreaDescription: 'Херсонська' },
]
const branch = (Number: string, Description: string, CategoryOfWarehouse = 'Branch') => ({
  Ref: `${CategoryOfWarehouse}-${Number}`, Number, Description, CategoryOfWarehouse,
})
const warehouses = [
  branch('12', 'Відділення №12: вул. Хрещатик, 1'),
  branch('120', 'Відділення №120: вул. Лісова, 2'),
  branch('12', 'Поштомат "Нова Пошта" №12: вул. Садова, 3', 'Postomat'),
]

describe('resolveRecipientWarehouse', () => {
  beforeEach(() => {
    fetchMock.mockImplementation(async (_url: string, init: { body: string }) => {
      const { calledMethod, methodProperties: p } = JSON.parse(init.body) as Call
      const data =
        calledMethod === 'getCities'
          ? cities.filter((c) => c.Description.includes(p.FindByString))
          : warehouses.filter((w) => w.Description.includes(p.FindByString))
      return { ok: true, json: async () => ({ success: true, data, errors: [], warnings: [] }) }
    })
  })

  it.each([
    ['м. Київ, Київська обл.', 'Відділення: 12', 'Branch-12'],
    ['Київ', '12', 'Branch-12'],
    ['Київ', 'Відділення №12: вул. Хрещатик, 1', 'Branch-12'],
    ['м. Київ, Київська обл.', 'Поштомат: 12', 'Postomat-12'],
    ['Київ', 'Поштомат "Нова Пошта" №12: вул. Садова, 3', 'Postomat-12'],
  ])('%s / %s', async (city, text, ref) => {
    expect(await resolveRecipientWarehouse('k', { city, branch: text })).toEqual({ cityRef: 'kyiv', warehouseRef: ref })
  })

  it('never guesses between two places with the same name', async () => {
    expect(await resolveRecipientWarehouse('k', { city: 'Іванівка', branch: '12' })).toBeNull()
    expect(await resolveRecipientWarehouse('k', { city: 'с. Іванівка, Одеська обл.', branch: '12' })).toMatchObject({
      cityRef: 'v1',
    })
  })

  it('returns null for an unknown branch', async () => {
    expect(await resolveRecipientWarehouse('k', { city: 'Київ', branch: 'біля ринку' })).toBeNull()
  })
})
