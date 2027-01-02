import { afterEach, describe, expect, it, vi } from 'vitest'
import { readStored, writeStored } from '@/lib/browser-storage'

afterEach(() => vi.unstubAllGlobals())

describe('storage of the browser', () => {
  it('keeps values for the page when the browser forbids site data', () => {
    vi.stubGlobal('window', { get localStorage() { throw new Error('SecurityError') } })
    expect(readStored('a')).toBeNull()
    writeStored('a', '1')
    expect(readStored('a')).toBe('1')
  })
  it('uses localStorage when there is one', () => {
    const kept = new Map<string, string>()
    vi.stubGlobal('window', { localStorage: { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => kept.set(k, v) } })
    writeStored('b', '2')
    expect([kept.get('b'), readStored('b')]).toEqual(['2', '2'])
  })
})
