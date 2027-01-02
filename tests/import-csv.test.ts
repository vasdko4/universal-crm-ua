import { describe, it, expect } from 'vitest'
import { decodeFeedFile, feedItemRow, parseCSV, parseFeedNumber } from '@/lib/import-csv'

describe('parseCSV', () => {
  it('parses a simple ;-delimited file with Russian export headers', () => {
    const rows = parseCSV(
      '"Название (укр)";"Название (рус)";"Артикул";"Цена";"Остаток"\n' +
        '"Павербанк";"Павербанк";"PB-1";"1000";"5"',
    )
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({
      name_uk: 'Павербанк',
      name_ru: 'Павербанк',
      sku: 'PB-1',
      price: '1000',
      quantity: '5',
    })
  })

  it('keeps multiline quoted descriptions as a single row', () => {
    const csv =
      '"Название (укр)";"Артикул";"Цена";"Описание (укр)"\n' +
      '"Товар";"SKU-1";"100";"<p>Рядок 1</p>\n<p>Рядок 2</p>"\n' +
      '"Товар 2";"SKU-2";"200";"<p>Один рядок</p>"\n'
    const rows = parseCSV(csv)
    expect(rows).toHaveLength(2)
    expect(rows[0].description_uk).toBe('<p>Рядок 1</p>\n<p>Рядок 2</p>')
    expect(rows[0].sku).toBe('SKU-1')
    expect(rows[1].sku).toBe('SKU-2')
  })

  it('handles escaped quotes and delimiters inside quoted fields', () => {
    const rows = parseCSV('"name_uk";"price"\n"Каже ""супер""; товар";"100"')
    expect(rows).toHaveLength(1)
    expect(rows[0].name_uk).toBe('Каже "супер"; товар')
  })

  it('reads an inch mark as text, not as an open quote', () => {
    const rows = parseCSV('name_uk;sku;price\nТелевізор 42";TV-42;9000\nКабель; "C-1";50')
    expect(rows).toMatchObject([
      { name_uk: 'Телевізор 42"', sku: 'TV-42', price: '9000' },
      { name_uk: 'Кабель', sku: 'C-1', price: '50' },
    ])
  })

  it('auto-detects comma delimiter', () => {
    const rows = parseCSV('"name_uk","sku","price"\n"Товар","S1","10"')
    expect(rows).toHaveLength(1)
    expect(rows[0].sku).toBe('S1')
  })

  it('strips BOM and skips blank lines', () => {
    const rows = parseCSV('﻿"name_uk";"sku"\n\n"Товар";"S1"\n\n')
    expect(rows).toHaveLength(1)
    expect(rows[0].name_uk).toBe('Товар')
  })

  it('understands Ukrainian headers of a supplier and of the Prom cabinet', () => {
    expect(parseCSV('Артикул;Назва;Ціна;Кількість;Опис\nA-1;Стіл;2500;4;Дубовий')[0]).toMatchObject({
      sku: 'A-1', name_uk: 'Стіл', price: '2500', quantity: '4', description_uk: 'Дубовий',
    })
    expect(parseCSV('Код_товару,Назва_позиції,Назва_позиції_укр,Опис,Опис_укр,Ціна\nA-1,Стол,Стіл,Дубовый,Дубовий,2500')[0]).toMatchObject({
      sku: 'A-1', name_ru: 'Стол', name_uk: 'Стіл', description_ru: 'Дубовый', description_uk: 'Дубовий', price: '2500',
    })
  })

  it('returns [] for header-only or empty input', () => {
    expect(parseCSV('"a";"b"')).toEqual([])
    expect(parseCSV('')).toEqual([])
  })

  it('parses meta_description columns via English keys and Russian aliases', () => {
    const rows = parseCSV(
      '"name_uk";"sku";"price";"meta_description_uk";"Мета-описание (рус)"\n' +
        '"Товар";"S1";"100";"Купити Товар в PowerFox.";"Купить Товар в PowerFox."',
    )
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({
      meta_description_uk: 'Купити Товар в PowerFox.',
      meta_description_ru: 'Купить Товар в PowerFox.',
    })
  })
})

describe('parseFeedNumber', () => {
  it('reads the usual price formats and refuses ambiguous ones', () => {
    for (const [raw, value] of [
      ['1299.5', 1299.5], ['1 299,50', 1299.5], ['1\u00a0299', 1299], ['1.299,50', 1299.5], ['1,299.50', 1299.5], ['-5', -5],
    ] as const) {
      expect(parseFeedNumber(raw), raw).toBe(value)
    }
    for (const raw of ['', '1,299', 'abc', '12 грн', '1e5']) expect(parseFeedNumber(raw), raw).toBeNaN()
  })
})

describe('files from other programs', () => {
  const cp1251 = (text: string) =>
    Uint8Array.from([...text].map((ch) => {
      const code = ch.charCodeAt(0)
      if (code < 128) return code
      if (ch === 'і') return 0xb3
      return code - 0x410 + 0xc0
    })).buffer

  it('reads a CSV that Excel saved in windows-1251', () => {
    expect(parseCSV(decodeFeedFile(cp1251('name_uk;price\nКабелі;10')))[0].name_uk).toBe('Кабелі')
    expect(decodeFeedFile(new TextEncoder().encode('Кабелі').buffer)).toBe('Кабелі')
    expect(decodeFeedFile(cp1251('<?xml version="1.0" encoding="windows-1251"?><n>Чай</n>'))).toContain('Чай')
    expect(decodeFeedFile(new TextEncoder().encode('<?xml version="1.0" encoding="nope"?>Чай').buffer)).toContain('Чай')
  })

  it('drops the apostrophe our export puts before a formula sign', () => {
    const [row] = parseCSV('name_uk;sku;price\n"\'- набір";"\'+A1";5')
    expect(row).toMatchObject({ name_uk: '- набір', sku: '+A1' })
    expect(parseCSV("name_uk;price\n'90s;5")[0].name_uk).toBe("'90s")
  })

  it('understands the YML tags of a Prom export', () => {
    const offer = (tags: Record<string, string>, attrs: Record<string, string> = {}) =>
      feedItemRow((n) => tags[n] ?? '', (n) => attrs[n] ?? '')
    expect(offer({ name: 'Чайник', name_ua: 'Чайнік', vendorCode: 'A', price: '5', quantity_in_stock: '4' })).toMatchObject({
      name_uk: 'Чайнік', name_ru: 'Чайник', sku: 'A', quantity: '4',
    })
    expect(offer({ name: 'x' }, { available: 'false' }).quantity).toBe('0')
    expect(offer({ name: 'x' }, { available: 'true' })).toMatchObject({ quantity: '', available: 'true' })
  })
})
