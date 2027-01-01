import { pool } from '@/lib/db'
import { normalizeDesign, type DesignConfig } from '@/lib/design/config'

/**
 * A design for some days. It is laid over the live version while its days last,
 * so the usual look comes back by itself even if nothing else works that minute.
 * One without the last day becomes the live version (settle-plans.ts, job design-plans).
 */
export type PlanRow = { config: unknown; from: string; to: string }
export type DesignPlan = { id: number; name: string; from: string; to: string; author: string | null }
export const MAX_PLANS = 20
export const PLAN_NAME_MAX = 80

/** The newest first: of two plans with the same days it is the one shown. */
export async function readPlanRows(): Promise<PlanRow[]> {
  const { rows } = await pool.query<PlanRow>('SELECT config, starts_on AS "from", ends_on AS "to" FROM design_plans ORDER BY id DESC')
  return rows
}

export async function listPlans(): Promise<DesignPlan[]> {
  const { rows } = await pool.query<DesignPlan>('SELECT id, name, starts_on AS "from", ends_on AS "to", author FROM design_plans ORDER BY starts_on, id DESC')
  return rows
}

/** Null when there are too many already. */
export async function addPlan(plan: { name: string; from: string; to: string; config: DesignConfig; author: string }): Promise<number | null> {
  const { rows } = await pool.query<{ id: number }>(
    `INSERT INTO design_plans (name, config, starts_on, ends_on, author)
     SELECT $1::varchar, $2::jsonb, $3::varchar, $4::varchar, $5::varchar WHERE (SELECT count(*) FROM design_plans) < ${MAX_PLANS} RETURNING id`,
    [plan.name, JSON.stringify(plan.config), plan.from, plan.to, plan.author],
  )
  return rows[0]?.id ?? null
}

export async function readPlan(id: number): Promise<DesignConfig | null> {
  const { rows } = await pool.query('SELECT config FROM design_plans WHERE id = $1', [id])
  return rows[0] ? normalizeDesign(rows[0].config) : null
}

export async function deletePlan(id: number): Promise<void> {
  await pool.query('DELETE FROM design_plans WHERE id = $1', [id])
}
