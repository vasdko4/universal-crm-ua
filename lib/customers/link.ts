import { and, desc, isNull, sql } from 'drizzle-orm'
import type { db } from '@/lib/db'
import { customers } from '@/lib/db/schema'
import { normalizeUaPhone } from '@/lib/shop/phone'

/**
 * The customer with this phone, created when there is none. Rows saved in an
 * older format (380…, 067…) match too: phones are compared by digits.
 * Returns undefined for a missing or non-Ukrainian phone.
 */
export async function findOrCreateCustomerByPhone(
  tx: Pick<typeof db, 'select' | 'insert'>,
  input: { phone?: string | null; name?: string | null; email?: string | null },
): Promise<number | undefined> {
  const phone = normalizeUaPhone(input.phone ?? '')
  if (!phone) return undefined
  const digits = phone.slice(1)
  const find = async () => {
    const [row] = await tx
      .select({ id: customers.id })
      .from(customers)
      .where(
        and(
          isNull(customers.deletedAt),
          sql`regexp_replace(${customers.phone}, '\\D', '', 'g') IN (${digits}, ${digits.slice(2)})`,
        ),
      )
      .orderBy(desc(sql`${customers.phone} = ${phone}`), customers.id)
      .limit(1)
    return row?.id
  }
  const existing = await find()
  if (existing) return existing

  const [firstName, ...rest] = (input.name ?? '').trim().split(/\s+/)
  const [created] = await tx
    .insert(customers)
    .values({
      firstName: (firstName || phone).slice(0, 150),
      lastName: rest.join(' ').slice(0, 150) || null,
      phone,
      email: input.email?.trim() || null,
    })
    .onConflictDoNothing()
    .returning({ id: customers.id })
  // Lost a race with another order for the same phone.
  return created?.id ?? (await find())
}
