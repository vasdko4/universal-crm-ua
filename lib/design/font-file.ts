/** What a font file is, by its own bytes: the name and the type sent by the browser prove nothing. */

export type FontFormat = 'woff2' | 'woff' | 'ttf' | 'otf'
export type FontFile = { format: FontFormat; variable: boolean }

const SIGNATURES: Record<string, FontFormat> = { wOF2: 'woff2', wOFF: 'woff', OTTO: 'otf', '\0\x01\0\0': 'ttf', true: 'ttf' }
/** Places of "fvar", "glyf" and "loca" among the short names of WOFF2 tables. */
const FVAR = 47
const GLYF = 10
const LOCA = 11
const MAX_TABLES = 200

const tag = (bytes: Uint8Array, at: number) => String.fromCharCode(...bytes.subarray(at, at + 4))
const u16 = (bytes: Uint8Array, at: number) => (bytes[at] << 8) | bytes[at + 1]
const u32 = (bytes: Uint8Array, at: number) => u16(bytes, at) * 65536 + u16(bytes, at + 2)

/** Null when the file is not a font. `variable`: one file with every weight (it has the "fvar" table). */
export function readFont(bytes: Uint8Array): FontFile | null {
  if (bytes.length < 100) return null
  const format = SIGNATURES[tag(bytes, 0)]
  if (!format) return null
  const web = format === 'woff' || format === 'woff2'
  // A web font says how long it is: a cut file would show nothing.
  if (web && u32(bytes, 8) !== bytes.length) return null
  const count = u16(bytes, web ? 12 : 4)
  if (count === 0 || count > MAX_TABLES) return null
  const names = format === 'woff2' ? woff2Tables(bytes, count) : plainTables(bytes, count, web ? 44 : 12, web ? 20 : 16)
  return names && { format, variable: names.includes('fvar') }
}

function plainTables(bytes: Uint8Array, count: number, from: number, size: number): string[] | null {
  if (from + count * size > bytes.length) return null
  const names = Array.from({ length: count }, (_, i) => tag(bytes, from + i * size))
  return names.includes('cmap') ? names : null
}

function woff2Tables(bytes: Uint8Array, count: number): string[] | null {
  const names: string[] = []
  let at = 48
  const skipNumber = () => {
    while (bytes[at] & 0x80) at++
    at++
  }
  for (let i = 0; i < count; i++) {
    if (at >= bytes.length) return null
    const flags = bytes[at++]
    const known = flags & 0x3f
    if (known === 0x3f) {
      names.push(tag(bytes, at))
      at += 4
    } else {
      names.push(known === FVAR ? 'fvar' : '')
    }
    skipNumber()
    const version = flags >> 6
    const changed = known === GLYF || known === LOCA ? version === 0 : version !== 0
    if (changed) skipNumber()
  }
  return names
}
