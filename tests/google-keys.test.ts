import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const counts = vi.hoisted(() => new Map<string, number>())
vi.mock('@/lib/api/rate-limit', () => ({
  isRateLimited: async (scope: string, who: string, max: number) => {
    const n = (counts.get(`${scope}:${who}`) ?? 0) + 1
    counts.set(`${scope}:${who}`, n)
    return n > max
  },
}))
vi.mock('@/lib/db', () => ({ db: {}, pool: { query: async () => ({ rows: [...counts].map(([key, count]) => ({ key, count })) }) } }))
vi.mock('@/lib/server-errors', () => ({ reportError: vi.fn() }))

import { googleSuggestions } from '@/lib/delivery/courier-zone'
import { googleKeys, googleKeysUsed, keysForForm, mergeGoogleKeys } from '@/lib/delivery/google-keys'

const A = `AIza${'a'.repeat(35)}`
const B = `AIza${'b'.repeat(35)}`
const C = `AIza${'c'.repeat(35)}`
const courier = (config: Record<string, string>) => ({ code: 'courier', config })
const save = (from: ReturnType<typeof courier>, rows: object[]) => {
  const res = mergeGoogleKeys(from, JSON.stringify(rows))
  if (!res.ok) throw new Error(res.error)
  return courier({ googleKeys: res.value })
}
const google = vi.fn<(url: string, init: RequestInit) => Promise<Response>>()
const asked = () => google.mock.calls.map(([, init]) => (init.headers as Record<string, string>)['X-Goog-Api-Key'].at(-1)).join('')
const found = () => Response.json({ suggestions: [{ placePrediction: { placeId: 'p', text: { text: 'вул. Сумська, 1, Харків' } } }] })
const search = (m: ReturnType<typeof courier>) => googleSuggestions(m, 'Сумська 1', 'uk', '1.1.1.1')

describe('keys of Google', () => {
  beforeEach(() => {
    vi.stubEnv('BETTER_AUTH_SECRET', 'test-secret-test-secret-test-secret')
    counts.clear()
    ;(globalThis as { __googleKeysResting?: Map<string, number> }).__googleKeysResting?.clear()
    google.mockReset().mockImplementation(async () => found())
    vi.stubGlobal('fetch', google)
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
  })

  it('keeps many, encrypted, and never gives them to the browser', () => {
    const m = save(courier({}), [{ key: A, daily: 5 }, { key: B, daily: 0 }, { key: C, daily: 300 }])
    expect(m.config.googleKeys).not.toMatch(/AIza/)
    expect(googleKeys(m).map((k) => [k.key, k.daily])).toEqual([[A, 5], [B, 0], [C, 300]])
    expect(JSON.parse(keysForForm(m))[1]).toEqual({ id: expect.any(String), end: 'bbbb', daily: 0 })
    expect(keysForForm(m)).not.toContain('enc:')
  })

  it('takes the single key of an older version into the list', () => {
    const old = courier({ apiKey: A, googleDaily: '120' })
    expect(googleKeys(old)).toMatchObject([{ key: A, daily: 120 }])
    const m = save(old, [...JSON.parse(keysForForm(old)), { key: B, daily: 50 }])
    expect(m.config.googleKeys).not.toMatch(/AIza/)
    expect(googleKeys(m).map((k) => k.key)).toEqual([A, B])
  })

  it('changes a limit, replaces a key and removes one', () => {
    const m = save(courier({}), [{ key: A, daily: 5 }, { key: B, daily: 5 }])
    const [a, b] = JSON.parse(keysForForm(m))
    expect(googleKeys(save(m, [{ ...a, daily: 9 }]))).toMatchObject([{ key: A, daily: 9 }])
    expect(googleKeys(save(m, [{ ...b, key: C }, a]))).toMatchObject([{ key: C }, { key: A }])
    // Typed once more, it is the same row with what it has spent.
    expect(googleKeys(save(m, [{ key: A, daily: 7 }]))[0].id).toBe(a.id)
    expect(save(m, []).config.googleKeys).toBe('')
  })

  it('refuses a repeated key, a part of a key, an unknown row and a wrong limit', () => {
    const m = save(courier({}), [{ key: A, daily: 5 }])
    const [a] = JSON.parse(keysForForm(m))
    for (const rows of [[a, { key: A, daily: 5 }], [{ key: 'AIza', daily: 5 }], [{ id: 'x', daily: 5 }], [{ key: B, daily: -1 }], [{ key: B, daily: 1.5 }], [null], {}])
      expect(mergeGoogleKeys(m, JSON.stringify(rows)).ok, JSON.stringify(rows)).toBe(false)
  })

  it('goes to the next key when the limit of the first is spent, and stops when all are', async () => {
    const m = save(courier({}), [{ key: A, daily: 2 }, { key: C, daily: 0 }, { key: B, daily: 1 }])
    for (let i = 0; i < 5; i++) await search(m)
    expect(asked()).toBe('aab')
    const ids = googleKeys(m).map((k) => k.id)
    expect(await googleKeysUsed(m)).toEqual({ [ids[0]]: 2, [ids[1]]: 0, [ids[2]]: 1 })
  })

  it('goes past a refused key and leaves it alone for a while', async () => {
    google.mockImplementation(async (_u, init) =>
      (init.headers as Record<string, string>)['X-Goog-Api-Key'] === A ? Response.json({ error: { message: 'Quota exceeded' } }, { status: 429 }) : found())
    const m = save(courier({}), [{ key: A, daily: 9 }, { key: B, daily: 9 }])
    expect(await search(m)).toHaveLength(1)
    expect(await search(m)).toHaveLength(1)
    expect(asked()).toBe('abb')
  })

  it('does not spend other keys when Google itself is silent or the question is wrong', async () => {
    const m = save(courier({}), [{ key: A, daily: 9 }, { key: B, daily: 9 }])
    google.mockRejectedValueOnce(new Error('timeout'))
    expect(await search(m)).toEqual([])
    google.mockResolvedValueOnce(Response.json({ error: { message: 'Invalid place' } }, { status: 400 }))
    expect(await search(m)).toEqual([])
    expect(asked()).toBe('aa')
  })
})
