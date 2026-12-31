/**
 * ROAS report math: campaign (source/medium/campaign, last-touch from
 * orders.utm_*) -> orders -> revenue -> ROAS.
 *
 * Revenue comes from real paid/fulfilled orders (see getCampaignReport in
 * app/actions/analytics.ts). Spend is entered manually in the report UI and
 * kept in store_settings.ads_spend — ad platforms are not connected, so
 * there is no automatic spend source. All math lives here so it is
 * unit-testable without a database.
 */

import type { AdsSpendEntry } from '@/lib/store-settings-normalize'

export type CampaignReportRow = {
  source: string
  medium: string
  campaign: string
  orders: number
  revenue: number
  /** Manual ad spend (UAH) for this campaign, null when not entered. */
  spend: number | null
  /** revenue / spend. null when spend is missing or zero — not "infinite". */
  roas: number | null
}

/** Sentinel used in the DB query for orders with no utm_source. */
export const DIRECT_SOURCE_SENTINEL = '(direct)'

export function spendKey(source: string, medium: string, campaign: string): string {
  return `${source}\u0000${medium}\u0000${campaign}`
}

/**
 * ROAS = revenue / spend. Returns null when spend is unknown or zero —
 * reporting "infinite" ROAS for a campaign with unentered spend would be a
 * lie the dashboard should not print.
 */
export function calcRoas(revenue: number, spend: number | null): number | null {
  if (spend == null || !Number.isFinite(spend) || spend <= 0) return null
  if (!Number.isFinite(revenue) || revenue < 0) return null
  return revenue / spend
}

export type SpendPeriod = { from: string; to: string }

const DAY_MS = 86_400_000
const dayMs = (day: string) => Date.parse(`${day}T00:00:00Z`)
const addDays = (day: string, n: number) => new Date(dayMs(day) + n * DAY_MS).toISOString().slice(0, 10)
const daysBetween = (from: string, to: string) => Math.round((dayMs(to) - dayMs(from)) / DAY_MS) + 1
const round2 = (n: number) => Math.round(n * 100) / 100

/** The part of a spend entry that falls on the days from..to, spread evenly over its own days. */
function spendInside(e: AdsSpendEntry, from: string, to: string): number | null {
  // Entered before periods existed: nobody knows which days it was for.
  if (!e.from || !e.to) return e.spend
  const start = e.from > from ? e.from : from
  const end = e.to < to ? e.to : to
  if (start > end) return null
  return (e.spend * daysBetween(start, end)) / daysBetween(e.from, e.to)
}

/**
 * Joins manual spend onto the DB rows. Spend is matched by the (source,
 * medium, campaign) triple and the report period; rows without a match keep
 * spend=null.
 */
export function mergeSpendIntoReport(
  rows: Array<{ source: string; medium: string; campaign: string; orders: number; revenue: number }>,
  spendEntries: AdsSpendEntry[],
  period: SpendPeriod,
): CampaignReportRow[] {
  const spendByKey = new Map<string, number>()
  for (const e of spendEntries) {
    if (typeof e?.spend !== 'number' || !Number.isFinite(e.spend) || e.spend < 0) continue
    const part = spendInside(e, period.from, period.to)
    if (part == null) continue
    const key = spendKey(e.source, e.medium, e.campaign)
    spendByKey.set(key, (spendByKey.get(key) ?? 0) + part)
  }
  return rows.map((r) => {
    const found = spendByKey.get(spendKey(r.source, r.medium, r.campaign))
    const spend = found == null ? null : round2(found)
    return { ...r, spend, roas: calcRoas(r.revenue, spend) }
  })
}

export type SpendChange = { source: string; medium: string; campaign: string; spend: number | null }

/**
 * Sanitizes the spend form payload. Invalid rows are dropped, not coerced — a
 * typo like "abc" must not become 0 and silently claim a campaign was free.
 * An empty field means "remove". Duplicates collapse (last wins).
 */
export function validateSpendChanges(input: unknown): SpendChange[] {
  if (!Array.isArray(input)) return []
  const byKey = new Map<string, SpendChange>()
  for (const raw of input) {
    if (typeof raw !== 'object' || raw === null) continue
    const r = raw as Record<string, unknown>
    const text = (v: unknown) => (typeof v === 'string' ? v.trim().slice(0, 150) : '')
    const source = text(r.source)
    const medium = text(r.medium)
    const campaign = text(r.campaign)
    if (!source) continue
    const empty = r.spend == null || (typeof r.spend === 'string' && r.spend.trim() === '')
    const spend = empty ? null : Number(r.spend)
    if (spend != null && (!Number.isFinite(spend) || spend < 0)) continue
    byKey.set(spendKey(source, medium, campaign), {
      source,
      medium,
      campaign,
      spend: spend == null ? null : round2(spend),
    })
  }
  return [...byKey.values()]
}

/** Replaces the spend of the changed campaigns inside the period; what lies outside it stays. */
export function applySpendChanges(
  stored: AdsSpendEntry[],
  changes: SpendChange[],
  { from, to }: SpendPeriod,
): AdsSpendEntry[] {
  const changed = new Set(changes.map((c) => spendKey(c.source, c.medium, c.campaign)))
  const kept = stored.flatMap((e) => {
    if (!changed.has(spendKey(e.source, e.medium, e.campaign))) return [e]
    if (!e.from || !e.to) return []
    if (e.to < from || e.from > to) return [e]
    const parts: AdsSpendEntry[] = []
    if (e.from < from) parts.push({ ...e, to: addDays(from, -1) })
    if (e.to > to) parts.push({ ...e, from: addDays(to, 1) })
    return parts.map((p) => ({ ...p, spend: round2(spendInside(e, p.from as string, p.to as string) ?? 0) }))
  })
  const added = changes.flatMap(({ spend, ...key }) => (spend == null ? [] : [{ ...key, spend, from, to }]))
  return [...kept, ...added]
}
