import { describe, it, expect, vi } from 'vitest'

// lib/storage.ts reads settings through lib/store-settings (DB pool) —
// the pure URL helpers under test do not, so stub the settings module out.
vi.mock('@/lib/store-settings', () => ({
  getStoreSettingsInternal: async () => ({
    storage: {
      driver: 'local',
      endpoint: '',
      region: 'auto',
      bucket: '',
      accessKeyId: '',
      secretAccessKey: '',
      publicUrl: '',
    },
  }),
}))

import { isS3Configured, s3KeyFromUrl, s3ObjectUrl, storagePublicBase } from '@/lib/storage'
import type { StorageSettings } from '@/lib/store-settings-normalize'

const configured: StorageSettings = {
  driver: 's3',
  endpoint: 'https://acc.r2.cloudflarestorage.com',
  region: 'auto',
  bucket: 'photos',
  accessKeyId: 'key-id',
  secretAccessKey: 'secret',
  publicUrl: 'https://img.example.com/',
}

describe('photo storage S3 helpers', () => {
  it('requires every S3 field', () => {
    expect(isS3Configured(configured)).toBe(true)
    expect(isS3Configured({ ...configured, bucket: ' ' })).toBe(false)
    expect(isS3Configured({ ...configured, secretAccessKey: '' })).toBe(false)
    expect(isS3Configured({ ...configured, publicUrl: '' })).toBe(false)
  })

  it('builds public URLs without double slashes', () => {
    expect(storagePublicBase(configured)).toBe('https://img.example.com')
    expect(s3ObjectUrl(configured, 'products/123-abc.webp')).toBe(
      'https://img.example.com/products/123-abc.webp',
    )
    expect(s3ObjectUrl(configured, '/products/123-abc.webp')).toBe(
      'https://img.example.com/products/123-abc.webp',
    )
  })

  it('extracts the object key only for own-bucket URLs', () => {
    expect(s3KeyFromUrl(configured, 'https://img.example.com/products/123-abc.webp')).toBe(
      'products/123-abc.webp',
    )
    expect(s3KeyFromUrl(configured, 'https://evil.example.com/products/123-abc.webp')).toBeNull()
    expect(s3KeyFromUrl(configured, '/uploads/products/123-abc.webp')).toBeNull()
    expect(s3KeyFromUrl(configured, 'https://img.example.com/../secret')).toBeNull()
    expect(s3KeyFromUrl({ ...configured, publicUrl: '' }, 'https://img.example.com/products/x.webp')).toBeNull()
  })
})
