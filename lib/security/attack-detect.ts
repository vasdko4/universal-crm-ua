/**
 * Attack-pattern detector for the request URL (path + query).
 *
 * Pure function, no I/O: proxy.ts runs it on every request, so it must be
 * cheap and must not fire on a normal shop. Shoppers search for anything
 * ("Velocity", "gospel", "JavaScript: the good parts"), category and product
 * slugs can be any word (/category/telescope), and a shop moved from
 * OpenCart or WordPress still gets old /index.php and /wp-content/uploads
 * links from Google. So a rule needs the operators of a payload, never a
 * bare word (tests/attack-detect.test.ts keeps both lists).
 *
 * The queries themselves are parametrized and React escapes output: this is
 * an extra layer that turns scanners away, not the thing that keeps SQL
 * injection out.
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
  /**
   * True when no person can send it by accident: the IP is banned at once.
   * Otherwise the request is refused and only repeats lead to a ban.
   */
  certain: boolean
}

/** Decodes one run of %XX; bytes that are not UTF-8 become Latin-1 characters. */
function decodeRun(run: string): string {
  try {
    return decodeURIComponent(run)
  } catch {
    return run.replace(/%([0-9a-f]{2})/gi, (_, hex: string) => String.fromCharCode(Number.parseInt(hex, 16)))
  }
}

/**
 * Decode percent-escapes a few rounds. A stray "%" stays as it is and does
 * not stop the rest from being decoded, or "?a=%&q=%3Cscript" would hide
 * the payload.
 */
function decodeRepeated(value: string): string {
  let out = value
  for (let i = 0; i < 3; i++) {
    const next = out.replace(/\+/g, ' ').replace(/(?:%[0-9a-f]{2})+/gi, decodeRun)
    if (next === out) break
    out = next
  }
  // A decoded zero byte is put back as text, so that rules can name it.
  return out.replaceAll('\0', '%00').toLowerCase()
}

// Files this engine never serves: it is Next.js, without PHP or WordPress.
const SCANNER_FILES = [
  /\/wp-(?:admin|login\.php|config[^/]*)(?:\/|$)/,
  /\/wp-(?:content|includes)\/.{0,200}\.php(?:\/|$)/,
  /\/(?:xmlrpc|config|configuration|phpinfo|shell|eval|setup|install|adminer)\.php(?:\.\w+)?(?:\/|$)/,
  /\/(?:phpmyadmin|adminer|cgi-bin)(?:\/|$)/,
  /\/\.(?:env[^/]*|git|svn|hg|aws|ssh|docker|htaccess|htpasswd|ds_store)(?:\/|$)/,
  /\/(?:backup\.(?:sql|zip|tar\.gz)|(?:dump|database|db)\.sql|web\.config|composer\.(?:json|lock)|package\.json)$/,
  /\/vendor\/phpunit(?:\/|$)/,
]

// Admin panels of other engines. Only at the root and only with their own
// sub-path: /telescope or /category/debug can be a page or a category.
const SCANNER_ROOTS =
  /^\/(?:actuator\/(?:env|health|heapdump|gateway|mappings|beans)|telescope\/requests|debug\/(?:default|pprof|vars)|_profiler\/|_ignition\/|server-status$)/

const SSTI = [
  /runtime\(?\)?\.exec|java\.lang\.|processbuilder\s*\(|\.getclass\s*\(/,
  /#(?:set|evaluate)\s*\(\s*\$/,
  /\$\{[^}]{0,120}(?:exec|runtime|process|system|getclass)[^}]{0,40}[(.]/,
  /\{\{[^}]{0,120}(?:constructor|__proto__|process\.|require\s*\()/,
  /freemarker\.template|__import__\s*\(|os\.system\s*\(|subprocess\.(?:popen|run|call|check_output)/,
]

const SQLI = [
  /\bunion\s+(?:all\s+)?select\b/,
  /\bselect\b[^=]{0,80}\bfrom\b[^=]{0,80}\bwhere\b/,
  /\binsert\s+into\s+\w+\s*(?:\(|values\b|select\b)/,
  /[;')]\s*(?:drop|truncate|alter)\s+table\b/,
  /\bdelete\s+from\s+\w+\s*(?:where\b|;|--)/,
  /\binformation_schema\b|\bpg_sleep\s*\(|\bsleep\s*\(\s*\d|\bbenchmark\s*\(\s*\d|\bwaitfor\s+delay\b/,
  /(['"])\s*(?:or|and)\s+(['"]?)\d+\2\s*=\s*\2?\d+/,
  /\bor\s+1\s*=\s*1\b/,
  /['"][\s)]{0,10}--\s{0,10}(?:$|&)/,
  /\/\*!?\d*\s*(?:union|select)\b/,
]

const XSS = [
  /<\s*(?:script|iframe|object|embed)\b/,
  /<\s{0,10}[a-z][^<>]{0,200}\bon[a-z]{3,20}\s{0,10}=/,
  /javascript\s*:\s*(?!void\b)[\w.$[\]]{1,60}\s*[(=`]/,
  /data\s*:\s*text\/html/,
  /\bon(?:error|load|click|mouseover|focus|toggle)\s*=\s*["']?\s*(?:alert|prompt|confirm|eval|fetch|document)\b/,
  /\balert\s*\(\s*document\./,
]

const TRAVERSAL = [/\/etc\/(?:passwd|shadow)\b|\b(?:boot|win)\.ini\b/, /\.\.[/\\]|\.\.;\/|%00/]

const RCE = [
  /[;|`]\s*(?:cat|curl|wget|bash|sh|nc)\s+[-/.h]/,
  /[;|`]\s*(?:id|whoami|uname)\s*(?:$|[;&|`])/,
  /\$\(\s*(?:curl|wget|cat|id|whoami|uname|bash|sh)\b/,
]

type Rule = { kind: AttackKind; re: RegExp[]; where: 'path' | 'any'; certain: boolean }

const RULES: Rule[] = [
  { kind: 'scanner-path', re: [...SCANNER_FILES, SCANNER_ROOTS], where: 'path', certain: true },
  { kind: 'ssti', re: SSTI, where: 'any', certain: true },
  { kind: 'traversal', re: TRAVERSAL, where: 'any', certain: false },
  { kind: 'sqli', re: SQLI, where: 'any', certain: false },
  { kind: 'xss', re: XSS, where: 'any', certain: false },
  { kind: 'rce', re: RCE, where: 'any', certain: false },
]

/**
 * Inspect a request URL. `pathname` and `search` come from
 * `request.nextUrl` (search includes the leading '?'). Returns the first
 * matching rule, or null for a legitimate shop request.
 */
export function detectAttack(pathname: string, search = ''): AttackHit | null {
  const path = decodeRepeated(pathname).replace(/^\/ru(?=\/)/, '')
  const whole = search ? `${path}${decodeRepeated(search)}` : path
  for (const rule of RULES) {
    const target = rule.where === 'path' ? path : whole
    for (const re of rule.re) {
      const match = re.exec(target)
      if (!match) continue
      const label = match[0].replace(/[^a-z0-9._/-]+/g, '').slice(0, 48)
      return { kind: rule.kind, pattern: `${rule.kind}:${label}`, certain: rule.certain }
    }
  }
  return null
}
