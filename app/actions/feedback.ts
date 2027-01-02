'use server'

import { db, pool } from '@/lib/db'
import { deleteImage } from '@/lib/storage'
import { productReviews, productQuestions, products } from '@/lib/db/schema'
import { and, count, desc, eq, inArray, sql } from 'drizzle-orm'
import { revalidatePath, revalidateTag } from 'next/cache'
import { headers } from 'next/headers'
import { CACHE_TAGS } from '@/lib/shop/queries'
import { assertPermission, assertWritePermission } from '@/lib/session'
import { announceFeedback } from '@/lib/bot/notify'
import { auditBy } from '@/lib/audit-log'
import { clientIpFromHeaders, isRateLimited } from '@/lib/api/rate-limit'
import { keepAlive } from '@/lib/keep-alive'
import { normPageParams } from '@/lib/api/helpers'
import { normalizeLocale, type Locale } from '@/lib/i18n/config'
import { stripToPlainText } from '@/lib/shop/sanitize'
import { INT32_MAX } from '@/lib/shop/checkout-validation'

type Status = 'pending' | 'approved' | 'rejected'

/* ---------- Reviews ---------- */

export type ReviewListParams = {
  status?: 'all' | Status
  page?: number
  pageSize?: number
}

async function attachProductNames<T extends { productId: number }>(rows: T[], locale: Locale) {
  const ids = [...new Set(rows.map((r) => r.productId))]
  if (!ids.length) return rows.map((r) => ({ ...r, productName: null as string | null }))
  const prods = await db
    .select({ id: products.id, name: locale === 'ru'
      ? sql<string | null>`COALESCE(NULLIF(${products.nameRu}, ''), ${products.nameUk})`
      : sql<string | null>`COALESCE(NULLIF(${products.nameUk}, ''), ${products.nameRu})` })
    .from(products)
    .where(inArray(products.id, ids))
  const map = new Map(prods.map((p) => [p.id, p.name]))
  return rows.map((r) => ({ ...r, productName: map.get(r.productId) ?? null }))
}

export async function getReviews(params: ReviewListParams = {}) {
  const user = await assertPermission('reviews')
  const { status = 'all', page: rawPage = 1, pageSize: rawPageSize = 10 } = params
  const { page, pageSize } = normPageParams(rawPage, rawPageSize)
  const where = status !== 'all' ? eq(productReviews.status, status) : undefined
  const [rows, totalRows] = await Promise.all([
    db.select().from(productReviews).where(where).orderBy(desc(productReviews.createdAt), desc(productReviews.id)).limit(pageSize).offset((page - 1) * pageSize),
    db.select({ value: count() }).from(productReviews).where(where),
  ])
  const items = await attachProductNames(rows, normalizeLocale(user.locale))
  const total = totalRows[0]?.value ?? 0
  return { items, total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)) }
}

// Public, unauthenticated surface for /api/reviews (storefront/external
// consumers): always approved-only and never includes the reviewer's email.
// Deliberately separate from getReviews() above (which now requires the
// 'reviews' permission) instead of that function forcing safe defaults
// itself, so a direct call to the admin action can never accidentally leak
// pending/rejected reviews or emails regardless of what a caller requests.
export async function getPublicApprovedReviews(params: { page?: number; pageSize?: number; productId?: number; locale?: Locale } = {}) {
  const { page: rawPage = 1, pageSize: rawPageSize = 10, productId, locale = 'uk' } = params
  const { page, pageSize } = normPageParams(rawPage, rawPageSize)
  const conditions = [eq(productReviews.status, 'approved')]
  if (productId != null) conditions.push(eq(productReviews.productId, productId))
  const where = and(...conditions)
  const [rows, totalRows] = await Promise.all([
    db
      .select({
        id: productReviews.id,
        productId: productReviews.productId,
        authorName: productReviews.authorName,
        rating: productReviews.rating,
        title: productReviews.title,
        body: productReviews.body,
        pros: productReviews.pros,
        cons: productReviews.cons,
        adminReply: productReviews.adminReply,
        images: productReviews.images,
        createdAt: productReviews.createdAt,
      })
      .from(productReviews)
      .where(where)
      .orderBy(desc(productReviews.createdAt), desc(productReviews.id))
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db.select({ value: count() }).from(productReviews).where(where),
  ])
  const items = await attachProductNames(rows, normalizeLocale(locale))
  const total = totalRows[0]?.value ?? 0
  return { items, total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)) }
}

export async function getReviewsStats() {
  await assertPermission('reviews')
  const rows = await db
    .select({ status: productReviews.status, value: count() })
    .from(productReviews)
    .groupBy(productReviews.status)
  const map = Object.fromEntries(rows.map((r) => [r.status, r.value]))
  return {
    total: rows.reduce((s, r) => s + r.value, 0),
    pending: map['pending'] ?? 0,
    approved: map['approved'] ?? 0,
    rejected: map['rejected'] ?? 0,
  }
}

