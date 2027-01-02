import { NextResponse } from 'next/server'
import { sql, type SQL, type SQLWrapper } from 'drizzle-orm'

export function ok(data: unknown, meta?: Record<string, unknown>) {
  return NextResponse.json({ success: true, data, ...(meta ? { meta } : {}) })
}

export function fail(message: string, status = 400) {
  return NextResponse.json({ success: false, error: message }, { status })
}

/** Positive integer path/query id. Rejects '', 'abc', '0', negatives, decimals. */
export function parsePositiveInt(value: string | null | undefined): number | null {
  if (value == null || value === '') return null
  if (!/^\d+$/.test(value)) return null
  const n = Number(value)
  if (!Number.isSafeInteger(n) || n < 1) return null
  return n
}

/** Safe list page. Infinity / NaN / negatives become fallback (default 1). */
export function parsePage(value: string | number | null | undefined, fallback = 1): number {
  if (typeof value === 'number') {
    if (!Number.isFinite(value) || value < 1) return fallback
    return Math.min(Math.floor(value), 1_000_000)
  }
  return parsePositiveInt(value) ?? fallback
}

/**
 * Clamp a dashboard `days` window. In Postgres `LIMIT -1` means "no limit"
 * and huge intervals turn chart queries into full-table scans, so bound both.
 */
export function normDays(days: unknown): number {
  const n = typeof days === 'number' && Number.isFinite(days) ? Math.floor(days) : 30
  return Math.min(730, Math.max(1, n))
}

/** Clamp a dashboard `limit` (1..100). */
export function normLimit(limit: unknown, fallback = 10): number {
  const n = typeof limit === 'number' && Number.isFinite(limit) ? Math.floor(limit) : fallback
  return Math.min(100, Math.max(1, n))
}

/** Strip NUL / other C0 controls so Postgres LIKE/ilike cannot 500. Only spaces = no search at all. */
export function sanitizeSearch(raw: string): string {
  return raw.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, 200)
}

/**
 * Escape LIKE wildcards so a literal `%` or `_` in the search term can't turn
 * into "match everything". BUGFIX: searching for `%` used to return the whole
 * table. Use together with ESCAPE '\\' in the SQL/pattern.
 */
export function escapeLikeWildcards(s: string): string {
  return s.replace(/[\\%_]/g, (ch) => `\\${ch}`)
}

/**
 * ILIKE with an explicit ESCAPE clause — pair with escapeLikeWildcards() so
 * user-typed `%`/`_` stay literal. Drizzle's ilike() emits no ESCAPE clause.
 */
export function ilikeEscaped(column: SQLWrapper, pattern: string): SQL {
  return sql`${column} ILIKE ${pattern} ESCAPE '\\'`
}

/**
 * Matches a phone however it is typed: "050 123-45-67" finds +380501234567.
 * Undefined (no condition) when the text is not a phone number.
 */
export function phoneMatches(column: SQLWrapper, search: string): SQL | undefined {
  if (!/^[+\d\s().-]+$/.test(search)) return undefined
  const digits = search.replace(/\D/g, '')
  if (digits.length < 5) return undefined
  return sql`regexp_replace(${column}, '\\D', '', 'g') LIKE ${`%${digits}%`}`
}

/**
 * Normalize page/pageSize for list actions. BUGFIX: unvalidated pagination
 * (page = -3, pageSize = 1e9) produced negative OFFSETs / huge payloads and
 * 500s on direct server-action calls. Clamps to 1..100 per page. The page has
 * the same ceiling as parsePage: with 100, products past the first thousand
 * could not be opened in the admin list.
 */
export function normPageParams(
  page: unknown,
  pageSize: unknown,
  defaultSize = 10,
): { page: number; pageSize: number } {
  const p = typeof page === 'number' && Number.isFinite(page) ? Math.floor(page) : 1
  const ps = typeof pageSize === 'number' && Number.isFinite(pageSize) ? Math.floor(pageSize) : defaultSize
  return { page: Math.min(1_000_000, Math.max(1, p)), pageSize: Math.min(100, Math.max(1, ps)) }
}

const MAX_PAGE_SIZE = 100
const DEFAULT_PAGE_SIZE = 10

export function parseListParams(url: string) {
  const { searchParams } = new URL(url)
  let error: string | null = null

  const pageRaw = searchParams.get('page')
  let page = 1
  if (pageRaw != null && pageRaw !== '') {
    const parsed = parsePositiveInt(pageRaw)
    if (parsed == null) error = 'Некорректный page'
    else page = parsed
  }

  const pageSizeRaw = searchParams.get('pageSize')
  let pageSize = DEFAULT_PAGE_SIZE
  if (pageSizeRaw != null && pageSizeRaw !== '') {
    const parsed = parsePositiveInt(pageSizeRaw)
    if (parsed == null || parsed > MAX_PAGE_SIZE) error = error ?? 'Некорректный pageSize'
    else pageSize = parsed
  }

  const search = sanitizeSearch(searchParams.get('search') ?? searchParams.get('q') ?? '')
  const status = searchParams.get('status') ?? 'all'
  return { page, pageSize, search, status, searchParams, error }
}

/** Default cap for anonymous JSON routes (track, reviews, webhooks). */
export const MAX_JSON_BODY_BYTES = 64 * 1024

/** PostgreSQL text holds no zero characters: one sent on purpose turned every answer into a 500. */
const parseJson = (raw: string): unknown =>
  raw.includes('\\u0000')
    ? JSON.parse(raw, (_, value) => (typeof value === 'string' ? value.replaceAll('\0', '') : value))
    : JSON.parse(raw)

/**
 * Parse a JSON body without using Request.json().
 * Next.js App Router can surface SyntaxError from json() as an uncaught 500
 * ("Unexpected token...") before a route-level try/catch runs.
 *
 * Rejects bodies over `maxBytes` (FIX-34) so self-hosted Node cannot be
 * forced to buffer an unbounded payload into memory.
 */
export async function readJson<T>(
  req: Request,
  maxBytes = MAX_JSON_BODY_BYTES,
): Promise<T | null> {
  try {
    const declared = Number(req.headers.get('content-length') ?? '')
    if (Number.isFinite(declared) && declared > maxBytes) return null

    const reader = req.body?.getReader()
    if (!reader) {
      const raw = await req.text()
      if (raw.length > maxBytes) return null
      if (!raw.trim()) return null
      return parseJson(raw) as T
    }

    const chunks: Uint8Array[] = []
    let total = 0
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      if (value) {
        total += value.byteLength
        if (total > maxBytes) {
          try {
            await reader.cancel()
          } catch {
            /* ignore */
          }
          return null
        }
        chunks.push(value)
      }
    }
    const raw = new TextDecoder().decode(concatBytes(chunks, total))
    if (!raw.trim()) return null
    return parseJson(raw) as T
  } catch {
    return null
  }
}

function concatBytes(chunks: Uint8Array[], total: number): Uint8Array {
  const out = new Uint8Array(total)
  let offset = 0
  for (const chunk of chunks) {
    out.set(chunk, offset)
    offset += chunk.byteLength
  }
  return out
}
