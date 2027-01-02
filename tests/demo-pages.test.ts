import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

describe('demo data', () => {
  it('keeps Russian out of the Ukrainian columns of pages and article categories', () => {
    const seed = readFileSync('db/seed.sql', 'utf8')
    for (const title of ['О компании', 'Доставка и оплата', 'Контакты']) expect(seed).toContain(`, '${title}', '`)
    expect(seed).not.toMatch(/INSERT INTO "pages"[^\n]*VALUES \(\d+, '[^']*[ыэъё][^']*'/i)
    expect(seed).not.toMatch(/INSERT INTO "article_categories"[^\n]*VALUES \(\d+, '[^']*[ыэъё][^']*'/i)
  })

  it('does not count reading the session per address', () => {
    expect(readFileSync('lib/auth.ts', 'utf8')).toContain("'/get-session': false")
  })
})
