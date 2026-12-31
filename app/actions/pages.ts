'use server'

import { db } from '@/lib/db'
import { pages } from '@/lib/db/schema'
import { and, count, desc, eq, or, sql } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { assertPermission, assertWritePermission } from '@/lib/session'
import { auditBy } from '@/lib/audit-log'
import { escapeLikeWildcards, ilikeEscaped, normPageParams, sanitizeSearch } from '@/lib/api/helpers'
import { ensureUniqueSlug, validateTitle } from '@/lib/unique-slug'
import { isReservedPageSlug } from '@/lib/shop/reserved-slugs'
import { withSlugRetry } from '@/lib/product-slug'

export type PageInput = {
  title: string
  titleRu?: string | null
  slug?: string
  content?: string
  contentRu?: string | null
  excerpt?: string
  excerptRu?: string | null
  coverImage?: string | null
  template?: string
  status?: 'draft' | 'published'
  showInMenu?: boolean
  showInFooter?: boolean
  menuTitle?: string | null
  sortOrder?: number
  metaTitle?: string | null
  metaDescription?: string | null
}

export type PageListParams = {
  search?: string
  status?: 'all' | 'draft' | 'published'
  page?: number
  pageSize?: number
}

function titleMatches(q: string) {
  const like = `%${escapeLikeWildcards(q)}%`
  return or(ilikeEscaped(pages.title, like), ilikeEscaped(pages.titleRu, like))!
}

// SECURITY: this admin listing (default status 'all') had no permission
// check, even though it's directly reachable as a server action regardless
// of which page imports it — so anyone could call it to read draft pages.
// Public callers (/api/pages) now use getPublicPublishedPages() below
// instead, which is not permission-gated but always hardcodes 'published'.
export async function getPages(params: PageListParams = {}) {
  await assertPermission('pages')
  const { search = '', status = 'all', page: rawPage = 1, pageSize: rawPageSize = 10 } = params
  const { page, pageSize } = normPageParams(rawPage, rawPageSize)
  const conditions = []
  const q = sanitizeSearch(search).trim()
  if (q) conditions.push(titleMatches(q))
  if (status !== 'all') conditions.push(eq(pages.status, status))
  const where = conditions.length ? and(...conditions) : undefined

  const [rows, totalRows] = await Promise.all([
    db.select().from(pages).where(where).orderBy(desc(pages.updatedAt), desc(pages.id)).limit(pageSize).offset((page - 1) * pageSize),
    db.select({ value: count() }).from(pages).where(where),
  ])
  const total = totalRows[0]?.value ?? 0
  return { items: rows, total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)) }
}

export async function getPageById(id: number) {
  await assertPermission('pages')
  const rows = await db.select().from(pages).where(eq(pages.id, id)).limit(1)
  return rows[0] ?? null
}

// Public, unauthenticated equivalents for /api/pages — always
// published-only, never draft content.
export async function getPublicPublishedPages(params: {
  search?: string
  page?: number
  pageSize?: number
} = {}) {
  const { search = '', page: rawPage = 1, pageSize: rawPageSize = 10 } = params
  const { page, pageSize } = normPageParams(rawPage, rawPageSize)
  const conditions = [eq(pages.status, 'published')]
  const q = sanitizeSearch(search).trim()
  if (q) conditions.push(titleMatches(q))
  const where = and(...conditions)

  const [rows, totalRows] = await Promise.all([
    db.select().from(pages).where(where).orderBy(desc(pages.updatedAt), desc(pages.id)).limit(pageSize).offset((page - 1) * pageSize),
    db.select({ value: count() }).from(pages).where(where),
  ])
  const total = totalRows[0]?.value ?? 0
  return { items: rows, total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)) }
}

export async function getPublicPublishedPageById(id: number) {
  const rows = await db
    .select()
    .from(pages)
    .where(and(eq(pages.id, id), eq(pages.status, 'published')))
    .limit(1)
  return rows[0] ?? null
}

async function ensureSlug(desired: string, excludeId?: number): Promise<string> {
  return ensureUniqueSlug(desired, 'page', async (slug) => {
    // 0 is nobody's id: the name counts as taken and gets a suffix.
    if (isReservedPageSlug(slug)) return 0
    const rows = await db.select({ id: pages.id }).from(pages).where(eq(pages.slug, slug)).limit(1)
    return rows[0]?.id ?? null
  }, excludeId)
}

