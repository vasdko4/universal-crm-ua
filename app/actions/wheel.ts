'use server'

import { count, eq } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db'
import { discountWheel, wheelSpins } from '@/lib/db/schema'
import { assertPermission, assertWritePermission } from '@/lib/session'
import { auditLog } from '@/lib/audit-log'
import { getAdminDictionary } from '@/lib/i18n/admin/dictionaries'
import type { Locale } from '@/lib/i18n/config'
import { drawLimited, drawPrize, promoOptions, promosOf, type PromoOption, type SpinResult } from '@/lib/shop/prize-draw'
import { liveSegments, normalizeWheel, segmentLabel, type PublicWheel, type WheelConfig } from '@/lib/shop/wheel'

async function readWheel(): Promise<WheelConfig> {
  const [row] = await db.select().from(discountWheel).where(eq(discountWheel.id, 1)).limit(1)
  return normalizeWheel(row)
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

/** The browser only plays the animation: the segment is drawn here. */
export async function spinWheel(locale: Locale): Promise<SpinResult> {
  if (await drawLimited()) return { ok: false, reason: 'limit' }
  return drawPrize('wheel', await readWheel(), locale === 'ru' ? 'ru' : 'uk')
}

export type WheelAdminData = {
  wheel: WheelConfig
  promos: PromoOption[]
  spins: Record<string, number>
}

export async function getWheelAdmin(): Promise<WheelAdminData> {
  await assertPermission('modal_ads')
  const [wheel, promos, spinRows] = await Promise.all([
    readWheel(),
    promoOptions(),
    db
      .select({ id: wheelSpins.segmentId, value: count() })
      .from(wheelSpins)
      .where(eq(wheelSpins.game, 'wheel'))
      .groupBy(wheelSpins.segmentId),
  ])
  return { wheel, promos, spins: Object.fromEntries(spinRows.map((r) => [r.id, r.value])) }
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
