import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

describe('a "show more" list after going back', () => {
  let goBack: () => void
  const location = { pathname: '/catalog', search: '' }
  beforeEach(() => {
    vi.resetModules()
    vi.stubGlobal('window', { location, addEventListener: (_: string, fn: () => void) => (goBack = fn) })
  })
  afterEach(() => vi.unstubAllGlobals())

  it('comes back after Back, and only on that address', async () => {
    const { rememberList, recallList, listShown } = await import('@/lib/shop/list-memory')
    rememberList('k', [1, 2])
    expect(recallList('k')).toBeUndefined()
    goBack()
    expect(recallList('k')).toEqual([1, 2])
    expect(recallList('other filters')).toBeUndefined()
    listShown()
    expect(recallList('k')).toBeUndefined()
    goBack()
    location.search = '?sort=new'
    expect(recallList('k')).toBeUndefined()
    location.search = ''
  })
})
