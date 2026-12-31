'use server'

import { db, dbForClient, withDbClient } from '@/lib/db'
import { customers, customerContacts } from '@/lib/db/schema'
import { and, asc, desc, eq, inArray, isNull, or, sql } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { assertPermission, assertWritePermission } from '@/lib/session'
import { auditBy } from '@/lib/audit-log'
import { escapeLikeWildcards, ilikeEscaped, phoneMatches, parsePage, sanitizeSearch } from '@/lib/api/helpers'
import { looksLikeEmail } from '@/lib/text'
import { normalizeUaPhone } from '@/lib/shop/phone'
import { getCustomerSales, type CustomerSales } from '@/lib/customers/sales'

export type ContactInput = {
  type: string
  value: string
}

export type CustomerInput = {
  firstName: string
  lastName?: string | null
  phone: string
  email?: string | null
  reliabilityScore?: number
  note?: string | null
  contacts?: ContactInput[]
}

export type CustomerListItem = {
  id: number
  firstName: string
  lastName: string | null
  phone: string
  email: string | null
  reliabilityScore: number
  ordersCount: number
  totalTurnover: string
  lastOrderDate: Date | null
  tags: string[]
  note: string | null
  contacts: { id: number; type: string; value: string }[]
}

const PAGE_SIZE = 10

export async function getCustomers(opts?: { search?: string; page?: number; minScore?: number }) {
  await assertPermission('customers')
  const page = parsePage(opts?.page)
  const search = sanitizeSearch(opts?.search ?? '').trim()
  const minScore = parsePage(opts?.minScore, 0)

  const conditions = [isNull(customers.deletedAt)]
  if (search) {
    conditions.push(
      or(
        // Both orders: "Олена Коваль" and "Коваль Олена".
        ilikeEscaped(sql`concat_ws(' ', ${customers.firstName}, ${customers.lastName})`, `%${escapeLikeWildcards(search)}%`),
        ilikeEscaped(sql`concat_ws(' ', ${customers.lastName}, ${customers.firstName})`, `%${escapeLikeWildcards(search)}%`),
        ilikeEscaped(customers.phone, `%${escapeLikeWildcards(search)}%`),
        ilikeEscaped(customers.email, `%${escapeLikeWildcards(search)}%`),
        phoneMatches(customers.phone, search),
      )!,
    )
  }
  if (typeof minScore === 'number' && minScore > 0) {
    conditions.push(sql`${customers.reliabilityScore} >= ${minScore}`)
  }
  const where = and(...conditions)

  const [rows, totalRes] = await Promise.all([
    db
      .select()
      .from(customers)
      .where(where)
      // Without an order the row counts from its creation; plain DESC put all of them above real buyers.
      .orderBy(desc(sql`COALESCE(${customers.lastOrderDate}, ${customers.createdAt})`), desc(customers.id))
      .limit(PAGE_SIZE)
      .offset((page - 1) * PAGE_SIZE),
    db.select({ count: sql<number>`count(*)::int` }).from(customers).where(where),
  ])

  const total = totalRes[0]?.count ?? 0
  const ids = rows.map((r) => r.id)

  const sales = await getCustomerSales(ids)

  const contactRows = ids.length
    ? await db
        .select()
        .from(customerContacts)
        .where(inArray(customerContacts.customerId, ids))
        .orderBy(asc(customerContacts.sortOrder), asc(customerContacts.id))
    : []

  const contactsMap = new Map<number, { id: number; type: string; value: string }[]>()
  for (const c of contactRows) {
    const list = contactsMap.get(c.customerId) ?? []
    list.push({ id: c.id, type: c.type, value: c.value })
    contactsMap.set(c.customerId, list)
  }

  const items: CustomerListItem[] = rows.map((r) => ({
    id: r.id,
    firstName: r.firstName,
    lastName: r.lastName,
    phone: r.phone,
    email: r.email,
    reliabilityScore: r.reliabilityScore,
    ...correctedSales(r, sales.get(r.id)),
    lastOrderDate: r.lastOrderDate,
    tags: (r.tags as string[]) ?? [],
    note: r.note,
    contacts: contactsMap.get(r.id) ?? [],
  }))

  return {
    items,
    total,
    page,
    pageSize: PAGE_SIZE,
    totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
  }
}

/**
 * orders_count / total_turnover only ever grow: a cancelled or refunded order
 * stays in them. Take those back out, but never go below the customer's real
 * linked orders. Customers without linked orders keep the stored numbers.
 */
