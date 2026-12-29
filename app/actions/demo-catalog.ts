'use server'

import { pool } from '@/lib/db'
import { assertWritePermission } from '@/lib/session'
import { revalidatePath } from 'next/cache'
import { DEMO_CATEGORIES, DEMO_PRODUCTS, demoProductSlug } from '@/lib/demo-catalog'

type ActionResult = { ok: boolean; message: string }

/** Loads the demo catalog (idempotent by SKU/slug). Owner/admin write only. */
export async function loadDemoCatalog(): Promise<ActionResult> {
  await assertWritePermission('products')
  try {
    const categoryIds = new Map<string, number>()
    for (const [index, category] of DEMO_CATEGORIES.entries()) {
      const { rows } = await pool.query(
        `INSERT INTO categories (name_uk, name_ru, slug, is_visible, sort_order)
         VALUES ($1, $2, $3, true, $4)
         ON CONFLICT (slug) DO UPDATE SET name_uk = EXCLUDED.name_uk
         RETURNING id`,
        [category.nameUk, category.nameRu, category.slug, 900 + index],
      )
      categoryIds.set(category.slug, rows[0].id)
    }
    let inserted = 0
    for (const product of DEMO_PRODUCTS) {
      const { rows } = await pool.query(
        `INSERT INTO products
           (name_uk, name_ru, slug, description_uk, description_ru, sku,
            price, old_price, quantity, is_visible, is_in_stock)
         SELECT $1, $2, $3, $4, $5, $6, $7, $8, $9, true, true
         WHERE NOT EXISTS (SELECT 1 FROM products WHERE sku = $6)
         RETURNING id`,
        [
          product.nameUk,
          product.nameRu,
          demoProductSlug(product.sku),
          product.descriptionUk,
          product.descriptionRu,
          product.sku,
          product.price,
          product.oldPrice,
          product.quantity,
        ],
      )
      if (rows[0]) {
        inserted += 1
        const categoryId = categoryIds.get(product.categorySlug)
        if (categoryId) {
          await pool.query(
            `INSERT INTO product_category (product_id, category_id)
             VALUES ($1, $2) ON CONFLICT DO NOTHING`,
            [rows[0].id, categoryId],
          )
        }
      }
    }
    revalidatePath('/admin')
    revalidatePath('/admin/products')
    return {
      ok: true,
      message:
        inserted > 0
          ? `Демо-каталог завантажено: ${inserted} товарів`
          : 'Демо-каталог уже завантажено',
    }
  } catch (e) {
    console.error('[demo-catalog] load failed:', e)
    return { ok: false, message: 'Не вдалося завантажити демо-каталог' }
  }
}

/** Removes exactly the demo products and their (now empty) categories. */
export async function removeDemoCatalog(): Promise<ActionResult> {
  await assertWritePermission('products')
  try {
    await pool.query(
      `DELETE FROM product_category
       WHERE product_id IN (SELECT id FROM products WHERE sku LIKE 'DEMO-%')`,
    )
    const { rowCount } = await pool.query(
      `DELETE FROM products WHERE sku LIKE 'DEMO-%'`,
    )
    await pool.query(
      `DELETE FROM categories c
       WHERE c.slug IN ('demo-elektronika', 'demo-dlia-domu')
         AND NOT EXISTS (SELECT 1 FROM product_category pc WHERE pc.category_id = c.id)`,
    )
    revalidatePath('/admin')
    revalidatePath('/admin/products')
    return { ok: true, message: `Демо-каталог видалено: ${rowCount ?? 0} товарів` }
  } catch (e) {
    console.error('[demo-catalog] remove failed:', e)
    return { ok: false, message: 'Не вдалося видалити демо-каталог' }
  }
}
