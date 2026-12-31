import { execFile } from 'node:child_process'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { promisify } from 'node:util'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { liveDatabase } from './helpers/live-db'

vi.mock('@/lib/server-errors', () => ({ reportError: vi.fn(async () => {}) }))

const live = await liveDatabase('backup_roundtrip')
const script = resolve(import.meta.dirname, '../scripts/db-restore-backup.mjs')

describe.skipIf(!live.available)('a nightly backup of the shop database', () => {
  let pool: typeof import('@/lib/db').pool
  let dir = ''

  beforeAll(async () => {
    dir = await mkdtemp(join(tmpdir(), 'backup-roundtrip-'))
    vi.stubEnv('BACKUP_DIR', dir)
    vi.stubEnv('BACKUP_ENCRYPTION_KEY', Buffer.alloc(32, 5).toString('base64'))
    vi.stubEnv('BACKUP_ENCRYPTION_KEY_ID', '')
    pool = await live.create()
  }, 30_000)

  afterAll(async () => {
    vi.useRealTimers()
    await live.drop()
    await rm(dir, { recursive: true, force: true })
  })

  it('restores next month, children before parents, with --latest', async () => {
    await pool.query(`INSERT INTO products (id, name_uk, slug, price) VALUES (7, 'Кросівки', 'krosivky', 100)`)
    await pool.query(`INSERT INTO product_variants (product_id, options) VALUES (7, '{"Розмір":"42"}')`)
    const { rows } = await pool.query(`INSERT INTO orders (order_number, total) VALUES ('R1', 100) RETURNING id`)
    const countKeys = async () =>
      (await pool.query(`SELECT count(*)::int AS n FROM pg_constraint WHERE contype = 'f'`)).rows[0].n
    const keys = await countKeys()

    // The backup of an earlier month, made with the same key.
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-01-31T00:30:00Z') })
    const { runDatabaseBackup } = await import('@/lib/shop/db-backup')
    await runDatabaseBackup()
    vi.useRealTimers()
    await pool.query('DELETE FROM products')
    await pool.query('DELETE FROM orders')

    const { stdout } = await promisify(execFile)(process.execPath, [script, '--latest'], { env: process.env })
    expect(stdout).toContain('Restored')
    expect((await pool.query('SELECT p.slug, v.options FROM product_variants v JOIN products p ON p.id = v.product_id')).rows).toEqual([
      { slug: 'krosivky', options: { Розмір: '42' } },
    ])
    expect((await pool.query('SELECT id FROM orders')).rows).toEqual(rows)
    expect(await countKeys()).toBe(keys)
  })
})
