import { describe, expect, it } from 'vitest'
import { toRowId } from '@/lib/shop/row-id'

describe('toRowId', () => {
  it('takes an id from an old address', () => {
    expect(toRowId('123')).toBe(123)
    expect(toRowId('2147483647')).toBe(2147483647)
  })

  it('refuses slugs and numbers PostgreSQL would throw on', () => {
    for (const v of ['0', '', '-5', '1e3', '12.5', 'iphone-15', '2147483648', '99999999999']) expect(toRowId(v)).toBeNull()
  })
})
