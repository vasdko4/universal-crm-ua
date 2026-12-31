/**
 * The 9 digits after +380. They never start with 0: that is the 0 of the local
 * form (067…) typed after the prefix, or a number that is not complete yet.
 */
function nationalPart(digits: string): string | null {
  const national = digits.replace(/^0/, '')
  return /^[1-9]\d{8}$/.test(national) ? national : null
}

// Ukrainian phone normalization to +380XXXXXXXXX.
export function normalizeUaPhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, '')
  let national: string | null = null
  if (digits.startsWith('380') && digits.length >= 12) national = nationalPart(digits.slice(3))
  else if (digits.startsWith('80') && digits.length === 11) national = nationalPart(digits.slice(2))
  else if (digits.length === 9 || digits.length === 10) national = nationalPart(digits)
  return national && `+380${national}`
}

/** National 9-digit subscriber number, if the input looks like a UA number in progress. */
function uaNationalDigits(raw: string): string {
  let digits = raw.replace(/\D/g, '')
  // Backspace over the fixed prefix leaves "+38": nothing has been typed yet.
  if (/^\s*\+/.test(raw) && (digits === '3' || digits === '38')) return ''
  // The field already starts with +380, and people type 067…, 8067… or +38067…
  // after it. No area code begins with 0, 380 or 801–809.
  const prefix = /^(?:380|0|80(?=[1-9]))/
  while (prefix.test(digits)) digits = digits.replace(prefix, '')
  return digits.slice(0, 9)
}

/**
 * Live input mask for Ukrainian mobiles: +380 XX XXX XX XX.
 * Accepts paste of 067…, 380…, +380… and always keeps the +380 prefix.
 */
export function formatUaPhoneInput(raw: string): string {
  const national = uaNationalDigits(raw)
  let out = '+380'
  if (national.length > 0) out += ' ' + national.slice(0, 2)
  if (national.length > 2) out += ' ' + national.slice(2, 5)
  if (national.length > 5) out += ' ' + national.slice(5, 7)
  if (national.length > 7) out += ' ' + national.slice(7, 9)
  return out
}

export function formatUaPhoneDisplay(phone: string): string {
  const n = normalizeUaPhone(phone)
  if (!n) return phone
  // +380 (XX) XXX-XX-XX
  const d = n.slice(1) // 380XXXXXXXXX
  return `+${d.slice(0, 3)} (${d.slice(3, 5)}) ${d.slice(5, 8)}-${d.slice(8, 10)}-${d.slice(10, 12)}`
}
