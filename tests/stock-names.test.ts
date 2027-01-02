import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { stockName } from '@/lib/i18n/admin/stock-names'

describe('names the install writes', () => {
  const seed = readFileSync('db/seed.sql', 'utf8')
  const named = [...seed.matchAll(/INSERT INTO "(?:roles|payment_methods)" .*VALUES \(\d+, '\w+', '([^']+)'(?:, '([^'[{]+)')?/g)]
    .flatMap((m) => [m[1], m[2]])
    .filter(Boolean)

  it('are Russian in a Russian admin', () => {
    expect(named.length).toBeGreaterThan(8)
    expect(named.filter((n) => /[іїєґ]/i.test(stockName(n, 'ru')))).toEqual([])
  })

  it('stay as they are in Ukrainian, and when the owner typed them', () => {
    expect(stockName('Покупець', 'uk')).toBe('Покупець')
    expect(stockName('Мій бухгалтер', 'ru')).toBe('Мій бухгалтер')
  })
})
