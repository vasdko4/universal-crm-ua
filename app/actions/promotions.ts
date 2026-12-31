'use server'

import { randomInt } from 'node:crypto'
import { headers } from 'next/headers'
import { db, withDbClient, dbForClient } from '@/lib/db'
import { promotions, promotionUsages, productGroups, productGroupItems, products } from '@/lib/db/schema'
import { and, asc, count, desc, eq, inArray, isNull, or, sql } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { revalidateStorefront } from '@/lib/shop/cache'
import { assertPermission, assertWritePermission } from '@/lib/session'
import { clientIpFromHeaders, isRateLimited } from '@/lib/api/rate-limit'
import { getLocale } from '@/lib/i18n/server'
import { getDictionary, fillTemplate } from '@/lib/i18n/dictionaries'
import { escapeLikeWildcards, ilikeEscaped, sanitizeSearch } from '@/lib/api/helpers'
import { normalizeCatalogPaging } from '@/lib/shop/catalog-paging'
import { recordPromotionUsageInternal } from '@/lib/shop/promo-usage'
import { isUniqueViolation } from '@/lib/db/errors'
import { kyivDayBoundary } from '@/lib/shop/promo-dates'
import { ADMIN_MAX_LEN, INT32_MAX, MONEY_12_2_MAX, adminStringTooLong } from '@/lib/shop/checkout-validation'

export type PromotionInput = {
  type: 'promocode' | 'discount'
  name: string
  discountType: 'percentage' | 'fixed'
  discountValue: number
  promoCode?: string | null
  targetType: 'all' | 'groups' | 'products'
  targetGroupIds?: number[]
  targetProductIds?: number[]
  usageLimit?: number | null
  minOrderAmount?: number | null
  noStacking?: boolean
  excludeWholesale?: boolean
  startsAt: string
  endsAt?: string | null
  isActive?: boolean
}

export type PromotionListParams = {
  search?: string
  status?: 'all' | 'active' | 'inactive'
  page?: number
  pageSize?: number
}

async function assertUniquePromoCode(code: string | null | undefined, exceptId?: number): Promise<string | null> {
  const normalized = code?.trim().toUpperCase() || null
  if (!normalized) return null
  const [dup] = await db
    .select({ id: promotions.id })
    .from(promotions)
    .where(
      and(
        eq(promotions.type, 'promocode'),
        sql`UPPER(${promotions.promoCode}) = ${normalized}`,
        exceptId != null ? sql`${promotions.id} <> ${exceptId}` : sql`true`,
      ),
    )
    .limit(1)
  return dup ? 'Промокод уже используется другой акцией' : null
}

// BUGFIX: assertUniquePromoCode above is an app-level pre-check — two
// parallel creates/updates with the same code could both pass it, and the
// loser would hit the DB unique index (promotions_promo_code_unique) as an
// unhandled 500. Convert that into the same friendly error.

const DUP_CODE_ERROR = 'Промокод уже используется другой акцией'

const PROMOTION_TYPES = ['promocode', 'discount'] as const
const PROMOTION_DISCOUNT_TYPES = ['percentage', 'fixed'] as const
const PROMOTION_TARGET_TYPES = ['all', 'groups', 'products'] as const
const MAX_TARGET_IDS = 200

function validateTargetIds(ids: unknown, label: string): string | null {
  if (!Array.isArray(ids)) return `${label} мають бути списком ідентифікаторів`
  if (ids.length > MAX_TARGET_IDS) return `${label}: не більше ${MAX_TARGET_IDS}`
  for (const id of ids) {
    if (typeof id !== 'number' || !Number.isInteger(id) || id < 1) {
      return `${label} мають бути цілими числами від 1`
    }
  }
  return null
}

