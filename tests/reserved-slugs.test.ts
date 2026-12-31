import { readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { isReservedPageSlug } from '@/lib/shop/reserved-slugs'
import { storefrontAuthShortcut } from '@/lib/shop/auth-shortcuts'

const NOT_ROUTES = new Set(['actions', '(shop)', '[slug]'])
const folders = (dir: string) =>
  readdirSync(dir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !NOT_ROUTES.has(d.name))
    .map((d) => d.name)

describe('reserved page addresses', () => {
  it('covers every route and public folder', () => {
    const names = [...folders('app'), ...folders('app/(shop)'), ...folders('public')]
    expect(names).toContain('catalog')
    expect(names.filter((n) => !isReservedPageSlug(n))).toEqual([])
  })

  it('covers the short account links', () => {
    for (const slug of ['login', 'register', 'signup']) {
      expect(storefrontAuthShortcut(`/${slug}`)).not.toBeNull()
      expect(isReservedPageSlug(slug)).toBe(true)
    }
  })

  it('leaves ordinary names free', () => {
    expect(isReservedPageSlug('delivery')).toBe(false)
    expect(isReservedPageSlug('catalog-2026')).toBe(false)
  })
})
