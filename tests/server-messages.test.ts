import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { serverMessage } from '@/lib/i18n/server-messages'

describe('serverMessage', () => {
  it('shows a message in the language of the interface, whichever the server used', () => {
    expect(serverMessage('Товар не найден', 'uk')).toBe('Товар не знайдено')
    expect(serverMessage('Товар не знайдено', 'ru')).toBe('Товар не найден')
    expect(serverMessage('Товар не знайдено', 'uk')).toBe('Товар не знайдено')
    expect(serverMessage("Ім'я обов’язкове", 'ru')).toBe('Имя обязательно')
  })

  it('keeps the values inside the text', () => {
    expect(serverMessage('Возврат 10.00 UAH выполнен через шлюз', 'uk')).toBe('Повернення 10.00 UAH виконано через шлюз')
    expect(serverMessage('Лист «Чек» надіслано на a@b.c', 'ru')).toBe('Письмо «Чек» отправлено на a@b.c')
    expect(serverMessage('Something else $&', 'ru')).toBe('Something else $&')
  })

  it('knows every message the admin actions return', () => {
    // Storefront actions answer in the shopper's language themselves.
    const storefront = ['shop-auth.ts', 'shop.ts']
    const missing: string[] = []
    for (const file of readdirSync('app/actions').filter((f) => !storefront.includes(f))) {
      for (const line of readFileSync(join('app/actions', file), 'utf8').split('\n')) {
        if (/^\s*(\/\/|\*)/.test(line)) continue
        for (const m of line.matchAll(/(?:\b(?:error|message)\s*:\s*|new Error\()('(?:[^'\\]|\\.)*'|"[^"]*"|`[^`]*`)/g)) {
          const text = m[1].slice(1, -1).replace(/\\'/g, "'").replace(/\$\{.*?\}(?![^{]*\})/g, '7')
          if (!/[а-яіїєґ]/i.test(text)) continue
          if (serverMessage(text, 'uk') === text && serverMessage(text, 'ru') === text) missing.push(`${file}: ${text}`)
        }
      }
    }
    expect(missing).toEqual([])
  })
})
