import 'server-only'
import { secureCookies } from '@/lib/secure-cookies'
import { createHash, randomBytes, randomInt } from 'node:crypto'
import { and, desc, eq, inArray, sql } from 'drizzle-orm'
import { cookies, headers } from 'next/headers'
import { clientIpFromHeaders, isRateLimited } from '@/lib/api/rate-limit'
import { db } from '@/lib/db'
import { promotions, wheelSpins } from '@/lib/db/schema'
import type { Locale } from '@/lib/i18n/config'
import {
  isPromoLive,
  liveSegments,
  pickSegment,
  segmentLabel,
  totalWeight,
  type WheelConfig,
  type WheelPrize,
  type WheelPromo,
} from '@/lib/shop/wheel'

/** Draws prizes for the discount wheel and the holiday games: same codes, same limits. */

const VISITOR_COOKIE = 'wheel_visitor'
const DAY_MS = 24 * 60 * 60 * 1000

export const promoFields = {
  id: promotions.id,
  code: promotions.promoCode,
  discountType: promotions.discountType,
  discountValue: promotions.discountValue,
  isActive: promotions.isActive,
  startsAt: promotions.startsAt,
  endsAt: promotions.endsAt,
  usageLimit: promotions.usageLimit,
  usedCount: promotions.usedCount,
  minOrderAmount: promotions.minOrderAmount,
}

type PromoRow = Omit<WheelPromo, 'code' | 'discountValue' | 'minOrderAmount'> & {
  code: string | null
  discountValue: string
  minOrderAmount: string | null
}

export const toPromo = (row: PromoRow): WheelPromo => ({
  ...row,
  code: row.code ?? '',
  discountValue: Number(row.discountValue),
  minOrderAmount: row.minOrderAmount == null ? null : Number(row.minOrderAmount),
})

export async function promosOf({ segments }: Pick<WheelConfig, 'segments'>): Promise<WheelPromo[]> {
  const ids = segments.flatMap((s) => (s.promotionId === null ? [] : [s.promotionId]))
  if (!ids.length) return []
  const rows = await db.select(promoFields).from(promotions).where(inArray(promotions.id, ids))
  return rows.map(toPromo)
}

export type PromoOption = WheelPromo & { name: string; live: boolean }

/** Promo codes an admin can put up as a prize. */
export async function promoOptions(): Promise<PromoOption[]> {
  const rows = await db
    .select({ ...promoFields, name: promotions.name })
    .from(promotions)
    .where(sql`${promotions.type} = 'promocode' AND ${promotions.promoCode} IS NOT NULL`)
    .orderBy(desc(promotions.isActive), desc(promotions.id))
    .limit(500)
  return rows.map(({ name, ...row }) => {
    const promo = toPromo(row)
    return { ...promo, name, live: isPromoLive(promo) }
  })
}

export type SpinResult =
  | { ok: true; repeated: boolean; prize: WheelPrize }
  | { ok: false; reason: 'closed' | 'limit' | 'low' }

async function visitorToken(): Promise<string> {
  const jar = await cookies()
  const known = jar.get(VISITOR_COOKIE)?.value ?? ''
  if (/^[a-f0-9]{48}$/.test(known)) return known
  const token = randomBytes(24).toString('hex')
  jar.set(VISITOR_COOKIE, token, {
    path: '/',
    maxAge: 365 * 24 * 60 * 60,
    httpOnly: true,
    sameSite: 'lax',
    // Over plain http the browser drops a secure cookie, and everybody could draw again and again.
    secure: secureCookies(),
  })
  return token
}

const visitorHashOf = (token: string) => createHash('sha256').update(token).digest('hex')

/** Hash of a visitor who has already drawn, or null. Sets no cookie: pages may ask for it. */
export async function knownVisitorHash(): Promise<string | null> {
  const token = (await cookies()).get(VISITOR_COOKIE)?.value ?? ''
  return /^[a-f0-9]{48}$/.test(token) ? visitorHashOf(token) : null
}

/** True when this address has drawn too often today, over the wheel and all games. */
export async function drawLimited(): Promise<boolean> {
  const ip = clientIpFromHeaders(await headers())
  return isRateLimited('wheel-spin', ip, 30, DAY_MS, { relaxUnknown: true })
}

/**
 * One prize per visitor (cookie) and game in `repeatDays`; a second try answers
 * with the first prize. `stars` is the result of a game as the browser reports it:
 * it opens the better prizes, so those codes need a limit of their own too.
 */
export async function drawPrize(game: string, config: WheelConfig, locale: Locale, stars = 3): Promise<SpinResult> {
  if (!config.isActive) return { ok: false, reason: 'closed' }
  const promos = await promosOf(config)
  const segments = liveSegments(config.segments, promos)
  if (!segments.length) return { ok: false, reason: 'closed' }

  const visitorHash = visitorHashOf(await visitorToken())
  const spin = await db.transaction(async (tx) => {
    // Two clicks at once must not draw two prizes.
    await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtextextended(${visitorHash}, 0))`)
    const [last] = await tx
      .select()
      .from(wheelSpins)
      .where(and(eq(wheelSpins.visitorHash, visitorHash), eq(wheelSpins.game, game)))
      .orderBy(desc(wheelSpins.createdAt), desc(wheelSpins.id))
      .limit(1)
    if (last && (config.repeatDays === 0 || Date.now() - last.createdAt.getTime() < config.repeatDays * DAY_MS)) {
      return { repeated: true, segmentId: last.segmentId, label: last.label, promotionId: last.promotionId }
    }
    const open = segments.filter((s) => (s.stars ?? 1) <= stars)
    if (!open.length) return null
    const segment = pickSegment(open, randomInt(totalWeight(open)))
    const drawn = {
      segmentId: segment.id,
      label: segmentLabel(segment, promos.find((p) => p.id === segment.promotionId), locale),
      promotionId: segment.promotionId,
    }
    await tx.insert(wheelSpins).values({ visitorHash, game, ...drawn })
    return { repeated: false, ...drawn }
  })

  if (!spin) return { ok: false, reason: 'low' }

  // The prize of an earlier spin may be off the wheel by now but still valid.
  let promo = promos.find((p) => p.id === spin.promotionId)
  if (!promo && spin.promotionId !== null) {
    const [row] = await db.select(promoFields).from(promotions).where(eq(promotions.id, spin.promotionId)).limit(1)
    promo = row && toPromo(row)
  }
  const usable = promo && isPromoLive(promo) ? promo : null
  return {
    ok: true,
    repeated: spin.repeated,
    prize: {
      segmentId: spin.segmentId,
      label: spin.label,
      promo: spin.promotionId !== null,
      code: usable?.code ?? null,
      minOrderAmount: usable?.minOrderAmount ?? null,
      endsAt: usable?.endsAt ? new Date(usable.endsAt).toISOString() : null,
    },
  }
}
