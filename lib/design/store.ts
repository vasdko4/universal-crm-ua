import { unstable_cache } from 'next/cache'
import type { PoolClient } from 'pg'
import { pool, withDbClient } from '@/lib/db'
import { EMPTY_DESIGN, normalizeDesign, type DesignConfig } from '@/lib/design/config'
import { activePlan } from '@/lib/design/plan-days'
import { readPlanRows, type PlanRow } from '@/lib/design/plans'
import { themePalette } from '@/lib/design/theme'
import { getTemplate, type TemplateId } from '@/lib/shop/templates'

/** Versions of the storefront design: one draft, one live, the last ones before it. */

export const DESIGN_TAG = 'design'
const KEEP_OLD = 20

const readLiveRow = unstable_cache(
  async (): Promise<{ live: unknown; plans: PlanRow[] }> => {
    const [{ rows }, plans] = await Promise.all([
      pool.query(`SELECT config FROM design_versions WHERE state = 'live'`),
      // A database not updated yet has no plans; the live design must still show.
      readPlanRows().catch(() => []),
    ])
    return { live: rows[0]?.config ?? null, plans }
  },
  ['design-live-plans'],
  { tags: [DESIGN_TAG], revalidate: 3600 },
)

/**
 * What visitors see: the plan of these days over the live version. Only a plan
 * names its template, the live one follows the settings. A database without the
 * tables yet shows the template as it is.
 */
export async function readShownDesign(now = new Date()): Promise<{ config: DesignConfig; planned: boolean }> {
  try {
    const { live, plans } = await readLiveRow()
    const config = normalizeDesign(live)
    const plan = activePlan(plans, now)
    return plan ? { config: { ...normalizeDesign(plan.config), off: config.off }, planned: !config.off } : { config, planned: false }
  } catch (e) {
    console.error('[design] read failed:', (e as Error).message)
    return { config: EMPTY_DESIGN, planned: false }
  }
}

/** The draft, or the live version when nothing is being changed. */
export async function readDraftDesign(): Promise<{ config: DesignConfig; draft: boolean }> {
  const { rows } = await pool.query<{ state: string; config: unknown }>(
    `SELECT state, config FROM design_versions WHERE state IN ('draft', 'live') ORDER BY state LIMIT 1`,
  )
  const config = normalizeDesign(rows[0]?.config)
  // The template on the site is the one in the settings, where it can be changed too.
  return rows[0]?.state === 'draft' ? { config, draft: true } : { config: { ...config, template: null }, draft: false }
}

const UPSERT = (state: 'draft' | 'live') => `
  INSERT INTO design_versions (state, config, author, updated_at) VALUES ('${state}', $1::jsonb, $2, clock_timestamp())
  ON CONFLICT (state) WHERE state IN ('draft', 'live')
  DO UPDATE SET config = EXCLUDED.config, author = EXCLUDED.author, updated_at = clock_timestamp()`

/** Somebody else changed the draft or published since this editor read it. */
export type DesignConflict = { author: string | null; at: string; published: boolean }
/** `stamp` names the state the editor last saw; null = write over whatever is there. */
export type Written = { stamp: string; conflict?: undefined } | { stamp?: undefined; conflict: DesignConflict }

const STAMP = `
  SELECT COALESCE(string_agg(state || ':' || id || ':' || extract(epoch FROM updated_at), ' ' ORDER BY state), 'new') AS stamp
    FROM design_versions WHERE state IN ('draft', 'live')`

export async function designStamp(db: Pick<PoolClient, 'query'> = pool): Promise<string> {
  return (await db.query<{ stamp: string }>(STAMP)).rows[0].stamp
}

/** One writer at a time; nothing is written when the stamp is old. */
async function write(stamp: string | null, change: (client: PoolClient) => Promise<void>): Promise<Written> {
  return withDbClient(async (client) => {
    await client.query('BEGIN')
    try {
      await client.query('LOCK TABLE design_versions IN SHARE ROW EXCLUSIVE MODE')
      if (stamp !== null && stamp !== (await designStamp(client))) {
        const { rows } = await client.query<{ state: string; author: string | null; updated_at: Date }>(
          `SELECT state, author, updated_at FROM design_versions WHERE state IN ('draft', 'live') ORDER BY updated_at DESC LIMIT 1`,
        )
        await client.query('ROLLBACK')
        const last = rows[0]
        return { conflict: { author: last?.author ?? null, at: new Date(last?.updated_at ?? Date.now()).toISOString(), published: last?.state === 'live' } }
      }
      await change(client)
      const next = await designStamp(client)
      await client.query('COMMIT')
      return { stamp: next }
    } catch (e) {
      await client.query('ROLLBACK')
      throw e
    }
  })
}

export const writeDraft = (config: DesignConfig, author: string, stamp: string | null = null): Promise<Written> =>
  write(stamp, async (client) => {
    await client.query(UPSERT('draft'), [JSON.stringify(config), author])
  })

