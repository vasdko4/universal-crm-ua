import { describe, expect, it } from 'vitest'
import { redirectPastLastPage } from '@/lib/api/last-page'
import { parseWeightKg } from '@/lib/delivery/ttn'

/** Address redirect() was called with, or null. */
function target(params: Record<string, string | undefined>, page: number, totalPages: number): string | null {
  try {
    redirectPastLastPage('/admin/pages', params, page, totalPages)
    return null
  } catch (e) {
    return String((e as { digest?: string }).digest).split(';')[2]
  }
}

describe('redirectPastLastPage', () => {
  it('leaves a page that exists alone, the empty first one included', () => {
    expect(target({ page: '2' }, 2, 2)).toBeNull()
    expect(target({}, 1, 0)).toBeNull()
  })
  it('goes to the last page and keeps the filters', () => {
    expect(target({ q: 'a b', status: 'draft', page: '3' }, 3, 2)).toBe('/admin/pages?q=a+b&status=draft&page=2')
    expect(target({ status: undefined, page: '2' }, 2, 1)).toBe('/admin/pages')
    expect(target({ q: 'x', page: '9' }, 9, 0)).toBe('/admin/pages?q=x')
  })
})

describe('parseWeightKg', () => {
  it('reads a comma as the decimal separator', () => {
    expect(parseWeightKg('1,5')).toBe(1.5)
    expect(parseWeightKg(' 0.5 ')).toBe(0.5)
  })
  it('refuses what is not a weight', () => {
    for (const bad of ['', '0', '-1', 'abc', undefined, null]) expect(parseWeightKg(bad)).toBeNull()
  })
})
