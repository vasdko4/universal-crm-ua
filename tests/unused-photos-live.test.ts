import { mkdtemp, readdir, rm, utimes, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { liveDatabase } from './helpers/live-db'

const disk = vi.hoisted(() => ({ dir: '' }))
vi.mock('next/cache', () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn(), unstable_cache: (f: unknown) => f }))
vi.mock('@/lib/session', () => ({ assertWritePermission: async () => ({ id: 'a', name: 'A', email: 'a@example.com', locale: 'uk' }) }))
vi.mock('@/lib/audit-log', () => ({ auditBy: vi.fn() }))
// The real folder belongs to the project; the test works on its own one.
vi.mock('@/lib/storage', async () => {
  const fs = await import('node:fs/promises')
  const path = await import('node:path')
  return {
    listLocalPhotos: async () =>
      Promise.all(
        (await fs.readdir(disk.dir)).map(async (fileName) => {
          const info = await fs.stat(path.join(disk.dir, fileName))
          return { fileName, url: `/uploads/products/${fileName}`, bytes: info.size, modifiedAt: info.mtimeMs }
        }),
      ),
    deleteLocalPhoto: (name: string) =>
      name.startsWith('locked') ? Promise.resolve(false) : fs.unlink(path.join(disk.dir, name)).then(() => true),
  }
})

const live = await liveDatabase('unused_photos_test')

describe.skipIf(!live.available)('removing unused photos', () => {
  let pool: typeof import('@/lib/db').pool

  beforeAll(async () => {
    pool = await live.create()
    disk.dir = await mkdtemp(join(tmpdir(), 'photos-'))
    await pool.query(`
      INSERT INTO products (name_uk, slug, price, image, images, description_uk) VALUES
      ('Т', 't', 1, '/uploads/products/main.webp', '["/uploads/products/second.webp"]', '<img src="/uploads/products/in-text.webp">')`)
  }, 30_000)
  afterAll(async () => {
    await live.drop()
    await rm(disk.dir, { recursive: true, force: true })
  })

  const old = new Date(Date.now() - 3 * 86_400_000)
  const put = async (name: string, when = old) => {
    await writeFile(join(disk.dir, name), 'x')
    await utimes(join(disk.dir, name), when, when)
  }
  const used = ['in-text.webp', 'main-thumb.webp', 'main.webp', 'second.webp']
  beforeEach(async () => {
    for (const name of await readdir(disk.dir)) await rm(join(disk.dir, name))
    for (const name of used) await put(name)
  })

  it('keeps photos of galleries and texts, thumbnails and fresh uploads', async () => {
    const { deleteUnusedLocalPhotos } = await import('@/app/actions/storage')
    await put('orphan.webp')
    await put('just-uploaded.webp', new Date())
    expect(await deleteUnusedLocalPhotos()).toMatchObject({ deleted: 1, remaining: 0 })
    expect((await readdir(disk.dir)).sort()).toEqual(['in-text.webp', 'just-uploaded.webp', ...used.slice(1)])
  })

  it('goes through several chunks without leaving files or looping', async () => {
    const { deleteUnusedLocalPhotos } = await import('@/app/actions/storage')
    await Promise.all(Array.from({ length: 2300 }, (_, i) => put(`o${i}.webp`)))
    await put('locked.webp')
    let skip = 0
    let calls = 0
    for (let remaining = 1; remaining > 0 && calls < 10; calls++) ({ skip, remaining } = await deleteUnusedLocalPhotos(skip))
    expect(calls).toBe(3)
    expect((await readdir(disk.dir)).sort()).toEqual([...used, 'locked.webp'].sort())
  })

  it('deletes nothing when the reference scan fails', async () => {
    const { deleteUnusedLocalPhotos } = await import('@/app/actions/storage')
    await put('orphan.webp')
    const real = pool.query.bind(pool) as (...a: unknown[]) => Promise<unknown>
    const spy = vi.spyOn(pool, 'query').mockImplementation(((sql: string, ...rest: unknown[]) =>
      String(sql).includes('public.products ') ? Promise.reject(new Error('down')) : real(sql, ...rest)) as never)
    await expect(deleteUnusedLocalPhotos()).rejects.toThrow('down')
    spy.mockRestore()
    expect(await readdir(disk.dir)).toHaveLength(used.length + 1)
  })
})