function validate(input: PromotionInput): string | null {
  if (!input || typeof input !== 'object') return 'Некорректні дані акції'
  // Enum allowlists: a direct action call (not the admin form) used to be
  // able to store an arbitrary type/discountType/targetType, which then
  // broke eligibility evaluation downstream. Reject anything outside the
  // known sets up front.
  if (!(PROMOTION_TYPES as readonly string[]).includes(input.type)) {
    return 'Невідомий тип акції'
  }
  if (!(PROMOTION_DISCOUNT_TYPES as readonly string[]).includes(input.discountType)) {
    return 'Невідомий тип знижки'
  }
  if (!(PROMOTION_TARGET_TYPES as readonly string[]).includes(input.targetType)) {
    return 'Невідомий тип цільової аудиторії'
  }
  if (!input.name?.trim()) return 'Название акции обязательно'
  if (adminStringTooLong(input.name, ADMIN_MAX_LEN.promoName))
    return `Название акции не должно превышать ${ADMIN_MAX_LEN.promoName} символов`
  if (adminStringTooLong(input.promoCode, ADMIN_MAX_LEN.promoCode))
    return `Промокод не должен превышать ${ADMIN_MAX_LEN.promoCode} символов`
  if (!Number.isFinite(input.discountValue) || !(input.discountValue > 0))
    return 'Размер скидки должен быть больше нуля'
  if (input.discountType === 'percentage' && input.discountValue > 100) {
    return 'Процент скидки не может превышать 100%'
  }
  // numeric(12,2) overflows → 500 without this cap.
  if (input.discountType === 'fixed' && input.discountValue >= MONEY_12_2_MAX) {
    return 'Сума знижки не може перевищувати 10 000 000 000'
  }
  // An unvalidated minOrderAmount accepted "Infinity" and the promo then
  // never applied (no order can reach it). Finite + range-checked now.
  if (
    input.minOrderAmount != null &&
    (!Number.isFinite(input.minOrderAmount) ||
      input.minOrderAmount < 0 ||
      input.minOrderAmount >= MONEY_12_2_MAX)
  ) {
    return 'Минимальная сумма заказа должна быть числом от 0 до 10 000 000 000'
  }
  if (input.type === 'promocode' && !input.promoCode?.trim()) {
    return 'Для акции типа «Промокод» нужно указать код'
  }
  if (input.targetType === 'groups' && !(input.targetGroupIds && input.targetGroupIds.length)) {
    return 'Выберите хотя бы одну группу товаров'
  }
  if (input.targetType === 'products' && !(input.targetProductIds && input.targetProductIds.length)) {
    return 'Выберите хотя бы одну позицию'
  }
  // Target ids arrive from the admin form as numbers, but a direct action
  // call could pass floats, strings, negatives or a huge array — any of
  // which would break the eligibility queries or the jsonb columns.
  if (input.targetType === 'groups') {
    const err = validateTargetIds(input.targetGroupIds, 'Ідентифікатори груп')
    if (err) return err
  }
  if (input.targetType === 'products') {
    const err = validateTargetIds(input.targetProductIds, 'Ідентифікатори товарів')
    if (err) return err
  }
  // BUGFIX: a fractional usageLimit (direct action call) hit the integer
  // column as a Postgres error → 500. Reject non-integers up front.
  if (
    input.usageLimit != null &&
    (!Number.isInteger(input.usageLimit) || input.usageLimit < 0 || input.usageLimit > INT32_MAX)
  ) {
    return 'Ліміт використань має бути цілим невідʼємним числом'
  }
  if (!DATE_RE.test(input.startsAt)) return 'Некорректная дата начала'
  if (input.endsAt && !DATE_RE.test(input.endsAt)) return 'Некорректная дата окончания'
  if (input.endsAt && input.endsAt < input.startsAt) return 'Дата окончания раньше даты начала'
  return null
}

/**
 * Existence check for the ids validate() already proved well-formed.
 * Referenced groups/products must exist (and, for products, not be
 * soft-deleted) — otherwise the promotion could never apply to anything
 * while looking configured. Runs after validate() in both create and
 * update; duplicates are collapsed before comparing counts.
 */
async function validateTargets(input: PromotionInput): Promise<string | null> {
  if (input.targetType === 'groups' && input.targetGroupIds?.length) {
    const ids = [...new Set(input.targetGroupIds)]
    const rows = await db
      .select({ id: productGroups.id })
      .from(productGroups)
      .where(inArray(productGroups.id, ids))
    if (rows.length !== ids.length) return 'Обрано неіснуючу групу товарів'
  }
  if (input.targetType === 'products' && input.targetProductIds?.length) {
    const ids = [...new Set(input.targetProductIds)]
    const rows = await db
      .select({ id: products.id })
      .from(products)
      .where(and(inArray(products.id, ids), isNull(products.deletedAt)))
    if (rows.length !== ids.length) return 'Обрано неіснуючий товар'
  }
  return null
}

// BUGFIX: <input type="date"> sends YYYY-MM-DD and `new Date('2026-10-05')`
// is midnight UTC — a promo ending Oct 5 expired at 03:00 Kyiv time instead
// of end of day. Interpret the dates in the Europe/Kyiv shop timezone:
// startsAt → start of that Kyiv day, endsAt → end of that Kyiv day.
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

