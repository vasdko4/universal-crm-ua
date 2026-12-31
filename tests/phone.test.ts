import { describe, it, expect } from 'vitest'
import { normalizeUaPhone, formatUaPhoneDisplay, formatUaPhoneInput } from '@/lib/shop/phone'

describe('normalizeUaPhone', () => {
  it('normalizes full international format', () => {
    expect(normalizeUaPhone('+380671234567')).toBe('+380671234567')
    expect(normalizeUaPhone('380671234567')).toBe('+380671234567')
  })

  it('normalizes local formats', () => {
    expect(normalizeUaPhone('0671234567')).toBe('+380671234567')
    expect(normalizeUaPhone('671234567')).toBe('+380671234567')
    expect(normalizeUaPhone('80671234567')).toBe('+380671234567')
  })

  it('handles separators and spaces', () => {
    expect(normalizeUaPhone('+38 (067) 123-45-67')).toBe('+380671234567')
    expect(normalizeUaPhone('067 123 45 67')).toBe('+380671234567')
  })

  it('accepts the local 0 after the country code', () => {
    expect(normalizeUaPhone('+380 067 123 45 67')).toBe('+380671234567')
  })

  it('rejects a number with a missing digit', () => {
    expect(normalizeUaPhone('067123456')).toBeNull()
    expect(normalizeUaPhone('+380 06 712 34 56')).toBeNull()
  })

  it('rejects invalid numbers', () => {
    expect(normalizeUaPhone('12345')).toBeNull()
    expect(normalizeUaPhone('')).toBeNull()
    expect(normalizeUaPhone('abc')).toBeNull()
  })
})

describe('formatUaPhoneDisplay', () => {
  it('formats a normalized phone', () => {
    expect(formatUaPhoneDisplay('0671234567')).toBe('+380 (67) 123-45-67')
  })

  it('returns input unchanged when not parseable', () => {
    expect(formatUaPhoneDisplay('n/a')).toBe('n/a')
  })
})

describe('formatUaPhoneInput', () => {
  it('keeps the +380 prefix while typing', () => {
    expect(formatUaPhoneInput('+380')).toBe('+380')
    expect(formatUaPhoneInput('+380 6')).toBe('+380 6')
    expect(formatUaPhoneInput('+380 67 123 45 67')).toBe('+380 67 123 45 67')
  })

  it('normalizes pasted local and international numbers', () => {
    expect(formatUaPhoneInput('0671234567')).toBe('+380 67 123 45 67')
    expect(formatUaPhoneInput('380671234567')).toBe('+380 67 123 45 67')
    expect(formatUaPhoneInput('+38 (067) 123-45-67')).toBe('+380 67 123 45 67')
  })

  it('understands every usual way to type a number after the fixed prefix', () => {
    const type = (keys: string) => [...keys].reduce((v, k) => formatUaPhoneInput(v + k), '+380')
    for (const keys of ['0671234567', '671234567', '+380671234567', '380671234567', '80671234567']) {
      expect(type(keys), keys).toBe('+380 67 123 45 67')
    }
    expect(type('0382123456')).toBe('+380 38 212 34 56')
    expect(type('0800123456')).toBe('+380 80 012 34 56')
  })

  it('keeps the prefix clean when it is erased', () => {
    expect(formatUaPhoneInput('+38')).toBe('+380')
    expect(formatUaPhoneInput('+3')).toBe('+380')
  })

  it('caps at 9 national digits', () => {
    expect(formatUaPhoneInput('06712345678999')).toBe('+380 67 123 45 67')
  })
})
