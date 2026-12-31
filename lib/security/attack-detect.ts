/**
 * Attack-pattern detector for the request URL (path + query).
 *
 * Pure function, no I/O: proxy.ts runs it on every request, so it must be
 * cheap and must not fire on a normal shop. Product search, apostrophes in
 * names ("O'Brien"), Cyrillic queries, promo codes and ordinary filter
 * parameters are legitimate and covered by tests
 * (tests/attack-detect.test.ts). Every rule therefore needs a combination
 * that a shopper cannot produce by accident: a scanner-only path
 * (wp-config, .env, *.php — this engine serves no PHP), a template-engine
 * payload, or a SQL/XSS fragment with its operators intact.
 */

export type AttackKind =
  | 'scanner-path'
  | 'ssti'
  | 'sqli'
  | 'xss'
  | 'traversal'
  | 'rce'

export type AttackHit = {
  kind: AttackKind
  /** Short stable label stored as the ban reason, e.g. "scanner-path:wp-config". */
  pattern: string
}

/** Decode percent-escapes a few rounds; malformed escapes stay as-is. */
function decodeRepeated(value: string): string {
  let out = value
  for (let i = 0; i < 3; i++) {
    try {
      const next = decodeURIComponent(out.replace(/\+/g, ' '))
      if (next === out) break
      out = next
    } catch {
      break
    }
  }
  return out
}

// Paths only a scanner asks for. This engine is Next.js: it has no PHP
// files, no WordPress, no phpMyAdmin and never serves dotfiles, so any of
// these is an attack probe by definition.
const SCANNER_PATH =
  /(?:^|\/)(?:wp-admin|wp-login\.php|wp-config(?:\.php)?(?:\.\w+)?|wp-content|wp-includes|xmlrpc\.php|phpmyadmin|adminer(?:\.php)?|\.env(?:\.\w+)?|\.git|\\.svn|\\.aws|config\.php|configuration\.php|info\.php|phpinfo\.php|shell\.php|eval\.php|setup\.php|install\.php|backup\.(?:sql|zip|tar\.gz)|dump\.sql|database\.sql|\.htaccess|\.htpasswd|web\.config|composer\.(?:json|lock)|package\.json|server-status|actuator(?:\/|$)|telescope(?:\/|$)|debug(?:\/|$)|vendor\/phpunit)(?:\/|$|\?)/

const PHP_FILE = /\.php(?:\/|$|\?)/

const SSTI =
  /(?:runtime\.exec|java\.lang|processbuilder|#set\s*\(|#evaluate\s*\(|\$\{[^}]{0,120}(?:exec|runtime|process|system|getclass)|\{\{[^}]{0,120}(?:constructor|__proto__|process\.|require\s*\()|freemarker|velocity|ognl|spel|mvel|__import__\s*\(|os\.system\s*\(|subprocess)/

const SQLI =
  /(?:\bunion\s+(?:all\s+)?select\b|\bselect\b[^=]{0,80}\bfrom\b[^=]{0,80}\bwhere\b|\binsert\s+into\b|\bdrop\s+table\b|\bdelete\s+from\b|\binformation_schema\b|\bsleep\s*\(\s*\d|\bbenchmark\s*\(|\bwaitfor\s+delay\b|'\s*or\s+'?\d+'?\s*=\s*'?\d+|"\s*or\s+"?\d+"?\s*=\s*"?\d+|\bor\s+1\s*=\s*1\s*(?:--|#|;|\/\*)|'\s*(?:--|#)|\/\*!?\d*\s*(?:union|select|or)\b)/

const XSS =
  /(?:<\s*script\b|<\s*svg\b[^>]*\bon\w+\s*=|<\s*img\b[^>]*\bonerror\s*=|<\s*iframe\b|javascript\s*:|data\s*:\s*text\/html|\bon(?:error|load|click|mouseover|focus|toggle)\s*=\s*["']?\s*(?:alert|prompt|confirm|eval|fetch|document)|\balert\s*\(\s*document\.cookie)/

const TRAVERSAL =
  /(?:\.\.[/\\]|\.\.;|%2e%2e|\/etc\/passwd|\/etc\/shadow|boot\.ini|win\.ini|%00|\x00)/

const RCE =
  /(?:;\s*(?:cat|curl|wget|bash|sh|nc|id|whoami|uname)\b|\|\s*(?:cat|curl|wget|bash|sh|nc)\b|\$\(\s*(?:curl|wget|cat|id|whoami)|`\s*(?:curl|wget|cat|id|whoami)|\bcurl\s+https?:\/\/|\bwget\s+https?:\/\/)/

const RULES: { kind: AttackKind; re: RegExp; where: 'path' | 'any' }[] = [
  { kind: 'scanner-path', re: SCANNER_PATH, where: 'path' },
  { kind: 'scanner-path', re: PHP_FILE, where: 'path' },
  { kind: 'traversal', re: TRAVERSAL, where: 'any' },
  { kind: 'ssti', re: SSTI, where: 'any' },
  { kind: 'sqli', re: SQLI, where: 'any' },
  { kind: 'xss', re: XSS, where: 'any' },
  { kind: 'rce', re: RCE, where: 'any' },
]

/**
 * Inspect a request URL. `pathname` and `search` come from
 * `request.nextUrl` (search includes the leading '?'). Returns the first
 * matching rule, or null for a legitimate shop request.
 */
export function detectAttack(pathname: string, search = ''): AttackHit | null {
  const rawPath = pathname.toLowerCase()
  const path = decodeRepeated(rawPath)
  const whole = decodeRepeated(`${rawPath}${search.toLowerCase()}`)
  for (const rule of RULES) {
    const target = rule.where === 'path' ? path : whole
    const match = rule.re.exec(target)
    if (match) {
      const label = match[0].replace(/[^a-z0-9._/-]+/g, '').slice(0, 48)
      return { kind: rule.kind, pattern: `${rule.kind}:${label}` }
    }
  }
  return null
}
