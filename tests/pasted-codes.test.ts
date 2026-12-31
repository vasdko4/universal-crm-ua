import { createSign, generateKeyPairSync } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { normalizePem } from '@/lib/pem'
import { searchConsoleCode } from '@/lib/tracking-codes'

describe('pasted keys and codes', () => {
  const { privateKey } = generateKeyPairSync('rsa', {
    modulusLength: 2048,
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
    publicKeyEncoding: { type: 'spki', format: 'pem' },
  })
  const signs = (key: string) => createSign('RSA-SHA256').update('letter').sign(key).length > 0

  it('a DKIM key signs after a one-line field or an .env file ate its line breaks', () => {
    const flat = privateKey.replaceAll('\n', '')
    expect(() => signs(flat)).toThrow()
    for (const broken of [flat, privateKey.replaceAll('\n', ' '), privateKey.replaceAll('\n', String.raw`\n`), privateKey]) {
      expect(signs(normalizePem(broken))).toBe(true)
    }
  })

  it('leaves alone what is not a plain key', () => {
    expect(normalizePem('')).toBe('')
    expect(normalizePem(' some text ')).toBe('some text')
  })

  it('takes the Search Console code out of the whole tag', () => {
    expect(searchConsoleCode('<meta name="google-site-verification" content="abc_123" />')).toBe('abc_123')
    expect(searchConsoleCode('google-site-verification=abc_123')).toBe('abc_123')
    expect(searchConsoleCode(' abc_123 ')).toBe('abc_123')
  })
})
