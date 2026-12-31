'use server'

import { db, dbForClient, withDbClient } from '@/lib/db'
import { categories, productCategory, products } from '@/lib/db/schema'
import { and, asc, eq, isNull, sql } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { assertPermission, assertWritePermission } from '@/lib/session'
import { auditBy } from '@/lib/audit-log'
import { revalidateStorefront } from '@/lib/shop/cache'
import { slugify } from '@/lib/text'
import { ensureUniqueSlug } from '@/lib/unique-slug'
import { withSlugRetry } from '@/lib/product-slug'
import { ADMIN_MAX_LEN, INT32_MAX, adminStringTooLong, toIntInRange } from '@/lib/shop/checkout-validation'

// SECURITY: no permission check — reachable directly as a server action
// regardless of which page imports it, exposing hidden/invisible categories
// (the storefront's own category list uses a separate, already-filtered
// query). Only ever called from admin pages, so a straight guard is safe.
export async function getCategories() {
  await assertPermission('categories')
  const [rows, counts] = await Promise.all([
    db.select().from(categories).orderBy(asc(categories.sortOrder), asc(categories.id)),
    db
      .select({
        categoryId: productCategory.categoryId,
        count: sql<number>`count(*)::int`,
      })
      .from(productCategory)
      .innerJoin(products, and(eq(products.id, productCategory.productId), isNull(products.deletedAt)))
      .groupBy(productCategory.categoryId),
  ])
  const countMap = new Map(counts.map((c) => [c.categoryId, c.count]))
  return rows.map((c) => ({ ...c, productCount: countMap.get(c.id) ?? 0 }))
}

export type CategoryInput = {
  nameUk: string
  nameRu: string
  descriptionUk?: string | null
  descriptionRu?: string | null
  parentId?: number | null
  isVisible?: boolean
  sortOrder?: number
  image?: string | null
}

function validate(input: CategoryInput): string | null {
  if (!input.nameRu?.trim() || !input.nameUk?.trim()) {
    return 'Название категории обязательно на обоих языках'
  }
  if (
    adminStringTooLong(input.nameUk, ADMIN_MAX_LEN.categoryName) ||
    adminStringTooLong(input.nameRu, ADMIN_MAX_LEN.categoryName)
  )
    return `Название категории не должно превышать ${ADMIN_MAX_LEN.categoryName} символов`
  if (input.sortOrder != null && toIntInRange(input.sortOrder, -INT32_MAX - 1, INT32_MAX) == null)
    return 'Порядок сортировки должен быть целым числом в пределах int32'
  if (input.parentId != null && toIntInRange(input.parentId, 1, INT32_MAX) == null)
    return 'Некорректная родительская категория'
  if (adminStringTooLong(input.image, 255)) return 'Ссылка на изображение не должна превышать 255 символов'
  if (input.descriptionUk != null && typeof input.descriptionUk !== 'string') return 'Некорректное описание'
  if (input.descriptionRu != null && typeof input.descriptionRu !== 'string') return 'Некорректное описание'
  return null
}

type Reader = Pick<typeof db, 'select'>

/** Tree edits run one at a time: two parallel moves could form a cycle, a parallel delete an orphan. */
function lockCategoryTree(client: { query: (sql: string) => Promise<unknown> }) {
  return client.query(`SELECT pg_advisory_xact_lock(hashtext('category-tree'))`)
}

async function assertParentExists(tx: Reader, parentId: number | null | undefined): Promise<string | null> {
  if (parentId == null) return null
  const [row] = await tx.select({ id: categories.id }).from(categories).where(eq(categories.id, parentId)).limit(1)
  return row ? null : 'Родительская категория не найдена'
}

/**
 * Unique category slug (fix 4): the old bare `slugify` let two categories
 * share one slug. `runner` runs the check on the caller's transaction
 * connection; the unique index remains the final arbiter and callers retry
 * on 23505 via withSlugRetry.
 */
async function generateUniqueCategorySlug(
  name: string,
  fallbackId: number,
  excludeId?: number,
  runner?: Reader,
): Promise<string> {
  const tx = runner ?? db
  return ensureUniqueSlug(
    slugify(name, 'category'),
    `category-${fallbackId}`,
    async (candidate) => {
      const rows = await tx
        .select({ id: categories.id })
        .from(categories)
        .where(eq(categories.slug, candidate))
        .limit(1)
      return rows.length > 0 ? rows[0].id : null
    },
    excludeId,
  )
}

