import { pool } from '@/lib/db'
import { normalizeDesign } from '@/lib/design/config'
import { inDates } from '@/lib/design/fields'
import { deletePlan, type PlanRow } from '@/lib/design/plans'
import { publishDesign } from '@/lib/design/store'
import { kyivDayBoundary } from '@/lib/shop/promo-dates'

/** Publishes the started plans without the last day and removes the finished ones. */
export async function settlePlans(now = new Date()): Promise<{ published: string[]; removed: number }> {
  const { rows } = await pool.query<PlanRow & { id: number; name: string; author: string | null }>(
    'SELECT id, name, config, starts_on AS "from", ends_on AS "to", author FROM design_plans ORDER BY starts_on, id',
  )
  const published: string[] = []
  let removed = 0
  for (const plan of rows) {
    if (plan.to === '') {
      if (!inDates(plan.from, '', now)) continue
      // Somebody may be in the middle of a draft: it stays.
      await publishDesign({ ...normalizeDesign(plan.config), off: false }, plan.author ?? plan.name, { keepDraft: true })
      await deletePlan(plan.id)
      published.push(plan.name)
    } else if (now > kyivDayBoundary(plan.to, true)) {
      await deletePlan(plan.id)
      removed++
    }
  }
  return { published, removed }
}
