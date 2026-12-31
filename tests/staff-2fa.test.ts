import { describe, it, expect } from 'vitest'
import {
  generateRecoveryCodes,
  generateTotpSecret,
  matchTotpStep,
  otpauthUrl,
  recoveryCodeHash,
  totpAt,
  twoFactorCookieValid,
  twoFactorCookieValue,
  verifyTotp,
} from '@/lib/staff-2fa'

describe('staff TOTP', () => {
  it('round-trips a code for the current window', () => {
    const secret = generateTotpSecret()
    expect(secret.length).toBeGreaterThan(10)
    const now = Date.UTC(2026, 8, 8, 12, 0, 5)
    const code = totpAt(secret, Math.floor(now / 1000))
    expect(code).toMatch(/^\d{6}$/)
    expect(verifyTotp(secret, code, now)).toBe(true)
    expect(verifyTotp(secret, '000000', now)).toBe(false)
  })

  it('accepts an adjacent 30s window', () => {
    const secret = generateTotpSecret()
    const now = Date.UTC(2026, 8, 8, 12, 0, 5)
    const prev = totpAt(secret, Math.floor(now / 1000) - 30)
    expect(verifyTotp(secret, prev, now)).toBe(true)
  })

  it('reports which 30s step a code belongs to', () => {
    const secret = generateTotpSecret()
    const now = Date.UTC(2026, 8, 8, 12, 0, 5)
    const step = Math.floor(now / 30_000)
    expect(matchTotpStep(secret, totpAt(secret, now / 1000), now)).toBe(step)
    expect(matchTotpStep(secret, totpAt(secret, now / 1000 - 30), now)).toBe(step - 1)
    expect(matchTotpStep(secret, 'abc', now)).toBeNull()
  })

  it('hashes recovery codes regardless of case, spaces and dash', () => {
    const codes = generateRecoveryCodes()
    expect(new Set(codes).size).toBe(8)
    expect(codes[0]).toMatch(/^[A-Z2-7]{5}-[A-Z2-7]{5}$/)
    expect(recoveryCodeHash(` ${codes[0].toLowerCase().replace('-', ' ')}`)).toBe(recoveryCodeHash(codes[0]))
    expect(recoveryCodeHash('123456')).toBeNull()
  })

  it('builds an otpauth URL', () => {
    const url = otpauthUrl({ secret: 'MFRGGZDFMZTWQ2LK', account: 'admin@store', issuer: 'Universal Magazine' })
    expect(url).toContain('otpauth://totp/')
    expect(url).toContain('secret=MFRGGZDFMZTWQ2LK')
  })

  it('HMACs the 2FA cookie to the current session', () => {
    const v = twoFactorCookieValue('user-1', 's3cret', 'sess-1')
    expect(twoFactorCookieValid('user-1', 's3cret', v, 'sess-1')).toBe(true)
    expect(twoFactorCookieValid('user-1', 's3cret', v, 'sess-2')).toBe(false)
    expect(twoFactorCookieValid('user-1', 's3cret', v)).toBe(false)
    expect(twoFactorCookieValid('user-1', 's3cret', 'nope', 'sess-1')).toBe(false)
    expect(twoFactorCookieValid('other', 's3cret', v, 'sess-1')).toBe(false)
  })
})
