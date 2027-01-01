import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import type { Pool } from 'pg'
import { liveDatabase } from './helpers/live-db'

vi.mock('next/cache', () => ({ unstable_cache: (fn: unknown) => fn, revalidateTag: () => {}, updateTag: () => {}, revalidatePath: () => {} }))

const live = await liveDatabase('design')

describe.skipIf(!live.available)('versions of the design', () => {
  let pool: Pool
  let store: typeof import('@/lib/design/store')
  let config: typeof import('@/lib/design/config')
  const bar = (text: string) => config.normalizeDesign({ template: 'warm', bar: { on: true, text: { uk: text, ru: '' } } })
  const textOf = (c: { bar: Record<string, unknown> }) => (c.bar.text as { uk: string }).uk
  const activeTemplate = async () => (await pool.query('SELECT active_template FROM store_settings WHERE id = 1')).rows[0].active_template

  beforeAll(async () => {
    pool = await live.create()
    await pool.query(`INSERT INTO store_settings (id, active_template) VALUES (1, 'berry') ON CONFLICT (id) DO UPDATE SET active_template = 'berry'`)
    store = await import('@/lib/design/store')
    config = await import('@/lib/design/config')
  }, 60_000)
  afterAll(() => live.drop())

  it('keeps the draft away from the shop until it is published', async () => {
    expect(await store.readLiveDesign()).toEqual(config.EMPTY_DESIGN)
    await store.writeDraft(bar('one'), 'Olha')
    await store.writeDraft(bar('two'), 'Olha')
    expect(textOf((await store.readDraftDesign()).config)).toBe('two')
    expect(await store.readLiveDesign()).toEqual(config.EMPTY_DESIGN)
    expect(await store.listVersions()).toEqual([])
    expect(await activeTemplate()).toBe('berry')
  })

  it('publishes: the draft is gone, the template is switched, the old look can be returned', async () => {
    await store.publishDesign(bar('two'), 'Olha')
    expect(textOf(await store.readLiveDesign())).toBe('two')
    expect((await store.readDraftDesign()).draft).toBe(false)
    expect(await activeTemplate()).toBe('warm')
    // Settings may switch the template later: a new draft starts from that one.
    expect((await store.readDraftDesign()).config.template).toBeNull()
    const [first, before] = await store.listVersions()
    expect(first).toMatchObject({ live: true, author: 'Olha' })
    expect(before).toMatchObject({ live: false, author: null })
    expect(await store.readVersion(before.id)).toEqual({ ...config.EMPTY_DESIGN, template: 'berry' })
  })

  it('survives two people publishing at once and keeps the last twenty versions', async () => {
    await Promise.all([store.publishDesign(bar('a'), 'A'), store.publishDesign(bar('b'), 'B')])
    const { rows } = await pool.query(`SELECT count(*)::int AS n FROM design_versions WHERE state = 'live'`)
    expect(rows[0].n).toBe(1)
    for (let i = 0; i < 22; i++) await store.publishDesign(bar(`v${i}`), 'A')
    const versions = await store.listVersions()
    expect(versions).toHaveLength(21)
    expect(textOf((await store.readVersion(versions[1].id))!)).toBe('v20')
  })

  it('switches the constructor off at once and keeps everything made in it', async () => {
    await store.publishDesign(bar('kept'), 'A')
    await store.switchDesign(true)
    expect(await store.isDesignOff()).toBe(true)
    const live = await store.readLiveDesign()
    expect(live.off).toBe(true)
    expect(textOf(live)).toBe('kept')
    await store.switchDesign(false)
    expect(await store.isDesignOff()).toBe(false)
  })

  it('keeps own templates: saves, writes over, deletes', async () => {
    const id = (await store.saveOwnTemplate(null, 'Mine', bar('mine'), 'A'))!
    expect(await store.saveOwnTemplate(id, 'Mine 2', bar('newer'), 'B')).toBe(id)
    expect(await store.listOwnTemplates()).toMatchObject([{ id, name: 'Mine 2', base: 'warm' }])
    expect(textOf((await store.readOwnTemplate(id))!)).toBe('newer')
    expect(await store.saveOwnTemplate(id + 1000, 'None', bar('x'), 'A')).toBeNull()
    for (let i = 1; i < store.MAX_OWN_TEMPLATES; i++) await store.saveOwnTemplate(null, `T${i}`, bar('x'), 'A')
    expect(await store.saveOwnTemplate(null, 'One too many', bar('x'), 'A')).toBeNull()
    await store.deleteOwnTemplate(id)
    expect(await store.readOwnTemplate(id)).toBeNull()
  })

  it('counts a picture of the design as used', async () => {
    const { isMediaInUse } = await import('@/lib/media')
    await store.writeDraft(config.normalizeDesign({ blocks: [{ type: 'banner', values: { image: '/uploads/banner.webp' } }] }), 'A')
    expect(await isMediaInUse('/uploads/banner.webp')).toBe(true)
    expect(await isMediaInUse('/uploads/other.webp')).toBe(false)
  })
})
