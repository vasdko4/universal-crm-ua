import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { productCharacteristics } from '@/lib/db/schema'

const NAME_MAX = 255 // varchar(255)

/**
 * Puts the characteristics an import brought in place of the old ones. All or nothing:
 * an import that stops half-way must not leave the product without any.
 */
export async function replaceCharacteristics(productId: number, attributes: { name: string; value: string }[]): Promise<void> {
  const rows = attributes
    .filter((a) => a.name && a.value)
    .map((a, sortOrder) => ({ productId, name: a.name.slice(0, NAME_MAX), value: a.value, sortOrder }))
  await db.transaction(async (tx) => {
    await tx.delete(productCharacteristics).where(eq(productCharacteristics.productId, productId))
    if (rows.length > 0) await tx.insert(productCharacteristics).values(rows)
  })
}
