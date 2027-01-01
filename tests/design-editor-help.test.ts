import { describe, expect, it } from 'vitest'
import { similarPages } from '@/components/design/menu-form'
import { actionFailure } from '@/lib/action-failure'
import { heroInherited } from '@/lib/shop/hero-inherited'
import { themeFieldsFor, THEME_GROUPS } from '@/lib/design/theme'
import { DEFAULTS } from '@/lib/store-settings-normalize'

describe('why a save failed', () => {
  it('tells a silent server from a refusal', () => {
    // What Next.js throws when a proxy answers 502 with a page of its own.
    expect(actionFailure(new Error('An unexpected response was received from the server.'), false)).toBe('silent')
    expect(actionFailure(new TypeError('Failed to fetch'), false)).toBe('silent')
    expect(actionFailure(Object.assign(new Error('An error occurred'), { digest: '1' }), false)).toBe('refused')
    expect(actionFailure(new Error('x'), true)).toBe('stale')
  })
})

describe('texts of the first screen shown in the empty fields', () => {
  it('takes the settings, then the template; the classic one opens with a slide', () => {
    const own = { ...DEFAULTS.homeHero, uk: { badge: '', title: 'Свій заголовок', text: '', buttonText: '' } }
    expect(heroInherited('optics', own).title.uk).toBe('Свій заголовок')
    expect(heroInherited('no-such', undefined).button).toEqual({ uk: 'До каталогу', ru: 'В каталог' })
    expect(heroInherited('classic', undefined).title.uk).toBe('Нова Пошта по всій Україні')
  })
})

describe('similar pages in the menu', () => {
  it('finds a title that starts like another one', () => {
    expect(similarPages(['Доставка', 'Повернення', 'Про нас', 'Повернення товару'])).toEqual(['Повернення', 'Повернення товару'])
    expect(similarPages(['Про нас', 'Про доставку', ''])).toBeNull()
  })
})

it('offers the logo over the search only where a template has none', () => {
  const phone = THEME_GROUPS.find((g) => g.id === 'mobile')!.fields
  const has = (id: string) => themeFieldsFor(id, phone).some((f) => f.key === 'mbBrand')
  expect([has('classic'), has('warm')]).toEqual([true, false])
})
