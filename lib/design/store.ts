import { unstable_cache } from 'next/cache'
import { pool, withDbClient } from '@/lib/db'
import { EMPTY_DESIGN, normalizeDesign, type DesignConfig } from '@/lib/design/config'

/** Versions of the storefront design: one draft, one live, the last ones before it. */

export const DESIGN_TAG = 'design'
const KEEP_OLD = 20

const readLiveRow = unstable_cache(
  async (): Promise<unknown> => {
    const { rows } = await pool.query(`SELECT config FROM design_versions WHERE state = 'live'`)
    return rows[0]?.config ?? null
  },
  ['design-live'],
  { tags: [DESIGN_TAG], revalidate: 3600 },
)

/** What visitors see. A database without the table yet shows the template as it is. */
export async function readLiveDesign(): Promise<DesignConfig> {
  try {
    return normalizeDesign(await readLiveRow())
  } catch (e) {
    console.error('[design] read failed:', (e as Error).message)
    return EMPTY_DESIGN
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
  INSERT INTO design_versions (state, config, author, updated_at) VALUES ('${state}', $1::jsonb, $2, now())
  ON CONFLICT (state) WHERE state IN ('draft', 'live')
  DO UPDATE SET config = EXCLUDED.config, author = EXCLUDED.author, updated_at = now()`

export async function writeDraft(config: DesignConfig, author: string): Promise<void> {
  await pool.query(UPSERT('draft'), [JSON.stringify(config), author])
}

export async function deleteDraft(): Promise<void> {
  await pool.query(`DELETE FROM design_versions WHERE state = 'draft'`)
}

/**
 * Puts a version on the site in one transaction: the live one becomes an old
 * one, the template of the version is switched on, the draft is gone.
 */
export async function publishDesign(config: DesignConfig, author: string): Promise<void> {
  await withDbClient(async (client) => {
    await client.query('BEGIN')
    try {
      // Two people publishing at once must not lose a version.
      await client.query('LOCK TABLE design_versions IN SHARE ROW EXCLUSIVE MODE')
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
      await client.query(`DELETE FROM design_versions WHERE state = 'draft'`)
      await client.query(
        `DELETE FROM design_versions WHERE state = 'old' AND id NOT IN (
           SELECT id FROM design_versions WHERE state = 'old' ORDER BY updated_at DESC, id DESC LIMIT ${KEEP_OLD})`,
      )
      await client.query('COMMIT')
    } catch (e) {
      await client.query('ROLLBACK')
      throw e
    }
  })
}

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
