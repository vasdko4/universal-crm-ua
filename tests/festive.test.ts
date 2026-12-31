import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanMonthDay, defaultPeriod, easterDay, inPeriod, kyivToday, OCCASIONS, periodOf } from '@/lib/shop/festive-calendar'
import { normalizeEffects, occasionToday, publicEffect } from '@/lib/shop/festive-effects'
import { GAME_IDS, gamesToday, normalizeGame, prizeLadder } from '@/lib/shop/festive-games'
import { latestCode } from '@/lib/shop/wheel-storage'

const noon = (day: string) => new Date(`${day}T10:00:00Z`)

describe('holiday calendar', () => {
  it('knows the moving holidays', () => {
    const easter = [2024, 2025, 2026, 2027, 2028].map((y) => new Date(easterDay(y)).toISOString().slice(0, 10))
    expect(easter).toEqual(['2024-05-05', '2025-04-20', '2026-04-12', '2027-05-02', '2028-04-16'])
    expect(defaultPeriod('mother', 2027).to).toBe('05-09')
    expect(defaultPeriod('blackfriday', 2026)).toEqual({ from: '11-23', to: '11-29' })
  })

  it('covers every day of a year with a season', () => {
    const seasons = OCCASIONS.slice(-4)
    for (let i = 0; i < 366; i++) {
      const day = new Date(Date.UTC(2028, 0, 1 + i)).toISOString().slice(5, 10)
      expect(seasons.filter((s) => inPeriod(day, defaultPeriod(s, 2028)))).toHaveLength(1)
    }
  })

  it('runs over New Year and reads the date in Ukraine', () => {
    const period = defaultPeriod('newyear', 2026)
    expect(['12-26', '12-27', '01-01', '01-08', '01-09'].map((d) => inPeriod(d, period))).toEqual([false, true, true, true, false])
    expect(kyivToday(new Date('2026-12-31T22:30:00Z'))).toEqual({ year: 2027, day: '01-01' })
  })

  it('takes only real dates, and only both together', () => {
    expect(['02-30', '13-01', '2-1', 5, '02-29'].map(cleanMonthDay)).toEqual(['', '', '', '', '02-29'])
    expect(periodOf('valentine', { from: '02-01', to: '' }, 2027)).toEqual(defaultPeriod('valentine', 2027))
    expect(normalizeGame({ from: '02-01', to: 'x' })).toMatchObject({ from: '', to: '' })
  })
})

describe('holiday effects', () => {
  const on = (patch = {}) => normalizeEffects({ enabled: true, ...patch })

  it('is off until switched on', () => {
    expect(publicEffect(normalizeEffects(undefined), noon('2026-12-31'))).toBeNull()
    expect(publicEffect(normalizeEffects({ enabled: 'yes' }), noon('2026-12-31'))).toBeNull()
  })

  it('puts a holiday before its season, and the season back when the holiday is off', () => {
    expect(occasionToday(on(), noon('2026-12-31'))).toBe('newyear')
    expect(occasionToday(on({ off: ['newyear'] }), noon('2026-12-31'))).toBe('winter')
    expect(occasionToday(on({ off: ['newyear', 'winter'] }), noon('2026-12-31'))).toBeNull()
    expect(occasionToday(on(), noon('2027-07-10'))).toBe('summer')
  })

  it('follows own dates and a fixed choice', () => {
    expect(occasionToday(on({ periods: { halloween: { from: '07-09', to: '07-11' } } }), noon('2027-07-10'))).toBe('halloween')
    expect(occasionToday(on({ mode: 'autumn', off: ['autumn'] }), noon('2027-07-10'))).toBe('autumn')
    expect(normalizeEffects({ mode: 'party', amount: 'tons', off: ['x', 'easter'] })).toMatchObject({ mode: 'auto', amount: 'normal', off: ['easter'] })
  })

  it('hides the strip but keeps the pieces', () => {
    expect(publicEffect(on({ garland: false }), noon('2026-12-31'))).toMatchObject({ occasion: 'newyear', top: undefined })
    expect(publicEffect(on(), noon('2026-12-31'))?.top).toBe('lights')
  })
})

describe('holiday games', () => {
  it('shows the switched-on games of the day, holidays first', () => {
    const game = (patch = {}) => normalizeGame({ isActive: true, ...patch })
    const all = Object.fromEntries(GAME_IDS.map((id) => [id, game()]))
    expect(gamesToday(all, noon('2026-12-31'))).toEqual(['fireworks', 'sled'])
    expect(gamesToday({ ...all, fireworks: game({ isActive: false }) }, noon('2026-12-31'))).toEqual(['sled'])
    expect(gamesToday({ egg: game({ from: '12-30', to: '01-02' }) }, noon('2026-12-31'))).toEqual(['egg'])
    expect(gamesToday({}, noon('2026-12-31'))).toEqual([])
  })

  it('tells what each number of stars can win, without the codes', () => {
    const promo = { id: 7, name: 'Winter', promoCode: 'SECRET', discountType: 'percent', discountValue: 10 } as unknown as Parameters<typeof prizeLadder>[1][number]
    const { segments } = normalizeGame({
      segments: [
        { id: 'a', promotionId: 7, weight: 5, labelUk: 'Малий', stars: 1 },
        { id: 'b', promotionId: 7, weight: 5, labelUk: 'Великий', stars: 3 },
        { id: 'c', promotionId: null, weight: 5, stars: 9 },
      ],
    })
    expect(segments.map((s) => s.stars)).toEqual([1, 3, 3])
    expect(prizeLadder(segments, [promo], 'uk')).toEqual([{ stars: 1, labels: ['Малий'] }, { stars: 3, labels: ['Великий'] }])
  })
})

describe('code for the checkout', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('takes the newest code that still works', () => {
    const now = Date.parse('2026-12-31T12:00:00Z')
    const win = (at: number, code: string | null, endsAt: string | null = null) =>
      JSON.stringify({ at, prize: { segmentId: 'a', label: 'x', promo: true, code, minOrderAmount: null, endsAt } })
    const kept: Record<string, string> = {
      'discount-wheel': win(1, 'WHEEL'),
      'festive-game:sled': win(3, 'OLD', '2026-12-30T00:00:00Z'),
      'festive-game:egg': win(2, 'EGG'),
      'festive-game:breakout': win(4, null),
    }
    vi.stubGlobal('window', { localStorage: { getItem: (key: string) => kept[key] ?? null } })
    expect(latestCode(now)).toBe('EGG')
    delete kept['festive-game:egg']
    expect(latestCode(now)).toBe('WHEEL')
    delete kept['discount-wheel']
    expect(latestCode(now)).toBeNull()
  })
})
