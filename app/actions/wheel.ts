'use server'

import { createHash, randomBytes, randomInt } from 'node:crypto'
import { count, desc, eq, inArray, isNotNull, sql } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { cookies, headers } from 'next/headers'
import { db } from '@/lib/db'
import { discountWheel, promotions, wheelSpins } from '@/lib/db/schema'
import { assertPermission, assertWritePermission } from '@/lib/session'
import { clientIpFromHeaders, isRateLimited } from '@/lib/api/rate-limit'
import { auditLog } from '@/lib/audit-log'
import { getAdminDictionary } from '@/lib/i18n/admin/dictionaries'
import type { Locale } from '@/lib/i18n/config'
import {
  isPromoLive,
  liveSegments,
  normalizeWheel,
  pickSegment,
  segmentLabel,
  totalWeight,
  type PublicWheel,
  type WheelConfig,
  type WheelPrize,
  type WheelPromo,
} from '@/lib/shop/wheel'

const VISITOR_COOKIE = 'wheel_visitor'
const DAY_MS = 24 * 60 * 60 * 1000

const promoFields = {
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

const toPromo = (row: PromoRow): WheelPromo => ({
  ...row,
  code: row.code ?? '',
  discountValue: Number(row.discountValue),
  minOrderAmount: row.minOrderAmount == null ? null : Number(row.minOrderAmount),
})

async function readWheel(): Promise<WheelConfig> {
  const [row] = await db.select().from(discountWheel).where(eq(discountWheel.id, 1)).limit(1)
  return normalizeWheel(row)
}

async function promosOf(wheel: WheelConfig): Promise<WheelPromo[]> {
  const ids = wheel.segments.flatMap((s) => (s.promotionId === null ? [] : [s.promotionId]))
  if (!ids.length) return []
  const rows = await db.select(promoFields).from(promotions).where(inArray(promotions.id, ids))
  return rows.map(toPromo)
}

/** The wheel as the storefront shows it: no codes, no chances. Null = nothing to show. */
export async function getPublicWheel(locale: Locale): Promise<PublicWheel | null> {
  const wheel = await readWheel()
  if (!wheel.isActive) return null
  const promos = await promosOf(wheel)
  const segments = liveSegments(wheel.segments, promos)
  if (!segments.length) return null
  return {
    title: (locale === 'ru' && wheel.titleRu) || wheel.titleUk,
    text: (locale === 'ru' && wheel.textRu) || wheel.textUk,
    segments: segments.map((s) => ({
      id: s.id,
      label: segmentLabel(s, promos.find((p) => p.id === s.promotionId), locale),
    })),
    targetPages: wheel.targetPages,
    autoOpen: wheel.autoOpen,
    delaySeconds: wheel.delaySeconds,
    repeatDays: wheel.repeatDays,
  }
}

export type SpinResult =
  | { ok: true; repeated: boolean; prize: WheelPrize }
  | { ok: false; reason: 'closed' | 'limit' }

/**
 * One spin per visitor (cookie) in `repeatDays`; a second try answers with the
 * first prize. The browser only plays the animation: the segment is drawn here.
 */
export async function spinWheel(locale: Locale): Promise<SpinResult> {
  const lang: Locale = locale === 'ru' ? 'ru' : 'uk'
  const ip = clientIpFromHeaders(await headers())
  if (await isRateLimited('wheel-spin', ip, 30, DAY_MS, { relaxUnknown: true })) return { ok: false, reason: 'limit' }

  const wheel = await readWheel()
  if (!wheel.isActive) return { ok: false, reason: 'closed' }
  const promos = await promosOf(wheel)
  const segments = liveSegments(wheel.segments, promos)
  if (!segments.length) return { ok: false, reason: 'closed' }

  const jar = await cookies()
  let token = jar.get(VISITOR_COOKIE)?.value ?? ''
  if (!/^[a-f0-9]{48}$/.test(token)) {
    token = randomBytes(24).toString('hex')
    jar.set(VISITOR_COOKIE, token, {
      path: '/',
      maxAge: 365 * 24 * 60 * 60,
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
    })
  }
  const visitorHash = createHash('sha256').update(token).digest('hex')

  const spin = await db.transaction(async (tx) => {
    // Two clicks at once must not draw two prizes.
    await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtextextended(${visitorHash}, 0))`)
    const [last] = await tx
      .select()
      .from(wheelSpins)
      .where(eq(wheelSpins.visitorHash, visitorHash))
      .orderBy(desc(wheelSpins.createdAt), desc(wheelSpins.id))
      .limit(1)
    if (last && (wheel.repeatDays === 0 || Date.now() - last.createdAt.getTime() < wheel.repeatDays * DAY_MS)) {
      return { repeated: true, segmentId: last.segmentId, label: last.label, promotionId: last.promotionId }
    }
    const segment = pickSegment(segments, randomInt(totalWeight(segments)))
    const drawn = {
      segmentId: segment.id,
      label: segmentLabel(segment, promos.find((p) => p.id === segment.promotionId), lang),
      promotionId: segment.promotionId,
    }
    await tx.insert(wheelSpins).values({ visitorHash, ...drawn })
    return { repeated: false, ...drawn }
  })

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

export type WheelPromoOption = WheelPromo & { name: string; live: boolean }

export type WheelAdminData = {
  wheel: WheelConfig
  promos: WheelPromoOption[]
  spins: Record<string, number>
}

export async function getWheelAdmin(): Promise<WheelAdminData> {
  await assertPermission('modal_ads')
  const [wheel, promoRows, spinRows] = await Promise.all([
    readWheel(),
    db
      .select({ ...promoFields, name: promotions.name })
      .from(promotions)
      .where(sql`${promotions.type} = 'promocode' AND ${isNotNull(promotions.promoCode)}`)
      .orderBy(desc(promotions.isActive), desc(promotions.id))
      .limit(500),
    db.select({ id: wheelSpins.segmentId, value: count() }).from(wheelSpins).groupBy(wheelSpins.segmentId),
  ])
  return {
    wheel,
    promos: promoRows.map(({ name, ...row }) => {
      const promo = toPromo(row)
      return { ...promo, name, live: isPromoLive(promo) }
    }),
    spins: Object.fromEntries(spinRows.map((r) => [r.id, r.value])),
  }
}

export async function saveWheel(input: WheelConfig): Promise<{ success: true } | { success: false; error: string }> {
  const user = await assertWritePermission('modal_ads')
  const wheel = normalizeWheel(input)
  const t = getAdminDictionary(user.locale).wheel
  if (wheel.isActive) {
    if (wheel.segments.length < 2) return { success: false, error: t.errorFewSegments }
    if (!liveSegments(wheel.segments, await promosOf(wheel)).length) return { success: false, error: t.errorNoPrize }
  }
  const values = { ...wheel, updatedAt: new Date() }
  await db
    .insert(discountWheel)
    .values({ id: 1, ...values })
    .onConflictDoUpdate({ target: discountWheel.id, set: values })
  void auditLog({
    userId: user.id, userName: user.name, userEmail: user.email,
    action: 'update', entity: 'modal_ad',
    details: wheel.isActive ? t.auditOn : t.auditOff,
  })
  revalidatePath('/admin/modal-ads/wheel')
  return { success: true }
}
