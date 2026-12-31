import { describe, expect, it, vi } from 'vitest'

const query = vi.hoisted(() => vi.fn())
vi.mock('@/lib/db', () => ({ pool: { query } }))

import { NextRequest } from 'next/server'
import { originForCsp } from '@/lib/net/storage-origin'
import { proxy } from '@/proxy'

describe('photo bucket in the CSP', () => {
  it('accepts only an https origin', () => {
    expect(originForCsp('https://cdn.example.com/shop/')).toBe('https://cdn.example.com')
    expect(originForCsp('http://cdn.example.com')).toBe('')
    expect(originForCsp("https://x.com; script-src 'unsafe-inline'")).toBe('')
    expect(originForCsp('https://*.example.com')).toBe('')
    expect(originForCsp('')).toBe('')
    expect(originForCsp(null)).toBe('')
  })

  it('allows photos from the bucket and asks the database once a minute', async () => {
    query.mockResolvedValue({ rows: [{ url: 'https://cdn.example.com' }] })
    const csp = async () => (await proxy(new NextRequest('http://localhost/'))).headers.get('content-security-policy') ?? ''
    const directive = (value: string) => value.split('; ').find((d) => d.startsWith('img-src'))
    expect(directive(await csp())).toMatch(/ https:\/\/cdn\.example\.com$/)
    await csp()
    expect(query).toHaveBeenCalledTimes(1)
  })
})
