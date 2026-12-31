'use server'

import { revalidatePath, revalidateTag } from 'next/cache'
import { pool } from '@/lib/db'
import { revalidateStorefront } from '@/lib/shop/cache'
import { assertWritePermission } from '@/lib/session'
import { auditBy } from '@/lib/audit-log'
import { getStoreSettingsInternal, STORE_SETTINGS_TAG } from '@/lib/store-settings'
import type { StorageSettings } from '@/lib/store-settings-normalize'
import {
  copyLocalPhotoToS3,
  deleteLocalPhoto,
  isS3Configured,
  listLocalPhotos,
  storagePublicBase,
  testS3Connection,
} from '@/lib/storage'

/**
 * Test the S3 settings currently in the form (before saving). The secret
 * field is blank when a key is already stored (stripSecrets), so an empty
 * submitted secret falls back to the saved one.
 */
export async function testStorageConnection(
  form: StorageSettings,
): Promise<{ ok: boolean; error?: string }> {
  await assertWritePermission('settings')
  const saved = (await getStoreSettingsInternal()).storage
  const candidate: StorageSettings = {
    ...form,
    secretAccessKey: form.secretAccessKey.trim() ? form.secretAccessKey : saved.secretAccessKey,
  }
  return testS3Connection(candidate)
}

export async function getLocalPhotosInfo(): Promise<{ count: number; bytes: number }> {
  await assertWritePermission('settings')
  const files = await listLocalPhotos()
  return { count: files.length, bytes: files.reduce((sum, f) => sum + f.bytes, 0) }
}

/**
 * Copy every photo from the local disk into the configured S3 bucket (same
 * file names under products/) and rewrite stored URLs from
 * /uploads/products/<file> to <publicUrl>/products/<file>. Local files are
 * kept — deleting them is a separate, deliberate step. Idempotent: running
 * it again re-copies and finds no local URLs left to rewrite.
 */
const MIGRATION_CHUNK = 200
const MIGRATION_CONCURRENCY = 8

/**
 * One chunk of the photo migration. Copying thousands of files in a single
 * request times out behind the proxy, so the UI calls this repeatedly with
 * the returned nextOffset until done; the final chunk rewrites stored URLs.
 * Files are sorted by name so offsets are stable across calls. Idempotent:
 * re-copying a chunk overwrites the same keys.
 */