function correctedSales(
  stored: { ordersCount: number; totalTurnover: string },
  sales: CustomerSales | undefined,
): { ordersCount: number; totalTurnover: string } {
  if (!sales) return { ordersCount: stored.ordersCount, totalTurnover: stored.totalTurnover }
  return {
    ordersCount: Math.max(stored.ordersCount - sales.voidedCount, sales.count),
    totalTurnover: Math.max(Number(stored.totalTurnover) - sales.voidedTotal, sales.total).toFixed(2),
  }
}

function isUniqueViolation(e: unknown): boolean {
  let cur: unknown = e
  for (let i = 0; i < 4 && cur && typeof cur === 'object'; i++) {
    if ('code' in cur && (cur as { code: unknown }).code === '23505') return true
    cur = 'cause' in cur ? (cur as { cause: unknown }).cause : undefined
  }
  return false
}

function validate(input: CustomerInput): string | null {
  if (!input || typeof input !== 'object') return 'Некоректні дані клієнта'
  // typeof guards: a direct action call could pass numbers/objects where
  // strings are expected — `.trim()` on those throws, and a non-string
  // reliabilityScore used to reach the integer column as a 500.
  const badString = (v: unknown): boolean => v != null && typeof v !== 'string'
  if (badString(input.firstName) || badString(input.lastName) || badString(input.phone) ||
      badString(input.email) || badString(input.note)) {
    return 'Некоректні дані клієнта'
  }
  if (!input.firstName?.trim()) return 'Имя обязательно'
  if (!input.phone?.trim()) return 'Основной телефон обязателен'
  // Column caps (schema: first_name/last_name varchar(150), phone
  // varchar(50), email varchar(255), note text) — overlong values used to
  // hit Postgres as a 500 instead of a friendly error.
  if (input.firstName.trim().length > 150) return 'Імʼя занадто довге'
  if (input.lastName && input.lastName.trim().length > 150) return 'Прізвище занадто довге'
  if (input.phone.trim().length > 50) return 'Телефон занадто довгий'
  if (input.email && input.email.trim().length > 255) return 'Email занадто довгий'
  if (input.note && input.note.length > 5000) return 'Примітка занадто довга'
  if (input.email && input.email.trim() && !looksLikeEmail(input.email.trim())) {
    return 'Некорректный email'
  }
  // 3.4.109 #14: reliabilityScore is an integer 0–100 when present — a
  // fractional, out-of-range or non-numeric value is rejected, not stored.
  // Absent (null/undefined) means "keep the default 100" at insert time.
  if (input.reliabilityScore != null) {
    if (
      typeof input.reliabilityScore !== 'number' ||
      !Number.isInteger(input.reliabilityScore) ||
      input.reliabilityScore < 0 ||
      input.reliabilityScore > 100
    ) {
      return 'Оцінка надійності має бути цілим числом від 0 до 100'
    }
  }
  if (input.contacts != null) {
    if (!Array.isArray(input.contacts) || input.contacts.length > 20) {
      return 'Некоректні додаткові контакти'
    }
    for (const c of input.contacts) {
      // NB: missing type/value are invalid here (unlike the top-level
      // optional strings) — badString() would let undefined through and
      // `.trim()` below would throw, so check typeof strictly.
      if (!c || typeof c !== 'object' || typeof c.type !== 'string' || typeof c.value !== 'string') {
        return 'Некоректні додаткові контакти'
      }
      if (c.type.trim().length > 30 || c.value.trim().length > 255) {
        return 'Додатковий контакт занадто довгий'
      }
    }
  }
  return null
}

function cleanContacts(contacts?: ContactInput[]) {
  return (contacts ?? [])
    .filter((c) => c.type?.trim() && c.value?.trim())
    .map((c, i) => ({ type: c.type.trim().slice(0, 30), value: c.value.trim().slice(0, 255), sortOrder: i }))
    .slice(0, 20)
}