function validate(input: PageInput): string | null {
  const titleError = validateTitle(input)
  if (titleError) return titleError
  if (input.title.trim().length > 255) return 'Заголовок не должен превышать 255 символов'
  if (input.titleRu != null && input.titleRu.trim().length > 255) {
    return 'Заголовок (RU) не должен превышать 255 символов'
  }
  if (input.slug != null && input.slug.trim().length > 255) return 'Slug не должен превышать 255 символов'
  if (input.coverImage != null && input.coverImage.trim().length > 500) {
    return 'Ссылка на обложку не должна превышать 500 символов'
  }
  if (input.template != null && (typeof input.template !== 'string' || input.template.trim().length > 30)) {
    return 'Некорректный шаблон страницы'
  }
  if (input.menuTitle != null && input.menuTitle.trim().length > 150) {
    return 'Заголовок меню не должен превышать 150 символов'
  }
  if (input.metaTitle != null && input.metaTitle.trim().length > 255) {
    return 'Meta title не должен превышать 255 символов'
  }
  if (input.status != null && input.status !== 'draft' && input.status !== 'published') {
    return 'Некорректный статус страницы'
  }
  if (
    input.sortOrder != null &&
    (!Number.isInteger(input.sortOrder) || input.sortOrder < -2147483648 || input.sortOrder > 2147483647)
  ) {
    return 'Порядок сортировки должен быть целым числом в пределах int32'
  }
  return null
}

export async function createPage(input: PageInput) {
  await assertWritePermission('pages')
  const error = validate(input)
  if (error) return { success: false, error }
  const firstSlug = await ensureSlug(input.slug?.trim() || input.title)
  const isPublished = input.status === 'published'
  // 23505 race: two admins creating same-titled pages can both pass the
  // uniqueness check; the loser retries with the next suffix instead of 500.
  await withSlugRetry(firstSlug, async (slug) => {
    await db.insert(pages).values({
      title: input.title.trim(),
      titleRu: input.titleRu?.trim() || null,
      slug,
      content: input.content ?? '',
      contentRu: input.contentRu ?? null,
      excerpt: input.excerpt ?? '',
      excerptRu: input.excerptRu ?? null,
      coverImage: input.coverImage ?? null,
      template: input.template ?? 'default',
      status: input.status ?? 'draft',
      showInMenu: input.showInMenu ?? false,
      showInFooter: input.showInFooter ?? false,
      menuTitle: input.menuTitle ?? null,
      sortOrder: input.sortOrder ?? 0,
      metaTitle: input.metaTitle ?? null,
      metaDescription: input.metaDescription ?? null,
      publishedAt: isPublished ? new Date() : null,
    })
  })
  revalidatePath('/admin/pages')
  return { success: true }
}

export async function updatePage(id: number, input: PageInput) {
  await assertWritePermission('pages')
  const error = validate(input)
  if (error) return { success: false, error }
  const current = await getPageById(id)
  if (!current) return { success: false, error: 'Страница не найдена' }
  // Slugs are set once at creation and kept stable across renames — the
  // same rule as products. Only an explicit slug in the form changes it;
  // a missing one is self-healed from the title.
  const wanted = input.slug?.trim()
  const firstSlug = wanted && wanted !== current.slug
    ? await ensureSlug(wanted, id)
    : current.slug || (await ensureSlug(input.title, id))
  const isPublished = input.status === 'published'
  // Same 23505 retry as createPage: a concurrent save can take the slug
  // between the check and the update.
  await withSlugRetry(firstSlug, async (slug) => {
    await db
      .update(pages)
      .set({
        title: input.title.trim(),
        titleRu: input.titleRu?.trim() || null,
        slug,
        content: input.content ?? '',
        contentRu: input.contentRu ?? null,
        excerpt: input.excerpt ?? '',
        excerptRu: input.excerptRu ?? null,
        coverImage: input.coverImage ?? null,
        template: input.template ?? 'default',
        status: input.status ?? 'draft',
        showInMenu: input.showInMenu ?? false,
        showInFooter: input.showInFooter ?? false,
        menuTitle: input.menuTitle ?? null,
        sortOrder: input.sortOrder ?? 0,
        metaTitle: input.metaTitle ?? null,
        metaDescription: input.metaDescription ?? null,
        publishedAt: current.publishedAt ?? (isPublished ? new Date() : null),
        updatedAt: new Date(),
      })
      .where(eq(pages.id, id))
  })
  revalidatePath('/admin/pages')
  return { success: true }
}

export async function togglePageStatus(id: number, status: 'draft' | 'published') {
  await assertWritePermission('pages')
  if (status !== 'draft' && status !== 'published') return { success: false, error: 'Некорректный статус страницы' }
  const updated = await db
    .update(pages)
    .set({
      status,
      ...(status === 'published' ? { publishedAt: sql`COALESCE(${pages.publishedAt}, NOW())` } : {}),
      updatedAt: new Date(),
    })
    .where(eq(pages.id, id))
    .returning({ id: pages.id })
  if (updated.length === 0) return { success: false, error: 'Страница не найдена' }
  revalidatePath('/admin/pages')
  return { success: true }
}

export async function deletePage(id: number) {
  const user = await assertWritePermission('pages')
  const deleted = await db.delete(pages).where(eq(pages.id, id)).returning({ id: pages.id })
  if (deleted.length === 0) return { success: false, error: 'Страница не найдена' }
  void auditBy(user, { action: 'delete', entity: 'page', entityId: id }, 'recordDeleted', { name: `#${id}` })
  revalidatePath('/admin/pages')
  return { success: true }
}
