import { createHash } from 'node:crypto'
import { isRateLimited } from '@/lib/api/rate-limit'
import { pool } from '@/lib/db'
import { decryptSecret, encryptSecret } from '@/lib/secrets'

/**
 * Keys of Google for address suggestions, each with its own daily limit. They are used in turn:
 * the next one when the first is spent or refused. Stored as JSON text in `config.googleKeys` of
 * the courier; the single `apiKey` + `googleDaily` of older versions reads as a list of one.
 */
type Stored = { id: string; key: string; end: string; daily: number }
export type GoogleKey = { id: string; key: string; daily: number }
/** What the admin form sees and sends back: `key` only when it has just been typed. */
export type GoogleKeyRow = { id?: string; end?: string; daily: number; key?: string }

export const GOOGLE_DAILY_DEFAULT = 300
const MAX_DAILY = 999_999
const DAY = 86_400_000
const SCOPE = 'courier-google'
const REST = 10 * 60_000

type Method = { code?: string; config?: unknown } | undefined
const isDaily = (n: unknown): n is number => Number.isInteger(n) && Number(n) >= 0 && Number(n) <= MAX_DAILY
const isKey = (key: string) => /^[\w-]{20,100}$/.test(key)
/** The same key is always the same row: taking it out and back does not start its limit anew. */
const idOf = (key: string) => createHash('sha256').update(`google-key:${key}`).digest('hex').slice(0, 16)

function open(secret: unknown): string {
  try {
    return decryptSecret(secret).trim()
  } catch {
    return ''
  }
}

function storedKeys(method: Method): Stored[] {
  const c = (method?.config ?? {}) as Record<string, unknown>
  if (c.googleKeys) {
    try {
      const list = JSON.parse(String(c.googleKeys)) as Stored[]
      return list.filter((k) => k && typeof k.id === 'string' && typeof k.key === 'string' && isDaily(k.daily))
    } catch {
      return []
    }
  }
  if (!c.apiKey) return []
  const key = open(c.apiKey)
  const daily = Number(String(c.googleDaily ?? '').trim() || GOOGLE_DAILY_DEFAULT)
  return [{ id: key ? idOf(key) : 'old', key: String(c.apiKey), end: key.slice(-4), daily: isDaily(daily) ? daily : GOOGLE_DAILY_DEFAULT }]
}

export const hasGoogleKeys = (method: Method) => storedKeys(method).length > 0

/** For the server only. A key that can no longer be read is left out. */
export const googleKeys = (method: Method): GoogleKey[] =>
  storedKeys(method).flatMap(({ id, key, daily }) => {
    const plain = open(key)
    return plain ? [{ id, key: plain, daily }] : []
  })

/** The list for the browser, without the keys. */
export const keysForForm = (method: Method): string =>
  JSON.stringify(storedKeys(method).map(({ id, end, daily }) => ({ id, end, daily }) satisfies GoogleKeyRow))

/** The form's list over the stored one, ready for the database. */
export function mergeGoogleKeys(method: Method, sent: string): { ok: true; value: string } | { ok: false; error: string } {
  let rows: GoogleKeyRow[]
  try {
    rows = JSON.parse(sent)
    if (!Array.isArray(rows)) throw new Error()
  } catch {
    return { ok: false, error: 'Некорректный список ключей Google' }
  }
  const old = new Map(storedKeys(method).map((k) => [k.id, k]))
  const next = new Map<string, Stored>()
  for (const row of rows) {
    const daily = row?.daily
    if (!isDaily(daily)) return { ok: false, error: 'Укажите количество запросов целым числом' }
    const typed = String(row.key ?? '').trim()
    if (typed && !isKey(typed)) return { ok: false, error: 'Вставьте ключ Google целиком' }
    const known = old.get(String(row.id ?? ''))
    if (!typed && !known) return { ok: false, error: 'Вставьте ключ Google целиком' }
    const key = typed ? { id: idOf(typed), key: encryptSecret(typed), end: typed.slice(-4) } : { ...known!, key: encryptSecret(known!.key) }
    if (next.has(key.id)) return { ok: false, error: 'Этот ключ Google уже есть в списке' }
    next.set(key.id, { ...key, daily })
  }
  return { ok: true, value: next.size > 0 ? JSON.stringify([...next.values()]) : '' }
}

/** Requests of the last day by key; empty when the counters live outside the database. */
export async function googleKeysUsed(method: Method): Promise<Record<string, number>> {
  const keys = storedKeys(method)
  if (keys.length === 0) return {}
  const { rows } = await pool.query<{ key: string; count: number }>(
    `SELECT key, count FROM rate_limits WHERE key = ANY($1::text[]) AND reset_at > NOW()`,
    [keys.map((k) => `${SCOPE}:${k.id}`)],
  )
  // Requests refused by the limit are counted too, but they never reached Google.
  return Object.fromEntries(keys.map((k) => [k.id, Math.min(k.daily, rows.find((r) => r.key === `${SCOPE}:${k.id}`)?.count ?? 0)]))
}

const shared = globalThis as { __googleKeysResting?: Map<string, number> }
const resting = (shared.__googleKeysResting ??= new Map())

/** A refused key waits, so that every letter of a shopper does not ask it again. */
export const restGoogleKey = (id: string) => void resting.set(id, Date.now() + REST)

/** The owner has just seen it work. */
export const wakeGoogleKey = (id: string) => void resting.delete(id)

/** Keys with something left today, one after another; taking one spends a request of its limit. */
export async function* usableGoogleKeys(method: Method): AsyncGenerator<GoogleKey> {
  for (const key of googleKeys(method)) {
    if (key.daily === 0 || (resting.get(key.id) ?? 0) > Date.now()) continue
    if (await isRateLimited(SCOPE, key.id, key.daily, DAY)) continue
    yield key
  }
}