export async function createCategory(input: CategoryInput) {
  await assertWritePermission('categories')
  const error = validate(input)
  if (error) return { success: false, error }

  const firstSlug = await generateUniqueCategorySlug(input.nameUk, Date.now())
  const { result: parentError } = await withSlugRetry(firstSlug, (slug) =>
    withDbClient(async (client) => {
      const tx = dbForClient(client)
      await lockCategoryTree(client)
      const missing = await assertParentExists(tx, input.parentId)
      if (missing) return missing
      await tx.insert(categories).values({
        nameUk: input.nameUk.trim(),
        nameRu: input.nameRu.trim(),
        slug,
        descriptionUk: input.descriptionUk || null,
        descriptionRu: input.descriptionRu || null,
        parentId: input.parentId ?? null,
        isVisible: input.isVisible ?? true,
        sortOrder: input.sortOrder ?? 0,
        image: input.image || null,
      })
      return null
    }),
  )
  if (parentError) return { success: false, error: parentError }
  revalidatePath('/admin/categories')
  revalidateStorefront()
  return { success: true }
}

/** All descendant category ids (children, grandchildren, …) via visited-set BFS. */
async function getCategoryDescendantIds(tx: Reader, rootId: number): Promise<number[]> {
  const visited = new Set<number>([rootId])
  const queue = [rootId]
  const out: number[] = []
  while (queue.length > 0) {
    const current = queue.shift()!
    const children = await tx
      .select({ id: categories.id })
      .from(categories)
      .where(eq(categories.parentId, current))
    for (const c of children) {
      if (visited.has(c.id)) continue
      visited.add(c.id)
      out.push(c.id)
      queue.push(c.id)
    }
  }
  return out
}

export async function updateCategory(id: number, input: CategoryInput) {
  await assertWritePermission('categories')
  const error = validate(input)
  if (error) return { success: false, error }
  if (input.parentId === id) return { success: false, error: 'Категория не может быть родителем самой себя' }
  // Slugs are set once at creation and kept stable across renames — the
  // same rule as products: a rename must not break links/SEO already
  // shared or indexed. Only self-heal categories that predate the slug.
  // The read + write run inside one transaction under a row lock, so a
  // concurrent save cannot interleave a stale slug; on a 23505 race the
  // retry uses the bumped suffix.
  const firstSlug = await generateUniqueCategorySlug(input.nameUk, id, id)
  const { result } = await withSlugRetry(firstSlug, async (candidate) => {
    return withDbClient(async (client) => {
      const tx = dbForClient(client)
      await lockCategoryTree(client)
      const parentError = await assertParentExists(tx, input.parentId)
      if (parentError) return { error: parentError }
      // A cycle would send the storefront's category walk into an endless loop.
      if (input.parentId != null && (await getCategoryDescendantIds(tx, id)).includes(input.parentId)) {
        return { error: 'Категория не может быть вложена в свою подкатегорию' }
      }
      const [current] = await tx
        .select({ slug: categories.slug })
        .from(categories)
        .where(eq(categories.id, id))
        .for('update')
        .limit(1)
      if (!current) return { error: 'Категория не найдена' }
      const slug = current.slug || candidate
      await tx
        .update(categories)
        .set({
          nameUk: input.nameUk.trim(),
          nameRu: input.nameRu.trim(),
          slug,
          descriptionUk: input.descriptionUk || null,
          descriptionRu: input.descriptionRu || null,
          parentId: input.parentId ?? null,
          isVisible: input.isVisible ?? true,
          sortOrder: input.sortOrder ?? 0,
          image: input.image || null,
          updatedAt: new Date(),
        })
        .where(eq(categories.id, id))
      return { error: null }
    })
  })
  if (result.error) return { success: false, error: result.error }
  revalidatePath('/admin/categories')
  revalidateStorefront()
  return { success: true }
}

export async function deleteCategory(id: number) {
  const user = await assertWritePermission('categories')
  const error = await withDbClient(async (client) => {
    const tx = dbForClient(client)
    await lockCategoryTree(client)
    const [child] = await tx
      .select({ id: categories.id })
      .from(categories)
      .where(eq(categories.parentId, id))
      .limit(1)
    if (child) return 'Сначала удалите или переместите подкатегории'
    await tx.delete(productCategory).where(eq(productCategory.categoryId, id))
    const deleted = await tx.delete(categories).where(eq(categories.id, id)).returning({ id: categories.id })
    return deleted.length === 0 ? 'Категория не найдена' : null
  })
  if (error) return { success: false, error }
  void auditBy(user, { action: 'delete', entity: 'category', entityId: id }, 'recordDeleted', { name: `#${id}` })
  revalidatePath('/admin/categories')
  revalidatePath('/admin/products')
  revalidateStorefront()
  return { success: true }
}

export async function toggleCategoryVisibility(id: number, isVisible: boolean) {
  await assertWritePermission('categories')
  const updated = await db
    .update(categories)
    .set({ isVisible, updatedAt: new Date() })
    .where(eq(categories.id, id))
    .returning({ id: categories.id })
  if (updated.length === 0) return { success: false, error: 'Категория не найдена' }
  revalidatePath('/admin/categories')
  revalidateStorefront()
  return { success: true }
}