export async function migrateLocalPhotosToS3(
  offset = 0,
): Promise<{
  ok: boolean
  copied?: number
  rewritten?: number
  total?: number
  nextOffset?: number
  done?: boolean
  error?: string
}> {
  const user = await assertWritePermission('settings')
  const s = (await getStoreSettingsInternal()).storage
  if (s.driver !== 's3' || !isS3Configured(s)) {
    return { ok: false, error: 'Спочатку збережіть налаштування S3 і виберіть драйвер S3' }
  }
  const base = storagePublicBase(s)
  if (!/^https?:\/\/[^\s'"]+$/.test(base)) {
    return { ok: false, error: 'Некоректний публічний URL сховища' }
  }

  const all = (await listLocalPhotos()).sort((a, b) => a.fileName.localeCompare(b.fileName))
  const start = Math.max(0, Math.min(Math.floor(offset) || 0, all.length))
  const files = all.slice(start, start + MIGRATION_CHUNK)
  const nextOffset = start + files.length
  const done = nextOffset >= all.length
  try {
    for (let i = 0; i < files.length; i += MIGRATION_CONCURRENCY) {
      await Promise.all(
        files.slice(i, i + MIGRATION_CONCURRENCY).map((file) => copyLocalPhotoToS3(s, file.fileName)),
      )
    }
  } catch (error) {
    console.error('[storage] migration copy failed:', error)
    return { ok: false, error: 'Не вдалося скопіювати файли в бакет. URL не змінено.', total: all.length, nextOffset: start, done: false }
  }
  if (!done) {
    return { ok: true, copied: files.length, total: all.length, nextOffset, done: false }
  }

  const from = '/uploads/products/'
  const to = `${base}/products/`
  let rewritten = 0
  const updates: [string, string][] = [
    ['products', `UPDATE products SET image = replace(image, $1, $2) WHERE image LIKE $3`],
    // Inside the JSON array every URL starts with a quote.
    [
      'products.images',
      `UPDATE products SET images = replace(images::text, '"' || $1, '"' || $2)::jsonb WHERE images::text LIKE '%"' || $3`,
    ],
    ['product_variants', `UPDATE product_variants SET image = replace(image, $1, $2) WHERE image LIKE $3`],
    ['media_library', `UPDATE media_library SET url = replace(url, $1, $2) WHERE url LIKE $3`],
    ['pages', `UPDATE pages SET cover_image = replace(cover_image, $1, $2) WHERE cover_image LIKE $3`],
    ['categories', `UPDATE categories SET image = replace(image, $1, $2) WHERE image LIKE $3`],
    ['modal_ads', `UPDATE modal_ads SET image_url = replace(image_url, $1, $2) WHERE image_url LIKE $3`],
    ['articles', `UPDATE articles SET cover_image = replace(cover_image, $1, $2) WHERE cover_image LIKE $3`],
    [
      'store_settings.logo',
      `UPDATE store_settings SET logo_url = replace(logo_url, $1, $2) WHERE logo_url LIKE $3`,
    ],
    [
      'store_settings.favicon',
      `UPDATE store_settings SET favicon_url = replace(favicon_url, $1, $2) WHERE favicon_url LIKE $3`,
    ],
  ]
  for (const [label, sql] of updates) {
    try {
      const res = await pool.query(sql, [from, to, `${from}%`])
      rewritten += res.rowCount ?? 0
    } catch (error) {
      // A missing optional table/column on an older DB must not abort the
      // whole migration after files are already copied.
      console.error(`[storage] URL rewrite skipped for ${label}:`, (error as Error).message)
    }
  }

  revalidateTag(STORE_SETTINGS_TAG, 'max')
  revalidateStorefront()
  void auditBy(user, { action: 'update', entity: 'media' }, 'photosMigrated', { count: all.length })
  revalidatePath('/', 'layout')
  return { ok: true, copied: files.length, rewritten, total: all.length, nextOffset, done: true }
}

/** Files newer than this may belong to a form that is not saved yet. */
const UNSAVED_UPLOAD_MS = 24 * 60 * 60 * 1000
const CLEANUP_CHUNK = 1000

/**
 * File names mentioned anywhere in the database, in any column of any table:
 * photos also live inside descriptions, article texts and old orders, and a
 * list of known columns would miss the next one. A failed query must throw —
 * skipping it would make every photo of that table look unused.
 */
async function referencedPhotoNames(): Promise<Set<string>> {
  const tables = await pool.query<{ name: string }>(
    `SELECT quote_ident(tablename) AS name FROM pg_tables WHERE schemaname = 'public'`,
  )
  const names = new Set<string>()
  for (const { name } of tables.rows) {
    const res = await pool.query<{ file: string }>(
      `SELECT DISTINCT m[1] AS file
         FROM (SELECT t::text AS body FROM public.${name} t) row_text,
              regexp_matches(body, '/uploads/products/([A-Za-z0-9._%-]+)', 'g') m
        WHERE body LIKE '%/uploads/products/%'`,
    )
    for (const { file } of res.rows) {
      names.add(file)
      try {
        names.add(decodeURIComponent(file))
      } catch {
        // Not an encoded name; the raw one is already kept.
      }
    }
  }
  return names
}

async function unusedLocalPhotos() {
  // Files first: one uploaded and saved in between is then seen as used.
  const files = await listLocalPhotos()
  const referenced = await referencedPhotoNames()
  const newest = Date.now() - UNSAVED_UPLOAD_MS
  const unused = files.filter((f) => f.modifiedAt < newest && !isUsedPhoto(f.fileName, referenced))
  return { files, unused }
}

function isUsedPhoto(fileName: string, referenced: Set<string>): boolean {
  if (referenced.has(fileName)) return true
  const thumb = fileName.match(/^(.*)-thumb(\.[^.]+)$/)
  if (thumb && referenced.has(`${thumb[1]}${thumb[2]}`)) return true
  return false
}

export async function getUnusedLocalPhotosInfo(): Promise<{
  total: number
  used: number
  unused: number
  unusedBytes: number
}> {
  await assertWritePermission('settings')
  const { files, unused } = await unusedLocalPhotos()
  return {
    total: files.length,
    used: files.length - unused.length,
    unused: unused.length,
    unusedBytes: unused.reduce((sum, f) => sum + f.bytes, 0),
  }
}

/**
 * Delete local photo files that nothing in the database references, one chunk
 * per call. Deleted files leave the list, so the next call starts from the
 * beginning again; `skip` only passes over files that could not be deleted.
 */
export async function deleteUnusedLocalPhotos(
  skip = 0,
): Promise<{ ok: boolean; deleted: number; remaining: number; skip: number }> {
  const user = await assertWritePermission('settings')
  const { unused } = await unusedLocalPhotos()
  unused.sort((a, b) => a.fileName.localeCompare(b.fileName))
  const start = Math.max(0, Math.floor(skip) || 0)
  const chunk = unused.slice(start, start + CLEANUP_CHUNK)
  let deleted = 0
  for (const file of chunk) {
    if (await deleteLocalPhoto(file.fileName)) deleted++
  }
  if (deleted > 0) {
    void auditBy(user, { action: 'delete', entity: 'media' }, 'unusedPhotosDeleted', { count: deleted })
  }
  const remaining = Math.max(0, unused.length - start - chunk.length)
  return { ok: true, deleted, remaining, skip: start + chunk.length - deleted }
}