export async function generatePromoCode(): Promise<string> {
  await assertWritePermission('promotions')
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let code = ''
  for (let i = 0; i < 8; i++) code += chars[randomInt(chars.length)]
  return code
}

export async function getPromotions(params: PromotionListParams = {}) {
  await assertPermission('promotions')
  const { search = '', status = 'all' } = params
  const { page, perPage: pageSize } = normalizeCatalogPaging(params.page, params.pageSize ?? 8)
  const conditions = []
  const q = sanitizeSearch(search).trim()
  if (q) conditions.push(ilikeEscaped(promotions.name, `%${escapeLikeWildcards(q)}%`))
  if (status === 'active') conditions.push(eq(promotions.isActive, true))
  if (status === 'inactive') conditions.push(eq(promotions.isActive, false))
  const where = conditions.length ? and(...conditions) : undefined

  const [rows, totalRows] = await Promise.all([
    db
      .select()
      .from(promotions)
      .where(where)
      .orderBy(desc(promotions.createdAt))
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db.select({ value: count() }).from(promotions).where(where),
  ])

  const total = totalRows[0]?.value ?? 0
  return { items: rows, total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)) }
}

export async function getPromotionsCount() {
  await assertPermission('promotions')
  const rows = await db.select({ value: count() }).from(promotions)
  return rows[0]?.value ?? 0
}

export async function getPromotionById(id: number) {
  await assertPermission('promotions')
  const rows = await db.select().from(promotions).where(eq(promotions.id, id)).limit(1)
  return rows[0] ?? null
}

const targetProduct = {
  id: products.id,
  name: sql<string | null>`COALESCE(NULLIF(${products.nameRu}, ''), ${products.nameUk})`,
}

/** Options for the form: all groups, the first products and every already selected one. */
export async function getTargetOptions(selectedProductIds: number[] = []) {
  await assertPermission('promotions')
  const selected = selectedProductIds.filter((id) => Number.isInteger(id) && id > 0).slice(0, MAX_TARGET_IDS)
  const [groups, chosen, first] = await Promise.all([
    db
      .select({
        id: productGroups.id,
        name: sql<string | null>`COALESCE(NULLIF(${productGroups.nameRu}, ''), ${productGroups.nameUk})`,
      })
      .from(productGroups)
      .orderBy(asc(productGroups.sortOrder), asc(productGroups.id)),
    selected.length ? db.select(targetProduct).from(products).where(inArray(products.id, selected)) : [],
    db
      .select(targetProduct)
      .from(products)
      .where(isNull(products.deletedAt))
      .orderBy(asc(targetProduct.name), asc(products.id))
      .limit(100),
  ])
  const chosenIds = new Set(chosen.map((p) => p.id))
  return { groups, products: [...chosen, ...first.filter((p) => !chosenIds.has(p.id))] }
}

/** Product search for the promotion form (name in either language or SKU). */
export async function searchTargetProducts(query: string) {
  await assertPermission('promotions')
  const q = sanitizeSearch(String(query ?? '')).trim()
  if (!q) return []
  const like = `%${escapeLikeWildcards(q)}%`
  return db
    .select(targetProduct)
    .from(products)
    .where(
      and(
        isNull(products.deletedAt),
        or(ilikeEscaped(products.nameUk, like), ilikeEscaped(products.nameRu, like), ilikeEscaped(products.sku, like)),
      ),
    )
    .orderBy(asc(targetProduct.name), asc(products.id))
    .limit(50)
}

/** Shared insert/update payload for promotions. */
function promotionValues(input: PromotionInput) {
  return {
    type: input.type,
    name: input.name.trim(),
    discountType: input.discountType,
    discountValue: String(input.discountValue),
    promoCode: input.type === 'promocode' ? input.promoCode?.trim().toUpperCase() || null : null,
    targetType: input.targetType,
    targetGroupIds: input.targetType === 'groups' ? input.targetGroupIds ?? [] : [],
    targetProductIds: input.targetType === 'products' ? input.targetProductIds ?? [] : [],
    usageLimit: input.usageLimit ?? null,
    minOrderAmount: input.minOrderAmount != null ? String(input.minOrderAmount) : null,
    noStacking: input.noStacking ?? false,
    excludeWholesale: input.excludeWholesale ?? false,
    startsAt: kyivDayBoundary(input.startsAt, false),
    endsAt: input.endsAt ? kyivDayBoundary(input.endsAt, true) : null,
    isActive: input.isActive ?? true,
  }
}

