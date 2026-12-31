import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { TEMPLATES } from '@/lib/shop/templates'
import {
  drawnSegments,
  isPromoLive,
  labelLines,
  landingAngle,
  liveSegments,
  normalizeWheel,
  pickSegment,
  totalWeight,
  type WheelPromo,
  type WheelSegment,
} from '@/lib/shop/wheel'
import { segmentTone, WHEEL_LOOKS } from '@/lib/shop/wheel-looks'
import { currentSpin, wonCode } from '@/lib/shop/wheel-storage'

const now = new Date('2026-12-31T12:00:00Z')
const promo = (id: number, patch: Partial<WheelPromo> = {}): WheelPromo => ({
  id, code: `C${id}`, discountType: 'percentage', discountValue: 10, isActive: true,
  startsAt: null, endsAt: null, usageLimit: null, usedCount: 0, minOrderAmount: null, ...patch,
})
const segment = (id: string, promotionId: number | null, weight = 1): WheelSegment => ({
  id, labelUk: '', labelRu: '', promotionId, weight,
})

describe('discount wheel rules', () => {
  it('draws each segment as often as its weight says', () => {
    const segments = [segment('a', 1, 1), segment('b', 2, 3), segment('c', null, 6)]
    const drawn = Array.from({ length: totalWeight(segments) }, (_, roll) => pickSegment(segments, roll).id).join('')
    expect(drawn).toBe('abbbcccccc')
  })

  it('leaves out codes the checkout would refuse', () => {
    expect(isPromoLive(promo(1), now)).toBe(true)
    expect(isPromoLive(promo(1, { isActive: false }), now)).toBe(false)
    expect(isPromoLive(promo(1, { startsAt: '2027-01-02T00:00:00Z' }), now)).toBe(false)
    expect(isPromoLive(promo(1, { endsAt: '2026-12-30T00:00:00Z' }), now)).toBe(false)
    expect(isPromoLive(promo(1, { usageLimit: 5, usedCount: 5 }), now)).toBe(false)
    const segments = [segment('a', 1), segment('b', 2), segment('c', null)]
    expect(liveSegments(segments, [promo(1), promo(2, { isActive: false })], now).map((s) => s.id)).toEqual(['a', 'c'])
  })

  it('has nothing to spin for without a single prize', () => {
    expect(liveSegments([segment('a', null), segment('b', null)], [], now)).toEqual([])
    expect(liveSegments([segment('a', 1), segment('b', null)], [], now)).toEqual([])
    expect(liveSegments([segment('a', 1)], [promo(1)], now)).toEqual([])
  })

  it('stops the pointer inside the drawn segment', () => {
    for (const count of [2, 5, 6, 10]) {
      for (let index = 0; index < count; index += 1) {
        for (const shift of [-1, 0, 1]) {
          const turned = landingAngle(index, count, 7, shift)
          const underPointer = (((-turned % 360) + 360) % 360) / (360 / count)
          expect(Math.floor(underPointer), `${index}/${count} ${shift}`).toBe(index)
        }
      }
    }
  })

  it('keeps stored settings in range and segment ids unique', () => {
    const wheel = normalizeWheel({
      isActive: 'yes',
      segments: [{ id: 'x', weight: 900 }, { id: 'x', weight: 0, promotionId: '7' }, null],
      targetPages: ['cart', 'nowhere'],
      delaySeconds: 1,
      repeatDays: '',
    })
    expect(wheel.isActive).toBe(false)
    expect(wheel.segments.map((s) => [s.weight, s.promotionId])).toEqual([[100, null], [1, 7], [1, null]])
    expect(new Set(wheel.segments.map((s) => s.id)).size).toBe(3)
    expect([wheel.targetPages, wheel.delaySeconds, wheel.repeatDays]).toEqual([['cart'], 8, 30])
    expect(normalizeWheel(null).segments).toEqual([])
  })

  it('fits labels and small sets of prizes', () => {
    expect(labelLines('−10%')).toEqual(['−10%'])
    expect(labelLines('Безкоштовна доставка')).toEqual(['Безкоштовна', 'доставка'])
    expect(drawnSegments([1, 2, 3])).toEqual([1, 2, 3, 1, 2, 3])
    expect(drawnSegments([1, 2, 3, 4, 5])).toHaveLength(5)
  })

  it('hands the won code to the checkout only while it works', () => {
    const prize = { segmentId: 'a', label: '−10%', promo: true, code: 'C1', minOrderAmount: null, endsAt: null }
    const saved = { at: +now, prize }
    expect(wonCode(saved, +now)).toBe('C1')
    expect(wonCode({ at: 0, prize: { ...prize, endsAt: '2026-12-30T00:00:00Z' } }, +now)).toBeNull()
    expect(wonCode(null, +now)).toBeNull()
    expect(currentSpin(saved, 30, +now + 31 * 86_400_000)).toBeNull()
    expect(currentSpin(saved, 0, +now + 999 * 86_400_000)).toBe(saved)
  })
})

describe('discount wheel in every template', () => {
  const css = readFileSync(resolve(import.meta.dirname, '../app/globals.css'), 'utf8')

  it('has a look of its own in each template', () => {
    const seen = new Set<string>()
    for (const t of TEMPLATES) {
      const { rim, paint, title } = WHEEL_LOOKS[t.id]
      const key = `${t.style} ${rim} ${paint}`
      expect(seen.has(key), `${t.id}: ${key}`).toBe(false)
      seen.add(key)
      expect(title.uk && title.ru, t.id).toBeTruthy()
    }
    expect(new Set(TEMPLATES.map((t) => WHEEL_LOOKS[t.id].title.uk)).size).toBe(TEMPLATES.length)
  })

  it('never puts two equal colours side by side', () => {
    for (const t of TEMPLATES) {
      const block = css.match(new RegExp(`body:has\\(\\[data-template='${t.id}'\\]\\) \\{([^}]*)\\}`))?.[1] ?? ''
      const vars = Object.fromEntries([...block.matchAll(/--([\w-]+): ([^;]+);/g)].map((m) => [m[1], m[2]]))
      for (const count of [5, 6, 7, 8, 10]) {
        const fills = Array.from({ length: count }, (_, i) => {
          const name = segmentTone(WHEEL_LOOKS[t.id].paint, i, count).fill.match(/--([\w-]+)/)![1]
          return vars[name] ?? name
        })
        fills.forEach((fill, i) => expect(fill, `${t.id} ${count}/${i}`).not.toBe(fills[(i + 1) % count]))
      }
    }
  })

  it('gives the admin preview the palette of every template', () => {
    for (const t of TEMPLATES.filter((x) => x.id !== 'classic')) expect(css, t.id).toContain(`[data-palette='${t.id}'],`)
  })
})
