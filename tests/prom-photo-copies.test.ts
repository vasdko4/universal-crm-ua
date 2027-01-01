import { mkdir, mkdtemp, readdir, rm, writeFile } from 'node:fs/promises'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import sharp from 'sharp'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

// The real storage code on its own folder; only the network is replaced.
const cwd = { dir: '' }
const storage = vi.hoisted(() => ({
  driver: 'local', endpoint: '', region: 'auto', bucket: 'photos', accessKeyId: 'id', secretAccessKey: 'secret', publicUrl: 'https://img.example.com',
}))
vi.mock('@/lib/store-settings', () => ({
  getStoreSettingsInternal: async () => ({ storage }),
}))

let files = ''
let photos: Record<string, Buffer> = {}
const fetchMock = vi.fn(async (url: string) => {
  const id = /\/(\d+)_/.exec(url)?.[1] ?? ''
  return new Response(new Uint8Array(photos[id]), { headers: { 'content-type': 'image/jpeg' } })
})

const picture = (r: number, g: number) =>
  sharp({ create: { width: 300, height: 200, channels: 3, background: { r, g, b: 40 } } })
    .composite([{ input: { create: { width: 90, height: 90, channels: 3, background: { r: g, g: r, b: 200 } } }, left: 20, top: 30 }])
    .jpeg()
    .toBuffer()

describe('importing the same Prom photo again', () => {
  let downloadImagesLocally: typeof import('@/lib/prom-import/download-images').downloadImagesLocally

  beforeAll(async () => {
    cwd.dir = await mkdtemp(join(tmpdir(), 'prom-photos-'))
    files = join(cwd.dir, 'public', 'uploads', 'products')
    await mkdir(files, { recursive: true })
    vi.spyOn(process, 'cwd').mockReturnValue(cwd.dir)
    vi.stubEnv('BLOB_READ_WRITE_TOKEN', '')
    vi.stubGlobal('fetch', fetchMock)
    ;({ downloadImagesLocally } = await import('@/lib/prom-import/download-images'))
    photos = { 11: await picture(200, 20), 22: await picture(20, 200) }
  })
  afterAll(async () => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
    await rm(cwd.dir, { recursive: true, force: true })
  })
  beforeEach(async () => {
    fetchMock.mockClear()
    for (const f of await readdir(files)) await rm(join(files, f))
  })

  const url = (id: number, name = 'kurtka') => `https://images.prom.ua/${id}_w2000_h2000_${name}.jpg`

  it('keeps one file, even when the product name in the address changed', async () => {
    const first = await downloadImagesLocally([url(11), url(22)])
    expect(new Set(first).size).toBe(2)
    expect(await readdir(files)).toHaveLength(4) // two photos and their small copies
    expect(await downloadImagesLocally([url(11, 'inshe'), url(22)], first)).toEqual(first)
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(await readdir(files)).toHaveLength(4)
  })

  it('regenerates a photo stored by the old pipeline instead of keeping it', async () => {
    // Old processing: plain WebP of the original, no trim/square/alpha.
    // A re-import must replace it with the v2 processed copy.
    await writeFile(join(files, '1700000000000-abc.webp'), await sharp(photos[11]).webp({ quality: 85 }).toBuffer())
    const old = '/uploads/products/1700000000000-abc.webp'
    const result = await downloadImagesLocally([url(11), url(22)], [old])
    expect(result[0]).not.toBe(old)
    expect(result[0]).toMatch(/\/src2-[0-9a-f]{32}\.webp$/)
    expect(result[1]).toMatch(/\/src2-[0-9a-f]{32}\.webp$/)
    expect(await readdir(files)).toHaveLength(5) // old file + two photos and their small copies
  })

  it('does the same in an S3 bucket', async () => {
    const bucket = new Map<string, Buffer>()
    const server: Server = createServer((req, res) => {
      const key = new URL(req.url ?? '/', 'http://s3').pathname
      const chunks: Buffer[] = []
      req.on('data', (c: Buffer) => chunks.push(c))
      req.on('end', () => {
        if (req.method === 'PUT') bucket.set(key, Buffer.concat(chunks))
        const body = bucket.get(key)
        res.statusCode = body ? 200 : 404
        res.end(req.method === 'GET' ? body : undefined)
      })
    })
    await new Promise<void>((done) => server.listen(0, '127.0.0.1', done))
    Object.assign(storage, { driver: 's3', endpoint: `http://127.0.0.1:${(server.address() as AddressInfo).port}` })
    try {
      const old = 'https://img.example.com/products/1700000000000-abc.webp'
      bucket.set('/photos/products/1700000000000-abc.webp', await sharp(photos[11]).webp({ quality: 85 }).toBuffer())
      const first = await downloadImagesLocally([url(11), url(22)], [old])
      expect(first[0]).not.toBe(old) // old-pipeline copy is regenerated as v2
      expect(first[0]).toMatch(/^https:\/\/img\.example\.com\/products\/src2-/)
      expect(first[1]).toMatch(/^https:\/\/img\.example\.com\/products\/src2-/)
      expect(await downloadImagesLocally([url(11), url(22)], first)).toEqual(first)
      expect(bucket.size).toBe(5) // old file + two photos and their small copies
      expect(await readdir(files)).toHaveLength(0)
    } finally {
      Object.assign(storage, { driver: 'local', endpoint: '' })
      server.close()
    }
  })
})