export async function createPromotion(input: PromotionInput) {
  await assertWritePermission('promotions')
  const error = validate(input)
  if (error) return { success: false, error }
  const targetError = await validateTargets(input)
  if (targetError) return { success: false, error: targetError }
  const dup = await assertUniquePromoCode(input.type === 'promocode' ? input.promoCode : null)
  if (dup) return { success: false, error: dup }

  try {
    await db.insert(promotions).values(promotionValues(input))
  } catch (e) {
    if (isUniqueViolation(e)) return { success: false, error: DUP_CODE_ERROR }
    throw e
  }
  revalidatePath('/admin/promotions')
  // Storefront promo caches (banner, /promotions page, "Акції" filter, card
  // badges) read through the catalog tag — bust them so a new/changed
  // campaign shows up without a redeploy.
  revalidateStorefront()
  return { success: true }
}

export async function updatePromotion(id: number, input: PromotionInput) {
  await assertWritePermission('promotions')
  const error = validate(input)
  if (error) return { success: false, error }
  const targetError = await validateTargets(input)
  if (targetError) return { success: false, error: targetError }
  const dup = await assertUniquePromoCode(input.type === 'promocode' ? input.promoCode : null, id)
  if (dup) return { success: false, error: dup }

  try {
    await db
      .update(promotions)
      .set({
        ...promotionValues(input),
        updatedAt: new Date(),
      })
      .where(eq(promotions.id, id))
  } catch (e) {
    if (isUniqueViolation(e)) return { success: false, error: DUP_CODE_ERROR }
    throw e
  }
  revalidatePath('/admin/promotions')
  revalidatePath(`/admin/promotions/${id}/edit`)
  revalidateStorefront()
  return { success: true }
}

export async function togglePromotionActive(id: number, isActive: boolean) {
  await assertWritePermission('promotions')
  await db.update(promotions).set({ isActive, updatedAt: new Date() }).where(eq(promotions.id, id))
  revalidatePath('/admin/promotions')
  revalidateStorefront()
  return { success: true }
}

export async function deletePromotion(id: number) {
  await assertWritePermission('promotions')
  await withDbClient(async (client) => {
    const tx = dbForClient(client)
    await tx.delete(promotionUsages).where(eq(promotionUsages.promotionId, id))
    await tx.delete(promotions).where(eq(promotions.id, id))
  })
  revalidatePath('/admin/promotions')
  revalidateStorefront()
  return { success: true }
}

export type PromoCartLine = { productId: number; price: number; quantity: number; salesType?: string | null }

export type PromoEvaluation =
  | { ok: false; error: string }
  | {
      ok: true
      promotionId: number
      name: string
      code: string
      discountType: 'percentage' | 'fixed'
      discountValue: number
      discount: number
      noStacking: boolean
    }

type PromotionRow = typeof promotions.$inferSelect


async function loadGroupMemberships(productIds: number[], groupIds: number[]): Promise<Set<string>> {
  if (!groupIds.length || !productIds.length) return new Set()
  const memberRows = await db
    .select({ productId: productGroupItems.productId, groupId: productGroupItems.groupId })
    .from(productGroupItems)
    .where(and(inArray(productGroupItems.groupId, groupIds), inArray(productGroupItems.productId, productIds)))
  return new Set(memberRows.map((r) => `${r.productId}:${r.groupId}`))
}

function groupEligibleBase(lines: PromoCartLine[], groupIds: number[], memberships: Set<string>): number {
  return lines
    .filter((l) => groupIds.some((g) => memberships.has(`${l.productId}:${g}`)))
    .reduce((s, l) => s + l.price * l.quantity, 0)
}

// Shared eligibility + discount-amount calculation for a single promotion
// row, used by both the promo-code path (evaluatePromoCode) and the
// automatic-discount path (findBestAutomaticDiscount) so the two can never
// drift apart on targeting/date/limit rules.
function isWholesaleLine(line: PromoCartLine): boolean {
  return line.salesType === 'wholesale'
}

async function withSalesTypes(lines: PromoCartLine[]): Promise<PromoCartLine[]> {
  const missing = [...new Set(lines.filter((l) => l.salesType == null).map((l) => l.productId))]
  if (!missing.length) return lines
  const rows = await db
    .select({ id: products.id, salesType: products.salesType })
    .from(products)
    .where(inArray(products.id, missing))
  const byId = new Map(rows.map((r) => [r.id, r.salesType]))
  return lines.map((l) => (l.salesType != null ? l : { ...l, salesType: byId.get(l.productId) ?? 'retail' }))
}

