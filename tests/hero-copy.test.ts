import { describe, it, expect } from 'vitest'
import { heroText } from '@/lib/shop/hero-text'
import { defaultHeroSlides } from '@/lib/shop/home-hero-slides'

describe('hero copy', () => {
  it('uses the correct Ukrainian COD spelling', () => {
    const slides = defaultHeroSlides('uk', 'До каталогу')
    const pay = slides.find((s) => s.tone === 'pay')
    expect(pay?.text).toContain('Накладений платіж')
    expect(pay?.text).not.toContain('Наложений')
  })

  it("keeps the owner's text about phones and headphones", () => {
    expect(heroText(' Смартфони та навушники зі знижкою ', 'x')).toBe('Смартфони та навушники зі знижкою')
    expect(heroText('Техніка, яка працює на вас', 'x')).toBe('x')
    expect(heroText('  ', 'x')).toBe('x')
  })
})