export async function deleteDraft(): Promise<void> {
  await pool.query(`DELETE FROM design_versions WHERE state = 'draft'`)
}

/**
 * Puts a version on the site in one transaction: the live one becomes an old
 * one, the template of the version is switched on, the draft is gone.
 */
export const publishDesign = (config: DesignConfig, author: string, { stamp = null, keepDraft = false }: { stamp?: string | null; keepDraft?: boolean } = {}): Promise<Written> =>
  write(stamp, async (client) => {
    // The first version remembers the shop as it was before the constructor.
    await client.query(
      `INSERT INTO design_versions (state, config, author, updated_at)
       SELECT 'old', jsonb_build_object('template', s.active_template), NULL, now()
         FROM store_settings s
        WHERE s.id = 1 AND NOT EXISTS (SELECT 1 FROM design_versions WHERE state = 'live')`,
    )
    await client.query(`UPDATE design_versions SET state = 'old' WHERE state = 'live'`)
    await client.query(UPSERT('live'), [JSON.stringify(config), author])
    if (config.template) {
      await client.query('UPDATE store_settings SET active_template = $1 WHERE id = 1', [config.template])
    }
    if (!keepDraft) await client.query(`DELETE FROM design_versions WHERE state = 'draft'`)
    await client.query(
      `DELETE FROM design_versions WHERE state = 'old' AND id NOT IN (
         SELECT id FROM design_versions WHERE state = 'old' ORDER BY updated_at DESC, id DESC LIMIT ${KEEP_OLD})`,
    )
  })

export type DesignVersion = { id: number; live: boolean; author: string | null; at: string }

export async function listVersions(): Promise<DesignVersion[]> {
  const { rows } = await pool.query<{ id: number; state: string; author: string | null; updated_at: Date }>(
    `SELECT id, state, author, updated_at FROM design_versions WHERE state <> 'draft'
      ORDER BY state = 'live' DESC, updated_at DESC, id DESC`,
  )
  return rows.map((r) => ({ id: r.id, live: r.state === 'live', author: r.author, at: new Date(r.updated_at).toISOString() }))
}

export async function readVersion(id: number): Promise<DesignConfig | null> {
  const { rows } = await pool.query(`SELECT config FROM design_versions WHERE id = $1 AND state <> 'draft'`, [id])
  return rows[0] ? normalizeDesign(rows[0].config) : null
}

/** The switch of the constructor acts at once: it is the way out of a broken design. */
export async function switchDesign(off: boolean): Promise<void> {
  await pool.query(`UPDATE design_versions SET config = config || jsonb_build_object('off', $1::boolean) WHERE state = 'live'`, [off])
}

/** Whether visitors see the template without the constructor. */
export async function isDesignOff(): Promise<boolean> {
  const { rows } = await pool.query<{ off: boolean }>(`SELECT config->'off' = 'true'::jsonb AS off FROM design_versions WHERE state = 'live'`)
  return rows[0]?.off === true
}

export type OwnTemplate = { id: number; name: string; base: TemplateId; colors: string[]; at: string }
export const MAX_OWN_TEMPLATES = 50
export const TEMPLATE_NAME_MAX = 80

export async function listOwnTemplates(): Promise<OwnTemplate[]> {
  const { rows } = await pool.query<{ id: number; name: string; config: unknown; updated_at: Date }>(
    'SELECT id, name, config, updated_at FROM design_templates ORDER BY updated_at DESC, id DESC',
  )
  return rows.map((r) => {
    const config = normalizeDesign(r.config)
    const base = getTemplate(config.template ?? 'classic')
    const palette = themePalette(base, config.themes[base.id] ?? {})
    const { bg, primary, accent } = base.swatches
    return { id: r.id, name: r.name, base: base.id, colors: [palette.background ?? bg, palette.primary ?? primary, palette.pop ?? accent], at: new Date(r.updated_at).toISOString() }
  })
}

/** A new template, or the chosen one written over. Null when there is no room or no such template. */
export async function saveOwnTemplate(id: number | null, name: string, config: DesignConfig, author: string): Promise<number | null> {
  const values = [name, JSON.stringify(config), author]
  const { rows } = id
    ? await pool.query<{ id: number }>('UPDATE design_templates SET name = $1, config = $2::jsonb, author = $3, updated_at = now() WHERE id = $4 RETURNING id', [...values, id])
    : await pool.query<{ id: number }>(
        `INSERT INTO design_templates (name, config, author)
         SELECT $1::varchar, $2::jsonb, $3::varchar WHERE (SELECT count(*) FROM design_templates) < ${MAX_OWN_TEMPLATES} RETURNING id`, values)
  return rows[0]?.id ?? null
}

export async function readOwnTemplate(id: number): Promise<DesignConfig | null> {
  const { rows } = await pool.query('SELECT config FROM design_templates WHERE id = $1', [id])
  return rows[0] ? normalizeDesign(rows[0].config) : null
}

export async function deleteOwnTemplate(id: number): Promise<void> {
  await pool.query('DELETE FROM design_templates WHERE id = $1', [id])
}
