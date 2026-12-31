'use server'

import { db } from '@/lib/db'
import { modalAds } from '@/lib/db/schema'
import { and, count, desc, eq, lte, or, isNull, gte, sql } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { headers } from 'next/headers'
import { assertPermission, assertWritePermission } from '@/lib/session'
import { clientIpFromHeaders, isRateLimited } from '@/lib/api/rate-limit'
import { auditLog, fillAuditTemplate } from '@/lib/audit-log'
import { getAdminDictionary } from '@/lib/i18n/admin/dictionaries'
import { escapeLikeWildcards, ilikeEscaped, normPageParams, sanitizeSearch } from '@/lib/api/helpers'
import { kyivDayBoundary } from '@/lib/shop/promo-dates'
import { normalizeModalAdTheme, type ModalAdTheme } from '@/lib/shop/modal-ad-themes'

export type ModalAdTargetPage = 'all' | 'home' | 'catalog' | 'product' | 'cart'
export type ModalAdTrigger = 'delay' | 'scroll' | 'exit'
export type ModalAdFrequency = 'every' | 'session' | 'days'
export type ModalAdSize = 'small' | 'medium' | 'large'

export type ModalAdInput = {
  name: string
  title: string
  body?: string | null
  imageUrl?: string | null
  buttonText?: string | null
  buttonUrl?: string | null
  buttonColor?: string | null
  theme?: ModalAdTheme | string | null
  targetPages: ModalAdTargetPage[]
  triggerType: ModalAdTrigger
  triggerValue: number
  frequency: ModalAdFrequency
  frequencyDays?: number
  size: ModalAdSize
  startsAt: string
  endsAt?: string | null
  isActive?: boolean
}

