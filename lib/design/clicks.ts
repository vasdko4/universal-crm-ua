import { pool } from '@/lib/db'

/** How many times a block was seen and pressed. Only numbers per day: nothing about the visitor. */

export type BlockStats = Record<string, { views: number; clicks: number }>
export const STATS_DAYS = 30
const MAX_IDS = 60
const ID = /^[a-z0-9]{1,20}$/

export const cleanIds = (raw: unknown): string[] =>
  Array.isArray(raw) ? [...new Set(raw.slice(0, MAX_IDS).filter((id): id is string => typeof id === 'string' && ID.test(id)))] : []

/** One visit of a page; ids are checked against the design by the caller. */
export async function countBlocks(seen: string[], pressed: string[]): Promise<void> {
  // One order for everybody: two visitors at once must not wait for each other's rows.
  const ids = [...new Set([...seen, ...pressed])].sort((a, b) => a.localeCompare(b))
  if (ids.length === 0) return
  await pool.query(
    `INSERT INTO design_clicks (block_id, day, views, clicks)
     SELECT id, (now() AT TIME ZONE 'Europe/Kyiv')::date, (id = ANY($2::text[]))::int, (id = ANY($3::text[]))::int FROM unnest($1::text[]) AS id
     ON CONFLICT (block_id, day) DO UPDATE SET views = design_clicks.views + EXCLUDED.views, clicks = design_clicks.clicks + EXCLUDED.clicks`,
    [ids, seen, pressed],
  )
}

/** The last month; a database without the table yet has no numbers. */
export async function readBlockStats(): Promise<BlockStats> {
  const { rows } = await pool
    .query<{ id: string; views: number; clicks: number }>(
      `SELECT block_id AS id, sum(views)::int AS views, sum(clicks)::int AS clicks FROM design_clicks
        WHERE day > (now() AT TIME ZONE 'Europe/Kyiv')::date - ${STATS_DAYS} GROUP BY block_id`,
    )
    .catch(() => ({ rows: [] }))
  return Object.fromEntries(rows.map(({ id, views, clicks }) => [id, { views, clicks }]))
}
