import { expect, it } from 'vitest'
import { resolveHeroSlides } from '@/lib/shop/home-hero-slides'

const text = { badge: '', title: '', text: '', cta: '' }
const link = (href: string, locale: 'uk' | 'ru') => resolveHeroSlides(locale, 'До каталогу', [{ image: '', href, uk: text, ru: text }])[0].href

it('a slide leads where the owner said, in the language of the visitor', () => {
  expect(link('/category/krisla', 'uk')).toBe('/category/krisla')
  expect(link(' /category/krisla ', 'ru')).toBe('/ru/category/krisla')
  expect(link('/ru/category/krisla', 'uk')).toBe('/category/krisla')
  expect(link('https://example.com/a', 'ru')).toBe('https://example.com/a')
  for (const wrong of ['', 'krisla', 'javascript:alert(1)', '//evil.example']) expect(link(wrong, 'uk')).toBe('/catalog')
})
