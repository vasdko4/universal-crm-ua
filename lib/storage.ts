// Product-photo storage driver.
//
// Three backends, chosen in Налаштування → Сховище фото (store_settings.storage):
// - 'local' (default): files on the server disk under public/uploads/products,
//   or Vercel Blob when BLOB_READ_WRITE_TOKEN is set (Vercel has no disk).
// - 's3': any S3-compatible bucket — Cloudflare R2 (recommended: free egress),
//   Backblaze B2, AWS S3, MinIO. Images are served from the configured
//   publicUrl base (R2 public bucket URL or a custom domain).
//
// Server-side only: reads settings (including the decrypted secret key) via
// getStoreSettingsInternal(). Never import into a client component.
import { createReadStream } from 'node:fs'
import { mkdir, writeFile, unlink, readdir, readFile, stat, utimes } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { randomBytes } from 'node:crypto'
import { getStoreSettingsInternal } from '@/lib/store-settings'
import type { StorageSettings } from '@/lib/store-settings-normalize'

export const LOCAL_UPLOAD_DIR = join(process.cwd(), 'public', 'uploads', 'products')
export const LOCAL_URL_PREFIX = '/uploads/products/'

const USE_BLOB = Boolean(process.env.BLOB_READ_WRITE_TOKEN)
export const ON_VERCEL = Boolean(process.env.VERCEL)

export function generatedFileName(ext: string): string {
  return `${Date.now()}-${randomBytes(6).toString('hex')}${ext}`
}

export function isS3Configured(s: StorageSettings): boolean {
  return Boolean(s.endpoint.trim() && s.bucket.trim() && s.accessKeyId.trim() && s.secretAccessKey.trim() && s.publicUrl.trim())
}

export function storagePublicBase(s: StorageSettings): string {
  return s.publicUrl.trim().replace(/\/+$/, '')
}

/** Public URL for an object key in the configured bucket. */
export function s3ObjectUrl(s: StorageSettings, key: string): string {
  return `${storagePublicBase(s)}/${key.replace(/^\/+/, '')}`
}

/** Object key for a URL previously produced by this driver, or null. */
export function s3KeyFromUrl(s: StorageSettings, url: string): string | null {
  const base = storagePublicBase(s)
  if (!base || !url.startsWith(`${base}/`)) return null
  const key = url.slice(base.length + 1)
  if (!key || key.includes('..')) return null
  return key
}

async function s3Client(s: StorageSettings) {
  const { S3Client } = await import('@aws-sdk/client-s3')
  return new S3Client({
    endpoint: s.endpoint.trim(),
    region: s.region.trim() || 'auto',
    credentials: {
      accessKeyId: s.accessKeyId.trim(),
      secretAccessKey: s.secretAccessKey.trim(),
    },
    // R2/B2 work with virtual-hosted style; path style is the safer default
    // for custom endpoints (MinIO) and harmless for R2 public buckets.
    forcePathStyle: true,
  })
}

export async function getStorageSettings(): Promise<StorageSettings> {
  const settings = await getStoreSettingsInternal()
  return settings.storage
}

/**
 * Store an already-validated image body and return its public URL.
 * Throws on backend failure — callers turn that into a 500 with a generic
 * message (storage internals must not reach the admin UI).
 */
export async function putImage(body: Buffer, ext: string, contentType: string): Promise<string> {
  return putImageNamed(body, generatedFileName(ext), contentType)
}

/** putImage with a caller-chosen file name (Prom import thumbnail pairs). */
export async function putImageNamed(body: Buffer, fileName: string, contentType: string): Promise<string> {
  const s = await getStorageSettings()

  if (s.driver === 's3' && isS3Configured(s)) {
    const { PutObjectCommand } = await import('@aws-sdk/client-s3')
    const client = await s3Client(s)
    const key = `products/${fileName}`
    await client.send(
      new PutObjectCommand({
        Bucket: s.bucket.trim(),
        Key: key,
        Body: body,
        ContentType: contentType,
        CacheControl: 'public, max-age=31536000, immutable',
      }),
    )
    return s3ObjectUrl(s, key)
  }

  if (USE_BLOB) {
    const { put } = await import('@vercel/blob')
    const blob = await put(`products/${fileName}`, body, {
      access: 'public',
      addRandomSuffix: true,
      contentType,
      cacheControlMaxAge: 60 * 60 * 24 * 365,
    })
    return blob.url
  }

  await mkdir(LOCAL_UPLOAD_DIR, { recursive: true })
  await writeFile(join(LOCAL_UPLOAD_DIR, fileName), body)
  return `${LOCAL_URL_PREFIX}${fileName}`
}

