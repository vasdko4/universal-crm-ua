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
    expect((await store.readShownDesign()).config).toEqual(config.EMPTY_DESIGN)
    await store.writeDraft(bar('one'), 'Olha')
    await store.writeDraft(bar('two'), 'Olha')
    expect(textOf((await store.readDraftDesign()).config)).toBe('two')
    expect((await store.readShownDesign()).config).toEqual(config.EMPTY_DESIGN)
    expect(await store.listVersions()).toEqual([])
    expect(await activeTemplate()).toBe('berry')
  })

  it('publishes: the draft is gone, the template is switched, the old look can be returned', async () => {
    await store.publishDesign(bar('two'), 'Olha')
    expect(textOf((await store.readShownDesign()).config)).toBe('two')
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
    const live = (await store.readShownDesign()).config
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

  it('refuses to write over another person until told to', async () => {
    await store.publishDesign(bar('base'), 'A')
    const seen = await store.designStamp()
    const mine = await store.writeDraft(bar('mine'), 'Olha', seen)
    expect(mine.conflict).toBeUndefined()
    const theirs = await store.writeDraft(bar('theirs'), 'Ivan', seen)
    expect(theirs.conflict).toMatchObject({ author: 'Olha', published: false })
    expect(textOf((await store.readDraftDesign()).config)).toBe('mine')
    expect((await store.writeDraft(bar('mine 2'), 'Olha', mine.stamp!)).conflict).toBeUndefined()
    const forced = await store.writeDraft(bar('theirs'), 'Ivan', null)
    expect((await store.publishDesign(bar('late'), 'Olha', { stamp: mine.stamp })).conflict).toMatchObject({ author: 'Ivan' })
    await store.publishDesign(bar('theirs'), 'Ivan', { stamp: forced.stamp })
    expect((await store.writeDraft(bar('old'), 'Olha', forced.stamp!)).conflict).toMatchObject({ author: 'Ivan', published: true })
    expect((await store.readDraftDesign()).draft).toBe(false)
    // Only one of two saves sent at the same moment gets through.
    const now = await store.designStamp()
    const both = await Promise.all(['a', 'b'].map((x) => store.writeDraft(bar(x), x, now)))
    expect(both.filter((r) => r.conflict)).toHaveLength(1)
    await store.deleteDraft()
  })

  it('shows a planned design on its days and brings the usual one back by itself', async () => {
    const plans = await import('@/lib/design/plans')
    const { settlePlans } = await import('@/lib/design/settle-plans')
    await store.publishDesign({ ...bar('usual'), template: 'warm' }, 'A')
    const at = (day: string) => store.readShownDesign(new Date(`${day}T12:00:00Z`))
    await plans.addPlan({ name: 'New Year', from: '2030-12-20', to: '2031-01-10', config: { ...bar('tree'), template: 'forest' }, author: 'A' })
    expect(textOf((await at('2030-12-19')).config)).toBe('usual')
    expect(await at('2030-12-25')).toMatchObject({ planned: true, config: { template: 'forest' } })
    expect(textOf((await at('2031-01-11')).config)).toBe('usual')
    await store.switchDesign(true)
    expect(await at('2030-12-25')).toMatchObject({ planned: false, config: { off: true } })
    await store.switchDesign(false)
    expect(await settlePlans(new Date('2030-12-25T12:00:00Z'))).toEqual({ published: [], removed: 0 })
    expect(await settlePlans(new Date('2031-01-11T12:00:00Z'))).toEqual({ published: [], removed: 1 })

    await plans.addPlan({ name: 'Spring', from: '2031-03-01', to: '', config: { ...bar('spring'), template: 'berry' }, author: 'A' })
    await store.writeDraft(bar('unfinished'), 'B')
    expect(textOf((await at('2031-03-02')).config)).toBe('spring')
    expect(await settlePlans(new Date('2031-02-28T12:00:00Z'))).toEqual({ published: [], removed: 0 })
    expect(await settlePlans(new Date('2031-03-01T12:00:00Z'))).toEqual({ published: ['Spring'], removed: 0 })
    expect(textOf((await at('2032-01-01')).config)).toBe('spring')
    expect(await activeTemplate()).toBe('berry')
    expect(textOf((await store.readDraftDesign()).config)).toBe('unfinished')
    for (let i = 0; i < plans.MAX_PLANS; i++) await plans.addPlan({ name: `P${i}`, from: '2040-01-01', to: '', config: bar('x'), author: 'A' })
    expect(await plans.addPlan({ name: 'One too many', from: '2040-01-01', to: '', config: bar('x'), author: 'A' })).toBeNull()
  })

  it('shows the live design in a database without the new tables', async () => {
    await pool.query('ALTER TABLE design_plans RENAME TO design_plans_away')
    expect(textOf((await store.readShownDesign()).config)).toBe('spring')
    await pool.query('ALTER TABLE design_plans_away RENAME TO design_plans')
  })

  it('counts views and presses of blocks per day', async () => {
    const { countBlocks, readBlockStats } = await import('@/lib/design/clicks')
    await countBlocks(['a', 'b'], ['a'])
    await countBlocks(['a'], [])
    await countBlocks([], [])
    await pool.query(`INSERT INTO design_clicks (block_id, day, views, clicks) VALUES ('a', CURRENT_DATE - 60, 100, 100)`)
    expect(await readBlockStats()).toEqual({ a: { views: 2, clicks: 1 }, b: { views: 1, clicks: 0 } })
  })

  it('keeps a font byte for byte', async () => {
    const fonts = await import('@/lib/design/fonts')
    const bytes = Buffer.from(Array.from({ length: 5000 }, (_, i) => i % 251))
    const id = (await fonts.addFont('Mine', { format: 'woff2', variable: true }, bytes))!
    expect(await fonts.listFonts()).toEqual([{ id, name: 'Mine', variable: true }])
    const file = (await fonts.readFontFile(id))!
    expect(file.type).toBe('font/woff2')
    expect(file.bytes.equals(bytes)).toBe(true)
    await fonts.deleteFont(id)
    expect(await fonts.readFontFile(id)).toBeNull()
  })

  it('counts a picture of the design as used', async () => {
    const { isMediaInUse } = await import('@/lib/media')
    await store.writeDraft(config.normalizeDesign({ blocks: [{ type: 'banner', values: { image: '/uploads/banner.webp' } }] }), 'A')
    expect(await isMediaInUse('/uploads/banner.webp')).toBe(true)
    expect(await isMediaInUse('/uploads/other.webp')).toBe(false)
  })
})
