import { describe, expect, it } from 'vitest'
import { toneOf } from '@/lib/shop/tone'

const pixels = (...runs: [count: number, rgba: number[]][]) => Uint8Array.from(runs.flatMap(([n, p]) => Array.from({ length: n }, () => p).flat()))
const clear = [0, 0, 0, 0]

describe('tone of the logo', () => {
  it('dark or light paint on a clear background', () => {
    expect(toneOf(pixels([60, clear], [25, [40, 25, 15, 255]], [15, [190, 150, 90, 255]]))).toBe('dark')
    expect(toneOf(pixels([60, clear], [40, [255, 255, 255, 255]]))).toBe('light')
  })
  it('none for a bright logo, one with its own background and an empty one', () => {
    expect(toneOf(pixels([60, clear], [40, [230, 120, 30, 255]]))).toBeNull()
    expect(toneOf(pixels([80, [255, 255, 255, 255]], [20, [0, 0, 0, 255]]))).toBeNull()
    expect(toneOf(pixels([10, clear]))).toBeNull()
  })
})
