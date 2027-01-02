import { describe, expect, it } from 'vitest'
import { categoryTrail, productTrail } from '@/lib/shop/category-trail'

const cat = (id: number, parentId: number | null) => ({ id, parentId, name: `c${id}`, slug: `c${id}` })
const all = [cat(1, null), cat(2, 1), cat(3, 2), cat(4, null)]
const ids = (trail: { id: number }[]) => trail.map((c) => c.id)

describe('way to a category', () => {
  it('goes from the top to the category itself', () => {
    expect(ids(categoryTrail(all, 3))).toEqual([1, 2, 3])
    expect(ids(categoryTrail(all, 4))).toEqual([4])
  })

  it('is empty for no category or a hidden one', () => {
    expect(categoryTrail(all, null)).toEqual([])
    expect(categoryTrail(all, 99)).toEqual([])
  })

  it('does not hang on a circle', () => {
    expect(ids(categoryTrail([cat(1, 2), cat(2, 1)], 1))).toEqual([2, 1])
  })

  it('takes the deepest category of a product', () => {
    expect(ids(productTrail(all, [4, 1, 3]))).toEqual([1, 2, 3])
    expect(productTrail(all, [])).toEqual([])
  })
})