/**
 * URL of a photo with this file name when the current storage already has it.
 * Vercel Blob adds a random suffix to names, so nothing is ever found there.
 */
export async function findStoredImage(fileName: string): Promise<string | null> {
  const s = await getStorageSettings()
  try {
    if (s.driver === 's3' && isS3Configured(s)) {
      const { HeadObjectCommand } = await import('@aws-sdk/client-s3')
      const key = `products/${fileName}`
      await (await s3Client(s)).send(new HeadObjectCommand({ Bucket: s.bucket.trim(), Key: key }))
      return s3ObjectUrl(s, key)
    }
    if (USE_BLOB) return null
    // The fresh date keeps the unused-photo cleanup away until it is saved.
    const now = new Date()
    await utimes(join(LOCAL_UPLOAD_DIR, fileName), now, now)
    return `${LOCAL_URL_PREFIX}${fileName}`
  } catch {
    return null
  }
}

/** Bytes of a photo from the local disk or the configured bucket, or null. */
export async function readStoredImage(url: string): Promise<Buffer | null> {
  try {
    if (url.startsWith(LOCAL_URL_PREFIX)) {
      return await readFile(join(LOCAL_UPLOAD_DIR, basename(url)))
    }
    const s = await getStorageSettings()
    const key = s3KeyFromUrl(s, url)
    if (!key || !isS3Configured(s)) return null
    const { GetObjectCommand } = await import('@aws-sdk/client-s3')
    const res = await (await s3Client(s)).send(new GetObjectCommand({ Bucket: s.bucket.trim(), Key: key }))
    return res.Body ? Buffer.from(await res.Body.transformToByteArray()) : null
  } catch {
    return null
  }
}

/** Delete an image previously stored by putImage(). Unknown URLs are ignored. */
export async function deleteImage(url: string): Promise<void> {
  const s = await getStorageSettings()

  const s3Key = s.driver === 's3' ? s3KeyFromUrl(s, url) : null
  if (s3Key && isS3Configured(s)) {
    const { DeleteObjectCommand } = await import('@aws-sdk/client-s3')
    const client = await s3Client(s)
    await client.send(new DeleteObjectCommand({ Bucket: s.bucket.trim(), Key: s3Key }))
    return
  }

  const { isOwnBlobUrl } = await import('@/lib/api/blob-url')
  if (isOwnBlobUrl(url)) {
    const { del } = await import('@vercel/blob')
    await del(url)
    return
  }

  if (url.startsWith(LOCAL_URL_PREFIX)) {
    const fileName = url.slice(LOCAL_URL_PREFIX.length)
    if (fileName && !fileName.includes('/') && !fileName.includes('..')) {
      await unlink(join(LOCAL_UPLOAD_DIR, fileName)).catch(() => {})
    }
  }
}

/** Verify S3 credentials with a head-bucket + tiny put/delete round-trip. */
export async function testS3Connection(s: StorageSettings): Promise<{ ok: boolean; error?: string }> {
  if (!isS3Configured(s)) return { ok: false, error: 'Заповніть усі поля S3-налаштувань' }
  try {
    const { PutObjectCommand, DeleteObjectCommand } = await import('@aws-sdk/client-s3')
    const client = await s3Client(s)
    const key = `products/.connection-test-${randomBytes(4).toString('hex')}.txt`
    await client.send(
      new PutObjectCommand({ Bucket: s.bucket.trim(), Key: key, Body: Buffer.from('ok'), ContentType: 'text/plain' }),
    )
    await client.send(new DeleteObjectCommand({ Bucket: s.bucket.trim(), Key: key }))
    return { ok: true }
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Помилка підключення' }
  }
}

export type LocalPhotoFile = { fileName: string; url: string; bytes: number; modifiedAt: number }

/** Photo files currently on the local disk (for the migration tool). */
export async function listLocalPhotos(): Promise<LocalPhotoFile[]> {
  try {
    const names = await readdir(LOCAL_UPLOAD_DIR)
    const files: LocalPhotoFile[] = []
    for (const fileName of names) {
      if (fileName.startsWith('.')) continue
      const info = await stat(join(LOCAL_UPLOAD_DIR, fileName)).catch(() => null)
      if (info?.isFile()) files.push({ fileName, url: `${LOCAL_URL_PREFIX}${fileName}`, bytes: info.size, modifiedAt: info.mtimeMs })
    }
    return files
  } catch {
    return []
  }
}

