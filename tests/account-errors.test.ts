import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { accountError } from '@/lib/i18n/account-errors'

describe('accountError', () => {
  it('knows every message of the account actions in both languages', () => {
    const src = readFileSync('app/actions/shop-auth.ts', 'utf8')
    const messages = [...src.matchAll(/(?:error: |_ERROR = )'([^']+)'/g)].map((m) => m[1])
    expect(messages.length).toBeGreaterThan(40)
    for (const m of messages) {
      expect(accountError(m, 'uk'), m).not.toBe(accountError(m, 'ru'))
      expect(accountError(m, 'uk'), m).not.toMatch(/[ыэёъ]/i)
      expect(accountError(m, 'ru'), m).not.toMatch(/[іїєґ]/i)
    }
  })

  it('leaves other texts alone', () => {
    expect(accountError('Custom', 'uk')).toBe('Custom')
    expect(accountError(undefined, 'ru')).toBeUndefined()
  })
})
