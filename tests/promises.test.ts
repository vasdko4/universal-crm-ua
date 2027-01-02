import { describe, expect, it } from 'vitest'
import { resolveHeroSlides } from '@/lib/shop/home-hero-slides'
import { deliveryPromise, honestSlides, paymentPromise, shopBenefits } from '@/lib/shop/promises'
import { DEFAULTS } from '@/lib/store-settings-normalize'

const m = (...codes: string[]) => codes.map((code) => ({ code }))

describe('what the shop promises', () => {
  it('names only the methods that are switched on', () => {
    expect(deliveryPromise('uk', m('nova_poshta', 'ukrposhta'))).toBe('Нова Пошта та Укрпошта по всій Україні')
    expect(deliveryPromise('uk', m('np_courier'))).toBe('Нова Пошта по всій Україні')
    expect(deliveryPromise('ru', m('courier'))).toBe('Курьером магазина')
    expect(paymentPromise('uk', m('online'))).toBe('Онлайн')
    expect(paymentPromise('uk', m('cod', 'requisites'))).toBe('Накладений платіж або за реквізитами')
    expect(paymentPromise('ru', m('cod', 'online', 'requisites'))).toBe('Наложенный платёж, по реквизитам или онлайн')
    expect(paymentPromise('uk', [])).toBe('Зручний спосіб на вибір')
  })

  it('replaces the texts of a fresh install and keeps the words of the owner', () => {
    const stock = DEFAULTS.homeBenefits.uk
    const shown = shopBenefits('uk', stock, m('ukrposhta'), m('online'))
    expect(shown.map((b) => b.text)).toEqual(['Укрпошта по всій Україні', stock[1].text, 'Онлайн', stock[3].text])
    const old = [{}, { text: 'Офіційна гарантія на всі товари' }, {}, { title: 'Підтримка 24/7', text: "Завжди на зв'язку та готові допомогти" }].map((b) => ({ title: '', text: '', iconUrl: '', ...b }))
    expect(shopBenefits('uk', old, [], []).slice(1)).toEqual(shopBenefits('uk', stock, [], []).slice(1))
    const own = stock.map((b) => ({ ...b, text: `Моє: ${b.title}`, iconUrl: '/i.png' }))
    expect(shopBenefits('uk', own, [], [])).toEqual(own)
  })

  it('drops built-in slides about methods that are off', () => {
    for (const locale of ['uk', 'ru'] as const) {
      const slides = resolveHeroSlides(locale, 'x', null)
      expect(honestSlides(slides, m('nova_poshta'), m('cod', 'requisites'))).toHaveLength(slides.length)
      expect(honestSlides(slides, m('courier'), m('online')).map((s) => s.tone)).toEqual(['warranty', 'catalog'])
    }
  })
})