export async function createCustomer(input: CustomerInput) {
  await assertWritePermission('customers')
  const error = validate(input)
  if (error) return { success: false, error }

  // Same format as the checkout, which looks customers up by phone.
  const phone = normalizeUaPhone(input.phone) ?? input.phone.trim()
  let id: number
  const contacts = cleanContacts(input.contacts)
  try {
    // BUGFIX: customer insert and contacts insert ran as separate statements —
    // if the contacts insert failed, the customer stayed without contacts.
    id = await db.transaction(async (tx) => {
      const [row] = await tx
        .insert(customers)
        .values({
          firstName: input.firstName.trim(),
          lastName: input.lastName?.trim() || null,
          phone,
          email: input.email?.trim() || null,
          reliabilityScore: input.reliabilityScore ?? 100,
          note: input.note?.trim() || null,
        })
        .returning({ id: customers.id })
      if (contacts.length) {
        await tx.insert(customerContacts).values(contacts.map((c) => ({ ...c, customerId: row.id })))
      }
      return row.id
    })
  } catch (e) {
    if (isUniqueViolation(e)) return { success: false, error: 'Клиент с таким телефоном уже есть' }
    throw e
  }

  revalidatePath('/admin/customers')
  return { success: true, id }
}

export async function updateCustomer(id: number, input: CustomerInput) {
  await assertWritePermission('customers')
  const error = validate(input)
  if (error) return { success: false, error }

  const typedPhone = input.phone.trim()
  const phone = normalizeUaPhone(typedPhone) ?? typedPhone

  // BUGFIX: the UPDATE + DELETE + INSERT below used to run as three separate
  // statements. If the INSERT failed, the customer's contacts were already
  // deleted — unrecoverable data loss. Run atomically in one transaction.
  try {
    // 3.4.109 #14: the UPDATE must prove the customer exists (.returning())
    // BEFORE the contacts are deleted — updating a nonexistent id used to
    // silently wipe that id's contacts (no rows matched, no error).
    let found = false
    await withDbClient(async (client) => {
      const tx = dbForClient(client)
      const [updated] = await tx
        .update(customers)
        .set({
          firstName: input.firstName.trim(),
          lastName: input.lastName?.trim() || null,
          // An untouched phone in an old format stays as is.
          phone: sql`CASE WHEN ${customers.phone} = ${typedPhone} THEN ${customers.phone} ELSE ${phone} END`,
          email: input.email?.trim() || null,
          reliabilityScore: input.reliabilityScore ?? 100,
          note: input.note?.trim() || null,
          updatedAt: new Date(),
        })
        .where(eq(customers.id, id))
        .returning({ id: customers.id })
      if (!updated) return
      found = true

      // Пересобираем дополнительные контакты
      await tx.delete(customerContacts).where(eq(customerContacts.customerId, id))
      const contacts = cleanContacts(input.contacts)
      if (contacts.length) {
        await tx.insert(customerContacts).values(
          contacts.map((c) => ({ ...c, customerId: id })),
        )
      }
    })
    if (!found) return { success: false, error: 'Клиент не найден' }
  } catch (e) {
    if (isUniqueViolation(e)) return { success: false, error: 'Клиент с таким телефоном уже есть' }
    throw e
  }

  revalidatePath('/admin/customers')
  return { success: true }
}

export async function deleteCustomer(id: number) {
  const user = await assertWritePermission('customers')
  // Мягкое удаление
  await db
    .update(customers)
    .set({ deletedAt: new Date(), updatedAt: new Date() })
    .where(eq(customers.id, id))
  void auditBy(user, { action: 'delete', entity: 'customer', entityId: id }, 'recordDeleted', { name: `#${id}` })
  revalidatePath('/admin/customers')
  return { success: true }
}

export async function addCustomerTag(id: number, tag: string) {
  await assertWritePermission('customers')
  const clean = typeof tag === 'string' ? tag.trim() : ''
  if (!clean) return { success: false, error: 'Пустой тег' }
  if (clean.length > 100) return { success: false, error: 'Тег не должен превышать 100 символов' }

  const [row] = await db
    .select({ tags: customers.tags })
    .from(customers)
    .where(eq(customers.id, id))
  if (!row) return { success: false, error: 'Клиент не найден' }

  const current = (row.tags as string[]) ?? []
  if (current.includes(clean)) return { success: true }

  await db
    .update(customers)
    .set({ tags: [...current, clean], updatedAt: new Date() })
    .where(eq(customers.id, id))
  revalidatePath('/admin/customers')
  return { success: true }
}

export async function removeCustomerTag(id: number, tag: string) {
  await assertWritePermission('customers')
  const [row] = await db
    .select({ tags: customers.tags })
    .from(customers)
    .where(eq(customers.id, id))
  if (!row) return { success: false, error: 'Клиент не найден' }

  const current = (row.tags as string[]) ?? []
  await db
    .update(customers)
    .set({ tags: current.filter((t) => t !== tag), updatedAt: new Date() })
    .where(eq(customers.id, id))
  revalidatePath('/admin/customers')
  return { success: true }
}
