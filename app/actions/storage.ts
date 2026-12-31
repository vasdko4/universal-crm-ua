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
export async function migrateLocalPhotosToS3(): Promise<{
  ok: boolean
  copied?: number
  rewritten?: number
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

  const files = await listLocalPhotos()
  try {
    for (const file of files) {
      await copyLocalPhotoToS3(s, file.fileName)
    }
  } catch (error) {
    console.error('[storage] migration copy failed:', error)
    return { ok: false, error: 'Не вдалося скопіювати файли в бакет. URL не змінено.' }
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
  void auditBy(user, { action: 'update', entity: 'media' }, 'photosMigrated', { count: files.length })
  revalidatePath('/', 'layout')
  return { ok: true, copied: files.length, rewritten }
}