export type ModalAdListParams = {
  search?: string
  status?: 'all' | 'active' | 'inactive'
  page?: number
  pageSize?: number
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const DATE_TIME_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/

/**
 * The form sends an exact moment (ISO with a zone); a plain date means the
 * whole day in the shop timezone. Anything else is null.
 */
function parseAdDate(value: unknown, endOfDay: boolean): Date | null {
  if (typeof value !== 'string') return null
  const raw = value.trim()
  if (!DATE_RE.test(raw) && !DATE_TIME_RE.test(raw)) return null
  const date = new Date(raw)
  if (Number.isNaN(date.getTime())) return null
  return DATE_RE.test(raw) ? kyivDayBoundary(raw, endOfDay) : date
}

function validate(input: ModalAdInput): string | null {
  if (!input.name?.trim()) return 'Название кампании обязательно'
  if (!input.title?.trim()) return 'Заголовок баннера обязателен'
  if (input.name.trim().length > 255) return 'Название кампании не должно превышать 255 символов'
  if (input.title.trim().length > 255) return 'Заголовок баннера не должен превышать 255 символов'
  if (input.body != null && input.body.trim().length > 20000) return 'Текст баннера слишком длинный'
  if (input.imageUrl != null && input.imageUrl.trim().length > 500) {
    return 'Ссылка на изображение не должна превышать 500 символов'
  }
  if (input.buttonText != null && input.buttonText.trim().length > 120) {
    return 'Текст кнопки не должен превышать 120 символов'
  }
  if (input.buttonUrl != null && input.buttonUrl.trim().length > 500) {
    return 'Ссылка кнопки не должна превышать 500 символов'
  }
  if (!input.targetPages?.length) return 'Выберите хотя бы одну страницу показа'
  if (
    !Array.isArray(input.targetPages) ||
    input.targetPages.some((t) => !['all', 'home', 'catalog', 'product', 'cart'].includes(t))
  ) {
    return 'Некорректная страница показа'
  }
  if (
    input.frequencyDays != null &&
    (!Number.isFinite(input.frequencyDays) || input.frequencyDays < 1 || input.frequencyDays > 3650)
  ) {
    return 'Период повторного показа должен быть от 1 до 3650 дней'
  }
  // BUGFIX: dates and enum-ish fields were trusted from the client — a bad
  // date string produced `Invalid Date` and a 500 on insert; unknown
  // trigger/frequency/size values slipped into the DB on direct calls.
  const startsAt = parseAdDate(input.startsAt, false)
  if (!startsAt) return 'Некорректная дата начала'
  const endsAt = input.endsAt ? parseAdDate(input.endsAt, true) : null
  if (input.endsAt && !endsAt) return 'Некорректная дата окончания'
  if (endsAt && endsAt < startsAt) return 'Дата окончания раньше даты начала'
  if (!['delay', 'scroll', 'exit'].includes(input.triggerType)) return 'Некорректный тип триггера'
  if (!['every', 'session', 'days'].includes(input.frequency)) return 'Некорректная частота показа'
  if (!['small', 'medium', 'large'].includes(input.size)) return 'Некорректный размер'
  if (!Number.isFinite(input.triggerValue)) return 'Некорректное значение триггера'
  if (input.triggerType === 'delay' && !(input.triggerValue >= 0 && input.triggerValue <= 300)) {
    return 'Задержка должна быть от 0 до 300 секунд'
  }
  if (input.triggerType === 'scroll' && !(input.triggerValue >= 1 && input.triggerValue <= 100)) {
    return 'Процент прокрутки должен быть от 1 до 100'
  }
  if (input.frequency === 'days' && !((input.frequencyDays ?? 0) >= 1)) {
    return 'Период повторного показа должен быть минимум 1 день'
  }
  if (input.buttonUrl?.trim() && !input.buttonText?.trim()) {
    return 'Укажите текст кнопки для ссылки'
  }
  if (input.buttonUrl?.trim() && !/^(https?:|mailto:|tel:|\/(?![/\\]))/i.test(input.buttonUrl.trim())) {
    return 'Ссылка кнопки должна начинаться с /, http(s):, mailto: или tel:'
  }
  if (input.buttonColor?.trim() && !/^#[0-9a-fA-F]{6}$/.test(input.buttonColor.trim())) {
    return 'Цвет кнопки должен быть в формате #RRGGBB'
  }
  return null
}

function toValues(input: ModalAdInput) {
  return {
    name: input.name.trim(),
    title: input.title.trim(),
    body: input.body?.trim() || null,
    imageUrl: input.imageUrl?.trim() || null,
    buttonText: input.buttonText?.trim() || null,
    buttonUrl: input.buttonUrl?.trim() || null,
    buttonColor: input.buttonColor?.trim() || '',
    theme: normalizeModalAdTheme(input.theme),
    targetPages: input.targetPages.includes('all') ? ['all'] : input.targetPages,
    triggerType: input.triggerType,
    triggerValue: Math.round(input.triggerValue),
    frequency: input.frequency,
    frequencyDays: Math.max(1, Math.round(input.frequencyDays ?? 7)),
    size: input.size,
    startsAt: parseAdDate(input.startsAt, false) ?? new Date(),
    endsAt: input.endsAt ? parseAdDate(input.endsAt, true) : null,
    isActive: input.isActive ?? false,
  }
}

export async function getModalAds(params: ModalAdListParams = {}) {
  await assertPermission('modal_ads')
  const { search = '', status = 'all', page: rawPage = 1, pageSize: rawPageSize = 8 } = params
  const { page, pageSize } = normPageParams(rawPage, rawPageSize, 8)
  const conditions = []
  const q = sanitizeSearch(search).trim()
  if (q) {
    conditions.push(
      or(ilikeEscaped(modalAds.name, `%${escapeLikeWildcards(q)}%`), ilikeEscaped(modalAds.title, `%${escapeLikeWildcards(q)}%`)),
    )
  }
  if (status === 'active') conditions.push(eq(modalAds.isActive, true))
  if (status === 'inactive') conditions.push(eq(modalAds.isActive, false))
  const where = conditions.length ? and(...conditions) : undefined

  const [rows, totalRows] = await Promise.all([
    db
      .select()
      .from(modalAds)
      .where(where)
      .orderBy(desc(modalAds.createdAt), desc(modalAds.id))
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db.select({ value: count() }).from(modalAds).where(where),
  ])

  const total = totalRows[0]?.value ?? 0
  return { items: rows, total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)) }
}

export async function createModalAd(input: ModalAdInput) {
  const user = await assertWritePermission('modal_ads')
  const error = validate(input)
  if (error) return { success: false, error }
  await db.insert(modalAds).values(toValues(input))
  void auditLog({
    userId: user.id, userName: user.name, userEmail: user.email,
    action: 'create', entity: 'modal_ad',
    details: fillAuditTemplate(getAdminDictionary(user.locale).auditLog.campaignCreated, { name: input.name }),
  })
  revalidatePath('/admin/modal-ads')
  return { success: true }
}

export async function updateModalAd(id: number, input: ModalAdInput) {
  const user = await assertWritePermission('modal_ads')
  const error = validate(input)
  if (error) return { success: false, error }
  const updated = await db
    .update(modalAds)
    .set({ ...toValues(input), updatedAt: new Date() })
    .where(eq(modalAds.id, id))
    .returning({ id: modalAds.id })
  if (updated.length === 0) return { success: false, error: 'Кампанию не знайдено' }
  void auditLog({
    userId: user.id, userName: user.name, userEmail: user.email,
    action: 'update', entity: 'modal_ad', entityId: id,
    details: fillAuditTemplate(getAdminDictionary(user.locale).auditLog.campaignUpdated, { name: input.name }),
  })
  revalidatePath('/admin/modal-ads')
  return { success: true }
}