async function computePromoDiscount(
  promo: PromotionRow,
  lines: PromoCartLine[],
  groupMemberships?: Set<string>,
): Promise<{ discount: number } | { error: 'inactive' | 'not_yet_active' | 'expired' | 'usage_limit' | 'min_order' | 'not_applicable' | 'no_discount'; minOrderAmount?: number }> {
  if (!promo.isActive) return { error: 'inactive' }
  const now = new Date()
  if (promo.startsAt && new Date(promo.startsAt) > now) return { error: 'not_yet_active' }
  if (promo.endsAt && new Date(promo.endsAt) < now) return { error: 'expired' }
  if (promo.usageLimit != null && promo.usedCount >= promo.usageLimit) return { error: 'usage_limit' }

  const priced = promo.excludeWholesale ? lines.filter((l) => !isWholesaleLine(l)) : lines
  if (promo.excludeWholesale && priced.length === 0) return { error: 'not_applicable' }

  const subtotal = priced.reduce((s, l) => s + l.price * l.quantity, 0)
  if (promo.minOrderAmount != null && subtotal < Number(promo.minOrderAmount)) {
    return { error: 'min_order', minOrderAmount: Number(promo.minOrderAmount) }
  }

  // Determine which line items the promo applies to.
  let eligibleBase = subtotal
  if (promo.targetType === 'products') {
    const targetIds = new Set((promo.targetProductIds as number[]) ?? [])
    eligibleBase = priced.filter((l) => targetIds.has(l.productId)).reduce((s, l) => s + l.price * l.quantity, 0)
  } else if (promo.targetType === 'groups') {
    const groupIds = (promo.targetGroupIds as number[]) ?? []
    const productIds = priced.map((l) => l.productId)
    const memberships = groupMemberships ?? (await loadGroupMemberships(productIds, groupIds))
    eligibleBase = groupEligibleBase(priced, groupIds, memberships)
  }

  if (eligibleBase <= 0) return { error: 'not_applicable' }

  const value = Number(promo.discountValue)
  let discount = promo.discountType === 'percentage' ? (eligibleBase * value) / 100 : Math.min(value, eligibleBase)
  discount = Math.min(discount, subtotal)
  discount = Math.round(discount * 100) / 100
  if (discount <= 0) return { error: 'no_discount' }

  return { discount }
}

// Core promo-code logic shared by the checkout UI (preview) and order creation
// (authoritative). Never trusts client prices — callers pass DB-derived lines.
export async function evaluatePromoCode(rawCode: string, lines: PromoCartLine[]): Promise<PromoEvaluation> {
  // SECURITY: public server action (called from the storefront checkout with
  // no auth) — rate-limit per IP so promo codes cannot be brute-forced by
  // scripting this action directly.
  const t = getDictionary(await getLocale()).serverErrors
  const ip = clientIpFromHeaders(await headers())
  if (await isRateLimited('promo-eval', ip, 15)) {
    return { ok: false, error: t.rateLimitGeneric }
  }
  const code = rawCode.trim().toUpperCase().slice(0, 64)
  if (!code) return { ok: false, error: t.promoCodeRequired }
  if (!lines.length) return { ok: false, error: t.cartEmpty }

  const [promo] = await db
    .select()
    .from(promotions)
    .where(and(eq(promotions.type, 'promocode'), sql`UPPER(${promotions.promoCode}) = ${code}`))
    .orderBy(asc(promotions.id))
    .limit(1)

  if (!promo) return { ok: false, error: t.promoNotFound }

  const result = await computePromoDiscount(promo, await withSalesTypes(lines))
  if ('error' in result) {
    switch (result.error) {
      case 'inactive':
        return { ok: false, error: t.promoInactive }
      case 'not_yet_active':
        return { ok: false, error: t.promoNotYetActive }
      case 'expired':
        return { ok: false, error: t.promoExpired }
      case 'usage_limit':
        return { ok: false, error: t.promoUsageLimitReached }
      case 'min_order':
        return { ok: false, error: fillTemplate(t.promoMinOrder, { amount: result.minOrderAmount ?? 0 }) }
      case 'not_applicable':
        return { ok: false, error: t.promoNotApplicable }
      case 'no_discount':
        return { ok: false, error: t.promoNoDiscount }
    }
  }

  return {
    ok: true,
    promotionId: promo.id,
    name: promo.name,
    code,
    discountType: promo.discountType as 'percentage' | 'fixed',
    discountValue: Number(promo.discountValue),
    discount: result.discount,
    noStacking: promo.noStacking,
  }
}

