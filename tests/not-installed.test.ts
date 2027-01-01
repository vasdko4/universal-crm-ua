import { describe, expect, it } from 'vitest'
import { meansNotInstalled } from '@/lib/db/not-installed'

const pg = (code: string) => Object.assign(new Error('x'), { code })

describe('meansNotInstalled', () => {
  it('opens the wizard for an empty or unreachable-by-login database', () => {
    for (const code of ['42P01', '3D000', '28P01']) expect(meansNotInstalled(pg(code), true)).toBe(true)
    expect(meansNotInstalled(pg('ECONNREFUSED'), false)).toBe(true)
  })

  it('never opens it because a working database is down or busy', () => {
    for (const code of ['ECONNREFUSED', '57P01', '57P03', '53300', 'ETIMEDOUT']) {
      expect(meansNotInstalled(pg(code), true)).toBe(false)
    }
    expect(meansNotInstalled(new Error('timeout exceeded when trying to connect'), true)).toBe(false)
  })
})
