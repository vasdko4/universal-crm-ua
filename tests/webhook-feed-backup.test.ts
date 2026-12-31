import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { NextRequest } from 'next/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { limited, feed, send, storage } = vi.hoisted(() => ({
  limited: { value: false },
  feed: vi.fn(),
  send: vi.fn(),
  storage: { endpoint: 'https://s3', bucket: 'photos', accessKeyId: 'a', secretAccessKey: 'b', region: '', publicUrl: 'https://cdn', driver: 's3' },
}))
vi.mock('@/lib/api/rate-limit', () => ({
  isRateLimited: async () => limited.value,
  clientIp: () => '203.0.113.7',
  clientIpFromHeaders: () => '203.0.113.7',
}))
vi.mock('@/lib/db', () => ({ db: {}, pool: { query: vi.fn() } }))
vi.mock('@/lib/payments/settle', () => ({ settlePayment: vi.fn() }))
vi.mock('@/lib/shop/queries', () => ({ getFeedProducts: feed }))
vi.mock('@/lib/seo', () => ({ getCanonicalSiteUrl: async () => 'https://shop.example' }))
vi.mock('@/lib/store-settings', () => ({
  getStoreSettingsOrNull: async () => ({ storeName: 'S' }),
  getStoreSettingsInternal: async () => ({ storage }),
}))
vi.mock('@aws-sdk/client-s3', () => {
  const command = (type: string) =>
    class {
      type = type
      constructor(public input: Record<string, unknown>) {}
    }
  return {
    S3Client: class {
      send = send
      destroy() {}
    },
    PutObjectCommand: command('put'),
    DeleteObjectCommand: command('delete'),
    ListObjectsV2Command: command('list'),
  }
})

describe('payment webhooks over the limit', () => {
  afterEach(() => {
    limited.value = false
  })
  it('answer 429 so the gateway sends the status again', async () => {
    limited.value = true
    const liqpay = await import('@/app/api/payments/liqpay/callback/route')
    const mono = await import('@/app/api/payments/monobank/callback/route')
    const body = JSON.stringify({ invoiceId: 'inv1' })
    expect((await liqpay.POST(new Request('http://x', { method: 'POST', body: 'data=1' }))).status).toBe(429)
    expect((await mono.POST(new Request('http://x', { method: 'POST', body }))).status).toBe(429)
  })
})

describe('catalog feed', () => {
  const get = async (path: string) =>
    (await import('@/lib/shop/catalog-feed')).catalogFeedResponse(new NextRequest(`https://x/${path}`), 'google')

  it('is built once for parallel requests, separately per locale, and again after a failure', async () => {
    feed.mockRejectedValueOnce(new Error('db down'))
    await expect(get('feed')).rejects.toThrow('db down')
    feed.mockResolvedValue([])
    const all = await Promise.all([get('feed'), get('feed'), get('feed')])
    expect(all.map((r) => r.status)).toEqual([200, 200, 200])
    expect(feed).toHaveBeenCalledTimes(2)
    await get('feed?locale=ru')
    expect(feed).toHaveBeenCalledTimes(3)
  })
})

describe('off-site backup', () => {
  const dump = join(mkdtempSync(join(tmpdir(), 'dump-')), '2026-12-31-003000.jsonl.gz.enc')
  writeFileSync(dump, 'encrypted')
  beforeEach(() => {
    send.mockReset().mockImplementation(async (c: { type: string; input: { Prefix?: string } }) =>
      c.type === 'list' && c.input.Prefix === 'db/'
        ? { Contents: [{ Key: 'db/2026-01-01-003000.jsonl.gz.enc' }, { Key: 'db/2026-12-31-003000.jsonl.gz.enc' }] }
        : { Contents: [] },
    )
  })
  afterEach(() => vi.unstubAllEnvs())
  const stale = (names: string[]) => names.filter((n) => n.startsWith('2026-01'))

  it('is off by default and refuses the public photo bucket', async () => {
    const { uploadBackupOffsite } = await import('@/lib/storage')
    expect(await uploadBackupOffsite(dump, stale)).toBeNull()
    vi.stubEnv('BACKUP_S3_BUCKET', 'photos')
    await expect(uploadBackupOffsite(dump, stale)).rejects.toThrow('must differ')
    expect(send).not.toHaveBeenCalled()
  })

  it('uploads the dump and removes only stale ones', async () => {
    vi.stubEnv('BACKUP_S3_BUCKET', 'private-backups')
    const { uploadBackupOffsite } = await import('@/lib/storage')
    expect(await uploadBackupOffsite(dump, stale)).toMatchObject({ pruned: 1 })
    const calls = send.mock.calls.map(([c]) => c)
    expect(calls.every((c) => c.input.Bucket === 'private-backups')).toBe(true)
    expect(calls[0]).toMatchObject({ type: 'put', input: { Key: 'db/2026-12-31-003000.jsonl.gz.enc', ContentLength: 9 } })
    calls[0].input.Body.destroy()
    expect(calls.filter((c) => c.type === 'delete').map((c) => c.input.Key)).toEqual(['db/2026-01-01-003000.jsonl.gz.enc'])
  })
})
