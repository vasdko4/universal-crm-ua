import { afterEach, describe, expect, it, vi } from 'vitest'
import { newUuid } from '@/lib/uuid'

describe('newUuid', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('works without crypto.randomUUID, as on plain http', () => {
    const { getRandomValues } = crypto
    vi.stubGlobal('crypto', { getRandomValues: getRandomValues.bind(crypto) })
    const a = newUuid()
    expect(a).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
    expect(newUuid()).not.toBe(a)
  })
})
