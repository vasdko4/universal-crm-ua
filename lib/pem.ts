/**
 * Rebuilds the line breaks of a PEM key. A one-line form field drops them on
 * paste, and environment files keep them as "\n"; OpenSSL reads neither.
 */
export function normalizePem(raw: string): string {
  const text = raw.replace(/\\n/g, '\n').trim()
  const m = /^-----BEGIN ([A-Z ]+)-----([\s\S]+)-----END \1-----$/.exec(text)
  if (!m) return text
  // An old-style encrypted key has header lines of its own: leave it alone.
  if (m[2].includes(':')) return text
  const body = m[2].replace(/\s+/g, '').match(/.{1,64}/g) ?? []
  return [`-----BEGIN ${m[1]}-----`, ...body, `-----END ${m[1]}-----`, ''].join('\n')
}
