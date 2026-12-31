import { describe, expect, it } from 'vitest'
import { generateVariants, variantProblem } from '@/lib/products/variant-matrix'
import type { ProductOption } from '@/lib/db/schema'
import type { VariantInput } from '@/app/actions/products'

const axis = (name: string, ...values: string[]): ProductOption => ({ name, type: 'text', values })
const variant = (options: Record<string, string>, patch: Partial<VariantInput> = {}): VariantInput => ({
  options,
  sku: '',
  price: '100',
  oldPrice: '',
  quantity: 0,
  image: '',
  ...patch,
})

describe('generateVariants', () => {
  it('keeps existing rows and adds empty ones for a new value', () => {
    const s = variant({ Size: 'S' }, { quantity: 3, sku: 'A', initialQuantity: 3 })
    const next = generateVariants([axis('Size', 'S', 'M')], [s])
    expect(next[0]).toBe(s)
    expect(next[1]).toMatchObject({ options: { Size: 'M' }, price: '', quantity: 0 })
  })

  it('a new axis keeps price and photo, and does not multiply stock or SKU', () => {
    const next = generateVariants(
      [axis('Size', 'S'), axis('Color', 'Red', 'Blue')],
      [variant({ Size: 'S' }, { quantity: 5, sku: 'A', image: '/a.jpg', initialQuantity: 5 })],
    )
    expect(next.map((v) => [v.options.Color, v.price, v.image, v.quantity, v.sku])).toEqual([
      ['Red', '100', '/a.jpg', 5, 'A'],
      ['Blue', '100', '/a.jpg', 0, ''],
    ])
    expect(next[0].initialQuantity).toBe(5)
    expect(next[1].initialQuantity).toBeUndefined()
  })

  it('a removed axis merges variants and sums their stock', () => {
    const next = generateVariants(
      [axis('Size', 'S')],
      [
        variant({ Size: 'S', Color: 'Red' }, { quantity: 2, initialQuantity: 2, sku: 'R' }),
        variant({ Size: 'S', Color: 'Blue' }, { quantity: 4, initialQuantity: 4, sku: 'B' }),
      ],
    )
    expect(next).toHaveLength(1)
    expect(next[0]).toMatchObject({ options: { Size: 'S' }, price: '100', quantity: 6, sku: 'R' })
    // Equal to the stored stock of one of them, the sum would be thrown away.
    expect(next[0].initialQuantity).toBeUndefined()
  })
})

describe('variantProblem', () => {
  const options = [axis('Size', 'S', 'M')]
  it('accepts a matrix with some combinations left out', () => {
    expect(variantProblem(options, [variant({ Size: 'S' })])).toBeNull()
  })
  it('reports rows that no longer match the axes', () => {
    expect(variantProblem([...options, axis('Color', 'Red')], [variant({ Size: 'S' })])).toBe('outdated')
    expect(variantProblem(options, [variant({ Size: 'XL' })])).toBe('outdated')
  })
  it('reports a missing price', () => {
    expect(variantProblem(options, [variant({ Size: 'S' }, { price: '' })])).toBe('price')
  })
})