async function requireExistingProduct(productId: unknown): Promise<{ ok: true; id: number } | { ok: false; error: string }> {
  if (typeof productId !== 'number' || !Number.isInteger(productId) || productId < 1 || productId > INT32_MAX) {
    return { ok: false, error: 'Некорректный productId' }
  }
  const [row] = await db.select({ id: products.id }).from(products).where(eq(products.id, productId)).limit(1)
  if (!row) return { ok: false, error: 'Товар не найден' }
  return { ok: true, id: productId }
}

function parseRating(rating: unknown): number | null {
  if (typeof rating !== 'number' || !Number.isInteger(rating) || rating < 1 || rating > 5) return null
  return rating
}

export async function createReview(input: {
  productId: number
  authorName: string
  authorEmail?: string
  rating: number
  title?: string
  body: string
  pros?: string
  cons?: string
}) {
  // BUGFIX: public action with no rate limit — mass spam of pending reviews.
  const ip = clientIpFromHeaders(await headers())
  if (await isRateLimited('feedback-create', ip, 10, 600_000)) {
    return { success: false, error: 'Забагато спроб. Спробуйте пізніше.' }
  }
  const product = await requireExistingProduct(input.productId)
  if (!product.ok) return { success: false, error: product.error }
  if (!input.authorName?.trim()) return { success: false, error: 'Имя обязательно' }
  // 3.4.109 #7: store plain text, not raw HTML — body/pros/cons/title render
  // as plain React text downstream. Emptiness is checked AFTER stripping,
  // so markup-only input ('<b></b>') is rejected instead of stored empty.
  const body = stripToPlainText(typeof input.body === 'string' ? input.body : '')
  if (!body) return { success: false, error: 'Текст отзыва обязателен' }
  const rating = parseRating(input.rating)
  if (rating == null) return { success: false, error: 'Оценка должна быть целым числом от 1 до 5' }
  const [row] = await db.insert(productReviews).values({
    productId: product.id,
    authorName: input.authorName.trim().slice(0, 120),
    authorEmail: input.authorEmail?.trim().slice(0, 255) || null,
    rating,
    title: (typeof input.title === 'string' ? stripToPlainText(input.title).slice(0, 300) : '') || null,
    body: body.slice(0, 5000),
    pros: (typeof input.pros === 'string' ? stripToPlainText(input.pros).slice(0, 2000) : '') || null,
    cons: (typeof input.cons === 'string' ? stripToPlainText(input.cons).slice(0, 2000) : '') || null,
    status: 'pending',
  }).returning({ id: productReviews.id })
  void keepAlive(announceFeedback('review', row.id, input.authorName.trim(), body, rating))
  revalidatePath('/admin/reviews')
  return { success: true }
}

export async function setReviewStatus(id: number, status: Status) {
  await assertWritePermission('reviews')
  const updated = await db.update(productReviews).set({ status, updatedAt: new Date() }).where(eq(productReviews.id, id))
    .returning({ id: productReviews.id })
  if (updated.length === 0) return { success: false, error: 'Отзыв не найден' }
  revalidatePath('/admin/reviews')
  revalidateTag(CACHE_TAGS.reviews, 'max')
  return { success: true }
}

export async function replyToReview(id: number, reply: string) {
  await assertWritePermission('reviews')
  // An empty reply takes the published one down.
  const adminReply = String(reply ?? '').trim() || null
  const updated = await db.update(productReviews).set({ adminReply, updatedAt: new Date() }).where(eq(productReviews.id, id))
    .returning({ id: productReviews.id })
  if (updated.length === 0) return { success: false, error: 'Отзыв не найден' }
  revalidatePath('/admin/reviews')
  revalidateTag(CACHE_TAGS.reviews, 'max')
  return { success: true }
}

/** Photos of a customer are used by that one review only. */
async function deletePhotos(urls: string[]) {
  for (const url of urls) {
    await deleteImage(url).catch((e) => console.error('[reviews] photo not deleted:', (e as Error).message))
  }
}

/** Takes one unsuitable photo off a review without rejecting its text. */
export async function removeReviewPhoto(id: number, url: string) {
  await assertWritePermission('reviews')
  const { rowCount } = await pool.query(
    `UPDATE product_reviews SET images = images - $2::text, updated_at = NOW() WHERE id = $1 AND images ? $2::text`,
    [id, url],
  )
  if (!rowCount) return { success: false, error: 'Отзыв не найден' }
  await deletePhotos([url])
  revalidatePath('/admin/reviews')
  revalidateTag(CACHE_TAGS.reviews, 'max')
  return { success: true }
}

export async function deleteReview(id: number) {
  const user = await assertWritePermission('reviews')
  const [gone] = await db.delete(productReviews).where(eq(productReviews.id, id)).returning({ images: productReviews.images })
  await deletePhotos(gone?.images ?? [])
  void auditBy(user, { action: 'delete', entity: 'review', entityId: id }, 'recordDeleted', { name: `#${id}` })
  revalidatePath('/admin/reviews')
  revalidateTag(CACHE_TAGS.reviews, 'max')
  return { success: true }
}

/* ---------- Questions ---------- */

export type QuestionListParams = {
  status?: 'all' | 'pending' | 'answered'
  page?: number
  pageSize?: number
}