export async function toggleModalAdActive(id: number, isActive: boolean) {
  const user = await assertWritePermission('modal_ads')
  const updated = await db.update(modalAds).set({ isActive, updatedAt: new Date() }).where(eq(modalAds.id, id))
    .returning({ id: modalAds.id })
  if (updated.length === 0) return { success: false, error: 'Кампанию не знайдено' }
  void auditLog({
    userId: user.id, userName: user.name, userEmail: user.email,
    action: 'toggle', entity: 'modal_ad', entityId: id,
    details: isActive ? getAdminDictionary(user.locale).auditLog.campaignEnabled : getAdminDictionary(user.locale).auditLog.campaignDisabled,
  })
  revalidatePath('/admin/modal-ads')
  return { success: true }
}

export async function deleteModalAd(id: number) {
  const user = await assertWritePermission('modal_ads')
  await db.delete(modalAds).where(eq(modalAds.id, id))
  void auditLog({
    userId: user.id, userName: user.name, userEmail: user.email,
    action: 'delete', entity: 'modal_ad', entityId: id,
    details: getAdminDictionary(user.locale).auditLog.campaignDeleted,
  })
  revalidatePath('/admin/modal-ads')
  return { success: true }
}

export async function resetModalAdStats(id: number) {
  await assertWritePermission('modal_ads')
  await db
    .update(modalAds)
    .set({ viewsCount: 0, clicksCount: 0, closesCount: 0, updatedAt: new Date() })
    .where(eq(modalAds.id, id))
  revalidatePath('/admin/modal-ads')
  return { success: true }
}

// ---------------------------------------------------------------------------
// Public (storefront) API — no permission checks, but read-only / rate-safe.
// ---------------------------------------------------------------------------

export type PublicModalAd = {
  id: number
  title: string
  body: string | null
  imageUrl: string | null
  buttonText: string | null
  buttonUrl: string | null
  buttonColor: string
  theme: ModalAdTheme
  targetPages: ModalAdTargetPage[]
  triggerType: ModalAdTrigger
  triggerValue: number
  frequency: ModalAdFrequency
  frequencyDays: number
  size: ModalAdSize
}

// Active campaigns within their date window. The client component picks the
// one matching the current page type and applies frequency capping locally.
// Grace period after a campaign's endsAt during which it keeps showing (and
// its link keeps working) instead of vanishing the instant the end time
// passes — a visitor mid-session (or reloading right around the deadline)
// still gets the full window instead of the offer disappearing under them.
const END_GRACE_MS = 15 * 60 * 1000

export async function getActiveModalAds(): Promise<PublicModalAd[]> {
  const now = new Date()
  const graceCutoff = new Date(now.getTime() - END_GRACE_MS)
  const rows = await db
    .select()
    .from(modalAds)
    .where(
      and(
        eq(modalAds.isActive, true),
        lte(modalAds.startsAt, now),
        or(isNull(modalAds.endsAt), gte(modalAds.endsAt, graceCutoff)),
      ),
    )
    .orderBy(desc(modalAds.createdAt))
    .limit(10)

  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    body: r.body,
    imageUrl: r.imageUrl,
    buttonText: r.buttonText,
    buttonUrl: r.buttonUrl,
    buttonColor: r.buttonColor ?? '',
    theme: normalizeModalAdTheme(r.theme),
    targetPages: (r.targetPages as ModalAdTargetPage[]) ?? ['all'],
    triggerType: r.triggerType as ModalAdTrigger,
    triggerValue: r.triggerValue,
    frequency: r.frequency as ModalAdFrequency,
    frequencyDays: r.frequencyDays,
    size: r.size as ModalAdSize,
  }))
}

const AD_EVENTS = new Set(['view', 'click', 'close'])

// Storefront analytics: bump the denormalized counter for a campaign.
export async function trackModalAdEvent(id: number, event: 'view' | 'click' | 'close') {
  // BUGFIX: public action with no rate limit — counters (views/clicks/closes)
  // could be inflated at will.
  const ip = clientIpFromHeaders(await headers())
  if (await isRateLimited('modal-ad-track', ip, 60)) {
    return { success: false }
  }
  if (!Number.isInteger(id) || id <= 0 || !AD_EVENTS.has(event)) return { success: false }
  const column =
    event === 'view' ? modalAds.viewsCount : event === 'click' ? modalAds.clicksCount : modalAds.closesCount
  await db
    .update(modalAds)
    .set({ [event === 'view' ? 'viewsCount' : event === 'click' ? 'clicksCount' : 'closesCount']: sql`${column} + 1` })
    .where(eq(modalAds.id, id))
  return { success: true }
}
