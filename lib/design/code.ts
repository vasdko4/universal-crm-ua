/**
 * CSS written by the owner. It goes to the page as it is, so what could leave
 * the style sheet or call another site is refused, not repaired: the owner sees
 * the reason in the editor and the shop keeps working without it.
 */

export const MAX_CODE = 30_000
export type CodeProblem = 'braces' | 'import' | 'outside'

/** Escapes like `\75rl(` read as the browser reads them. */
const unescapeCss = (css: string) =>
  css
    .replace(/\\([0-9a-f]{1,6})\s?/gi, (_, hex: string) => {
      const code = Number.parseInt(hex, 16)
      return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : ''
    })
    .replace(/\\(.)/g, '$1')

const withoutComments = (css: string) => css.replace(/\/\*[\s\S]*?(?:\*\/|$)/g, ' ')

/** An unclosed string, comment or block would swallow the rules after it. */
function isBalanced(css: string): boolean {
  let depth = 0
  let quote = ''
  for (let i = 0; i < css.length; i++) {
    const c = css[i]
    if (c === '\\') i++
    else if (quote) {
      if (c === '\n') return false
      if (c === quote) quote = ''
    } else if (c === '"' || c === "'") quote = c
    else if (c === '/' && css[i + 1] === '*') {
      const end = css.indexOf('*/', i + 2)
      if (end < 0) return false
      i = end + 1
    } else if (c === '{') depth++
    else if (c === '}' && --depth < 0) return false
  }
  return depth === 0 && !quote
}

export function codeProblem(css: string): CodeProblem | null {
  if (!isBalanced(css)) return 'braces'
  // Checked both with comments and without: `/*` inside a string is not a comment.
  const readings = [css, withoutComments(css)].map((text) => unescapeCss(text).toLowerCase())
  if (readings.some((text) => text.includes('@import'))) return 'import'
  // The browser drops tabs and line breaks inside an address, so they are dropped here too.
  // Runs of spaces are cut to one: this is checked on every page view and must stay linear.
  const addresses = readings.map((text) => text.replace(/[\t\n\r\f]/g, '').replace(/\s+/g, ' ').replace(/url\( ?(["']?)data:image\/[^"'()]*\1 ?\)/g, ''))
  const isOutside = (text: string) =>
    /url\( ?["']? ?(?:[a-z][a-z0-9+.-]*:|[/\\]{2})/.test(text) || /["'] ?(?:(?:https?|ftp|wss?|blob|data):|[/\\]{2})/.test(text)
  return addresses.some(isOutside) ? 'outside' : null
}

/** What the page prints; nothing at all when the code is broken. */
export function codeCss(css: string | undefined): string {
  if (!css?.trim() || codeProblem(css)) return ''
  // `(width < 600px)` stays; anything that could close the style element does not.
  return css.replace(/<(?=[/!?a-z])/gi, String.raw`\3c `)
}

export const cleanCode = (raw: unknown): string => (typeof raw === 'string' ? raw.slice(0, MAX_CODE) : '')