export async function getQuestions(params: QuestionListParams = {}) {
  const user = await assertPermission('reviews')
  const { status = 'all', page: rawPage = 1, pageSize: rawPageSize = 10 } = params
  const { page, pageSize } = normPageParams(rawPage, rawPageSize)
  const where = status !== 'all' ? eq(productQuestions.status, status) : undefined
  const [rows, totalRows] = await Promise.all([
    db.select().from(productQuestions).where(where).orderBy(desc(productQuestions.createdAt), desc(productQuestions.id)).limit(pageSize).offset((page - 1) * pageSize),
    db.select({ value: count() }).from(productQuestions).where(where),
  ])
  const items = await attachProductNames(rows, normalizeLocale(user.locale))
  const total = totalRows[0]?.value ?? 0
  return { items, total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)) }
}

// Public, unauthenticated surface for /api/questions — always answered-only
// and never includes the asker's email. See getPublicApprovedReviews above
// for why this is a separate function rather than a safe default baked into
// the now permission-gated getQuestions().
export async function getPublicAnsweredQuestions(params: { page?: number; pageSize?: number; productId?: number; locale?: Locale } = {}) {
  const { page: rawPage = 1, pageSize: rawPageSize = 10, productId, locale = 'uk' } = params
  const { page, pageSize } = normPageParams(rawPage, rawPageSize)
  const conditions = [eq(productQuestions.status, 'answered')]
  if (productId != null) conditions.push(eq(productQuestions.productId, productId))
  const where = and(...conditions)
  const [rows, totalRows] = await Promise.all([
    db
      .select({
        id: productQuestions.id,
        productId: productQuestions.productId,
        authorName: productQuestions.authorName,
        question: productQuestions.question,
        answer: productQuestions.answer,
        answeredAt: productQuestions.answeredAt,
        createdAt: productQuestions.createdAt,
      })
      .from(productQuestions)
      .where(where)
      .orderBy(desc(productQuestions.createdAt), desc(productQuestions.id))
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db.select({ value: count() }).from(productQuestions).where(where),
  ])
  const items = await attachProductNames(rows, normalizeLocale(locale))
  const total = totalRows[0]?.value ?? 0
  return { items, total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)) }
}

export async function getQuestionsStats() {
  await assertPermission('reviews')
  const rows = await db
    .select({ status: productQuestions.status, value: count() })
    .from(productQuestions)
    .groupBy(productQuestions.status)
  const map = Object.fromEntries(rows.map((r) => [r.status, r.value]))
  return {
    total: rows.reduce((s, r) => s + r.value, 0),
    pending: map['pending'] ?? 0,
    answered: map['answered'] ?? 0,
  }
}

export async function createQuestion(input: {
  productId: number
  authorName: string
  authorEmail?: string
  question: string
}) {
  // BUGFIX: public action with no rate limit — mass spam of pending questions.
  const ip = clientIpFromHeaders(await headers())
  if (await isRateLimited('feedback-create', ip, 10, 600_000)) {
    return { success: false, error: 'Забагато спроб. Спробуйте пізніше.' }
  }
  const product = await requireExistingProduct(input.productId)
  if (!product.ok) return { success: false, error: product.error }
  if (!input.authorName?.trim()) return { success: false, error: 'Имя обязательно' }
  // 3.4.109 #7: store plain text, not raw HTML — see createReview above.
  const question = stripToPlainText(typeof input.question === 'string' ? input.question : '')
  if (!question) return { success: false, error: 'Текст вопроса обязателен' }
  const [row] = await db.insert(productQuestions).values({
    productId: product.id,
    authorName: input.authorName.trim().slice(0, 120),
    authorEmail: input.authorEmail?.trim().slice(0, 255) || null,
    question: question.slice(0, 3000),
    status: 'pending',
  }).returning({ id: productQuestions.id })
  void keepAlive(announceFeedback('question', row.id, input.authorName.trim(), question))
  revalidatePath('/admin/reviews')
  return { success: true }
}

export async function answerQuestion(id: number, answer: string) {
  await assertWritePermission('reviews')
  if (!answer.trim()) return { success: false, error: 'Ответ не может быть пустым' }
  const updated = await db
    .update(productQuestions)
    .set({ answer: answer.trim(), status: 'answered', answeredAt: new Date(), updatedAt: new Date() })
    .where(eq(productQuestions.id, id))
    .returning({ id: productQuestions.id })
  if (updated.length === 0) return { success: false, error: 'Вопрос не найден' }
  revalidatePath('/admin/reviews')
  revalidateTag(CACHE_TAGS.reviews, 'max')
  return { success: true }
}

export async function deleteQuestion(id: number) {
  const user = await assertWritePermission('reviews')
  await db.delete(productQuestions).where(eq(productQuestions.id, id))
  void auditBy(user, { action: 'delete', entity: 'review', entityId: id }, 'recordDeleted', { name: `#${id}` })
  revalidatePath('/admin/reviews')
  revalidateTag(CACHE_TAGS.reviews, 'max')
  return { success: true }
}
