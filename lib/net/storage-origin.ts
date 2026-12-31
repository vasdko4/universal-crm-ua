import { pool } from '@/lib/db'

const TTL_MS = 60_000
const FIRST_LOAD_TIMEOUT_MS = 1_000

let cached = ''
let checkedAt = 0
let loading: Promise<string> | null = null

/** `https://host` of the bucket address, or '' when it is empty or not https. */
export function originForCsp(publicUrl: unknown): string {
  if (typeof publicUrl !== 'string') return ''
  try {
    const url = new URL(publicUrl.trim())
    return url.protocol === 'https:' && /^[a-z0-9.-]+$/i.test(url.hostname) ? url.origin : ''
  } catch {
    return ''
  }
}

async function load(): Promise<string> {
  try {
    // Whatever the current driver is: photos uploaded to the bucket keep their
    // address after a switch back to the local disk.
    const { rows } = await pool.query(`SELECT storage->>'publicUrl' AS url FROM store_settings WHERE id = 1`)
    cached = originForCsp(rows[0]?.url)
  } catch {
    // No database or no such column yet: keep the last known value.
  }
  checkedAt = Date.now()
  return cached
}

/**
 * Photo bucket origin for the CSP header. Runs on every page request, so the
 * value is kept for a minute and refreshed in the background; only the first
 * request waits for the database, and not longer than a second.
 */
export async function storageImageOrigin(): Promise<string> {
  if (Date.now() - checkedAt > TTL_MS && !loading) {
    loading = load().finally(() => {
      loading = null
    })
  }
  if (checkedAt === 0 && loading) {
    let timer: ReturnType<typeof setTimeout> | undefined
    await Promise.race([
      loading,
      new Promise((resolve) => {
        timer = setTimeout(resolve, FIRST_LOAD_TIMEOUT_MS)
      }),
    ])
    clearTimeout(timer)
  }
  return cached
}