/** Delete one photo file from the local disk by bare file name. */
export async function deleteLocalPhoto(fileName: string): Promise<boolean> {
  if (!fileName || fileName.includes('/') || fileName.includes('..')) return false
  try {
    await unlink(join(LOCAL_UPLOAD_DIR, fileName))
    return true
  } catch {
    return false
  }
}

/** Upload one local file to the configured S3 bucket under the same name. */
export async function copyLocalPhotoToS3(s: StorageSettings, fileName: string): Promise<string> {
  const { PutObjectCommand } = await import('@aws-sdk/client-s3')
  const client = await s3Client(s)
  const body = await readFile(join(LOCAL_UPLOAD_DIR, fileName))
  const key = `products/${fileName}`
  const ext = fileName.slice(fileName.lastIndexOf('.')).toLowerCase()
  const contentType =
    { '.webp': 'image/webp', '.png': 'image/png', '.gif': 'image/gif', '.avif': 'image/avif' }[ext] ?? 'image/jpeg'
  await client.send(
    new PutObjectCommand({
      Bucket: s.bucket.trim(),
      Key: key,
      Body: body,
      ContentType: contentType,
      CacheControl: 'public, max-age=31536000, immutable',
    }),
  )
  return s3ObjectUrl(s, key)
}

/* ------------------------------ Backups ------------------------------ */

/**
 * Off-site copies go to their own bucket (BACKUP_S3_BUCKET) with the photo
 * storage credentials. The photo bucket is served publicly, so reusing it
 * would put a full database dump on a guessable URL — that is refused.
 */
function backupBucket(s: StorageSettings): string | null {
  const bucket = process.env.BACKUP_S3_BUCKET?.trim()
  if (!bucket) return null
  if (!s.endpoint.trim() || !s.accessKeyId.trim() || !s.secretAccessKey.trim()) {
    throw new Error('BACKUP_S3_BUCKET is set but the S3 endpoint or keys are not configured')
  }
  if (bucket === s.bucket.trim()) {
    throw new Error('BACKUP_S3_BUCKET must differ from the public photo bucket')
  }
  return bucket
}

async function listKeys(client: Awaited<ReturnType<typeof s3Client>>, bucket: string, prefix: string) {
  const { ListObjectsV2Command } = await import('@aws-sdk/client-s3')
  const keys: string[] = []
  let token: string | undefined
  do {
    const page = await client.send(
      new ListObjectsV2Command({ Bucket: bucket, Prefix: prefix, ContinuationToken: token }),
    )
    for (const o of page.Contents ?? []) if (o.Key) keys.push(o.Key)
    token = page.IsTruncated ? page.NextContinuationToken : undefined
  } while (token)
  return keys
}

/**
 * Uploads the finished dump and any local photo the bucket does not have yet,
 * then removes the dumps `staleDumps` picks. Returns null when not configured.
 */
export async function uploadBackupOffsite(
  dumpPath: string,
  staleDumps: (names: string[]) => string[],
): Promise<{ photos: number; pruned: number } | null> {
  const s = await getStorageSettings()
  const bucket = backupBucket(s)
  if (!bucket) return null
  const { PutObjectCommand, DeleteObjectCommand } = await import('@aws-sdk/client-s3')
  const client = await s3Client(s)
  try {
    await client.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: `db/${basename(dumpPath)}`,
        Body: createReadStream(dumpPath),
        ContentLength: (await stat(dumpPath)).size,
        ContentType: 'application/octet-stream',
      }),
    )
    // Photo names are generated once and never rewritten, so a name that is
    // already there needs no second upload.
    const uploaded = new Set(await listKeys(client, bucket, 'photos/'))
    let photos = 0
    for (const { fileName } of await listLocalPhotos()) {
      const key = `photos/${fileName}`
      if (uploaded.has(key)) continue
      await client.send(
        new PutObjectCommand({ Bucket: bucket, Key: key, Body: await readFile(join(LOCAL_UPLOAD_DIR, fileName)) }),
      )
      photos++
    }
    const dumps = (await listKeys(client, bucket, 'db/')).map((k) => k.slice('db/'.length))
    const stale = staleDumps(dumps)
    for (const name of stale) {
      await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: `db/${name}` }))
    }
    return { photos, pruned: stale.length }
  } finally {
    client.destroy()
  }
}
