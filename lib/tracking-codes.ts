/** What the owner pastes for Search Console: the code itself or the whole meta tag. */
export function searchConsoleCode(raw: string): string {
  const v = raw.trim()
  return /\bcontent\s*=\s*["']([^"']+)["']/i.exec(v)?.[1].trim() ?? v.replace(/^google-site-verification\s*=\s*/i, '')
}
