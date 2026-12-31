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

/**
 * File names referenced anywhere in the database: product/variant images,
 * media library, pages, categories, ads, articles, logo/favicon and any
 * /uploads/products/ mention inside store_settings JSON. Thumbnails
 * (<name>-thumb.webp) count as used when their original is used.
 */
async function referencedPhotoNames(): Promise<Set<string>> {
  const queries = [
    `SELECT image AS v FROM products WHERE image LIKE '%/uploads/products/%'`,
    `SELECT images::text AS v FROM products WHERE images::text LIKE '%/uploads/products/%'`,
    `SELECT image AS v FROM product_variants WHERE image LIKE '%/uploads/products/%'`,
    `SELECT url AS v FROM media_library WHERE url LIKE '%/uploads/products/%'`,
    `SELECT cover_image AS v FROM pages WHERE cover_image LIKE '%/uploads/products/%'`,
    `SELECT image AS v FROM categories WHERE image LIKE '%/uploads/products/%'`,
    `SELECT image_url AS v FROM modal_ads WHERE image_url LIKE '%/uploads/products/%'`,
    `SELECT cover_image AS v FROM articles WHERE cover_image LIKE '%/uploads/products/%'`,
    `SELECT logo_url AS v FROM store_settings WHERE logo_url LIKE '%/uploads/products/%'`,
    `SELECT favicon_url AS v FROM store_settings WHERE favicon_url LIKE '%/uploads/products/%'`,
    `SELECT to_jsonb(store_settings)::text AS v FROM store_settings`,
  ]
  const names = new Set<string>()
  for (const sql of queries) {
    try {
      const res = await pool.query(sql)
      for (const row of res.rows as { v: string | null }[]) {
        if (!row.v) continue
        for (const match of row.v.matchAll(/\/uploads\/products\/([^\s"'\\]+)/g)) {
          names.add(decodeURIComponent(match[1]))
        }
      }
    } catch (error) {
      console.error('[storage] reference scan skipped:', (error as Error).message)
    }
  }
  return names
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
  const [files, referenced] = await Promise.all([listLocalPhotos(), referencedPhotoNames()])
  const unused = files.filter((f) => !isUsedPhoto(f.fileName, referenced))
  return {
    total: files.length,
    used: files.length - unused.length,
    unused: unused.length,
    unusedBytes: unused.reduce((sum, f) => sum + f.bytes, 0),
  }
}

/**
 * Delete local photo files that nothing in the database references.
 * Chunked like the migration so thousands of files never time out;
 * the UI repeats with nextOffset until done. Referenced files and
 * thumbnails of referenced originals are never touched.
 */
export async function deleteUnusedLocalPhotos(
  offset = 0,
): Promise<{
  ok: boolean
  deleted?: number
  total?: number
  nextOffset?: number
  done?: boolean
  error?: string
}> {
  const user = await assertWritePermission('settings')
  const [all, referenced] = await Promise.all([listLocalPhotos(), referencedPhotoNames()])
  const unused = all
    .filter((f) => !isUsedPhoto(f.fileName, referenced))
    .sort((a, b) => a.fileName.localeCompare(b.fileName))
  const start = Math.max(0, Math.min(Math.floor(offset) || 0, unused.length))
  const chunk = unused.slice(start, start + MIGRATION_CHUNK)
  let deleted = 0
  for (const file of chunk) {
    if (await deleteLocalPhoto(file.fileName)) deleted++
  }
  const nextOffset = start + chunk.length
  const done = nextOffset >= unused.length
  if (done && unused.length > 0) {
    void auditBy(user, { action: 'delete', entity: 'media' }, 'unusedPhotosDeleted', {
      count: unused.length,
    })
  }
  return { ok: true, deleted, total: unused.length, nextOffset, done }
}