// Public action used by the checkout UI to preview a promo code against the
// current cart. The discount shown here is a preview; createStorefrontOrder
// re-evaluates with authoritative DB prices when the order is placed.
export async function validatePromoCode(code: string, lines: PromoCartLine[]): Promise<PromoEvaluation> {
  const safeLines = (lines ?? []).map((l) => ({
    productId: l.productId,
    price: Math.max(0, Number(l.price) || 0),
    quantity: Math.max(1, Math.floor(l.quantity)),
    salesType: l.salesType ?? undefined,
  }))
  return evaluatePromoCode(code, safeLines)
}

// Finds the best (highest-discount) currently-active automatic promotion
// ("Скидка" / type: 'discount') applicable to this cart, with no promo code
// needed. Previously these promotions were configurable in the admin panel
// but never actually looked up or applied anywhere — this is the one place
// that changes. Never trusts client prices — callers pass DB-derived lines.
export async function findBestAutomaticDiscount(lines: PromoCartLine[]): Promise<PromoEvaluation> {
  if (!lines.length) return { ok: false, error: '' }

  const candidates = await db
    .select()
    .from(promotions)
    .where(and(eq(promotions.type, 'discount'), eq(promotions.isActive, true)))

  const allGroupIds = [
    ...new Set(
      candidates.flatMap((p) => (p.targetType === 'groups' ? ((p.targetGroupIds as number[]) ?? []) : [])),
    ),
  ]
  const priced = await withSalesTypes(lines)
  const memberships = await loadGroupMemberships(
    priced.map((l) => l.productId),
    allGroupIds,
  )

  let best: (PromoEvaluation & { ok: true }) | null = null
  for (const promo of candidates) {
    const result = await computePromoDiscount(promo, priced, memberships)
    if ('error' in result) continue
    if (!best || result.discount > best.discount) {
      best = {
        ok: true,
        promotionId: promo.id,
        name: promo.name,
        code: '',
        discountType: promo.discountType as 'percentage' | 'fixed',
        discountValue: Number(promo.discountValue),
        discount: result.discount,
        noStacking: promo.noStacking,
      }
    }
  }
  return best ?? { ok: false, error: '' }
}

// Public action used by the checkout UI to preview the automatic discount
// against the current cart, so it can be shown to the shopper before they
// place the order (createStorefrontOrder re-evaluates authoritatively).
export async function previewAutomaticDiscount(lines: PromoCartLine[]): Promise<PromoEvaluation> {
  // BUGFIX: public action (fired on every cart change, 3 SELECTs per call)
  // with no rate limit, unlike evaluatePromoCode right below.
  const ip = clientIpFromHeaders(await headers())
  if (await isRateLimited('promo-preview', ip, 30)) {
    return { ok: false, error: '' }
  }
  const safeLines = (lines ?? []).map((l) => ({
    productId: l.productId,
    price: Math.max(0, Number(l.price) || 0),
    quantity: Math.max(1, Math.floor(l.quantity)),
    salesType: l.salesType ?? undefined,
  }))
  return findBestAutomaticDiscount(safeLines)
}

// Записать факт применения акции к заказу и пересчитать статистику.
//
// evaluatePromoCode's usageLimit check happens earlier (at checkout time, and
// again — much later for online payments — only implicitly), so two
// concurrent orders could both pass that check for a one-time-use code. To
// close that race at the one place it actually matters, the usedCount bump
// is a single conditional UPDATE (only applies while still under the limit),
// wrapped in a transaction with the usage-log insert so the two never
// diverge. If the limit was already reached by a concurrent order, the count
// is not over-incremented; the order itself (already placed, discount
// already applied) is not rolled back — this only prevents the *reported*
// usage/limit stats from drifting past the configured limit.
export async function recordPromotionUsage(input: {
  promotionId: number
  orderReference?: string
  orderAmount: number
  discountAmount: number
}) {
  // Admin-only wrapper. Checkout fulfillment must use
  // recordPromotionUsageInternal (lib/shop/promo-usage.ts) so a client
  // cannot inflate usedCount without placing an order.
  await assertPermission('promotions')
  return recordPromotionUsageInternal(input)
}
