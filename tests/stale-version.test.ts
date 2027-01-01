import { afterEach, describe, expect, it, vi } from 'vitest'
import { isMissingScript, recoverFromMissingScript } from '@/lib/stale-version'

const missing = Object.assign(new Error('Loading chunk 3503 failed.\n(error: https://shop.example/_next/static/chunks/3503-a.js)'), {
  name: 'ChunkLoadError',
})

describe('a page of the previous version', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('is told apart from other errors', () => {
    expect(isMissingScript(missing)).toBe(true)
    expect(isMissingScript(new Error('Loading CSS chunk 12 failed.'))).toBe(true)
    expect(isMissingScript(new TypeError('x is not a function'))).toBe(false)
  })

  it('opens a fresh copy once, and not for other errors', () => {
    const store = new Map<string, string>()
    const replace = vi.fn()
    vi.stubGlobal('sessionStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) })
    vi.stubGlobal('window', { location: { href: 'https://shop.example/catalog?q=a', replace } })
    recoverFromMissingScript(new Error('boom'))
    expect(replace).not.toHaveBeenCalled()
    recoverFromMissingScript(missing)
    recoverFromMissingScript(missing)
    expect(replace).toHaveBeenCalledOnce()
    expect(String(replace.mock.calls[0][0])).toMatch(/^https:\/\/shop\.example\/catalog\?q=a&_fresh=\w+$/)
  })
})
