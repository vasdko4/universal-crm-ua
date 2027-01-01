import { describe, expect, it } from 'vitest'
import { normalizeDesign } from '@/lib/design/config'
import { PRESETS } from '@/lib/design/presets'
import { facetLabel, parseCharFilters, serializeCharFilters } from '@/lib/shop/catalog-search'
import { fits, productDimensions, sideOfFacet, SIZE_RANGES, sizeRange } from '@/lib/shop/dimensions'
import { isTemplateId } from '@/lib/shop/templates'

const sizes = (...rows: [string, string][]) => productDimensions(rows.map(([name, value]) => ({ name, value })))

describe('sizes of furniture', () => {
  it('are read however the shop writes them', () => {
    expect(sizes(['Ширина', '120 см'], ['Высота', '75,5'], ['Глибина', '60'])).toEqual({ width: 120, height: 75.5, depth: 60 })
    expect(sizes(['Ширина, мм', '1200'], ['Загальна висота', '0,75 м'], ['Довжина (см)', '212'])).toEqual({ width: 120, height: 75, length: 212 })
    // No unit at all: nobody makes a wardrobe 22 metres high.
    expect(sizes(['Ширина', '1600'], ['Висота', '2200'])).toEqual({ width: 160, height: 220 })
    expect(sizes(['Габарити (ШхВхГ)', '120х75х60 см'])).toEqual({ width: 120, height: 75, depth: 60 })
    expect(sizes(['Размеры, мм', '1200*600*750 (Ш*Г*В)'])).toEqual({ width: 120, depth: 60, height: 75 })
    expect(sizes(['Розміри (ШхВхГ)', '1800х2200х350'])).toEqual({ width: 180, height: 220, depth: 35 })
  })

  it('never take a part for the whole', () => {
    expect(sizes(['Ширина спального місця', '160 см'], ['Висота сидіння', '45 см'], ['Глибина шухляди', '30'])).toEqual({})
    // Nothing says which number is the width.
    expect(sizes(['Розмір', '120х60'], ['Розмір', 'XL'], ['Ширина', 'різна'], ['Ширина', '0'], ['Ширина', '900 м'])).toEqual({})
    // A separate row is more exact than the joint one.
    expect(sizes(['Габарити (ШхВ)', '100х50 см'], ['Ширина', '102 см'])).toEqual({ width: 102, height: 50 })
  })

  it('fall into one range, the edge into the smaller', () => {
    expect([1, 40, 40.1, 80, 250, 250.1].map(sizeRange)).toEqual(['до 40 см', 'до 40 см', '40–60 см', '60–80 см', '200–250 см', '> 250 см'])
    expect(new Set(SIZE_RANGES).size).toBe(SIZE_RANGES.length)
  })

  it('compare only what both sides know', () => {
    const piece = { width: 120, height: 75, depth: 60 }
    expect(fits(piece, { width: 120, height: 80, depth: 60 })).toEqual({ compared: 3, tight: [] })
    expect(fits(piece, { width: 119, depth: 50, length: 10 })).toEqual({ compared: 2, tight: ['width', 'depth'] })
    expect(fits(piece, { width: 0 })).toEqual({ compared: 0, tight: [] })
  })
})

describe('filters of a furniture shop', () => {
  it('survive the address of the page', () => {
    const chosen = SIZE_RANGES.slice(0, 1).concat('> 250 см').map((value) => ({ name: 'Ширина', value })).concat({ name: 'Матеріал оббивки', value: 'Велюр' })
    expect(parseCharFilters(serializeCharFilters(chosen))).toEqual(chosen)
  })

  it('are named in the language of the page', () => {
    expect(facetLabel('Висота', 'ru')).toBe('Высота')
    expect(facetLabel('материал обивки', 'uk')).toBe('Матеріал оббивки')
    expect(sideOfFacet('Ширина спального місця')).toBeUndefined()
  })
})

describe('ready furniture shop', () => {
  it('brings a template and settings the constructor accepts as they are', () => {
    const kit = PRESETS.find((p) => p.id === 'furniture')!.kit!
    expect(isTemplateId(kit.template)).toBe(true)
    expect(normalizeDesign({ shop: kit.shop, template: kit.template })).toMatchObject({ template: kit.template, shop: kit.shop })
  })
})
