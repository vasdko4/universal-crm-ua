import { pool } from '@/lib/db'
import { getAdminUserWithPermission } from '@/lib/session'
import { canWrite } from '@/lib/permissions'
import { csvCell } from '@/lib/csv'
import { buildXlsx } from '@/lib/xlsx'
import { isRateLimited } from '@/lib/api/rate-limit'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const format = new URL(request.url).searchParams.get('format')
  const user = await getAdminUserWithPermission('products')
  if (!user) {
    return new Response('Unauthorized', { status: 401 })
  }
  if (await isRateLimited('admin-products-export', user.id, 60, 60_000)) {
    return new Response('Too many requests', { status: 429 })
  }

  const showCost = canWrite(user.permissions, 'products')
  const { rows } = await pool.query(`
    SELECT
      p.id,
      p.name_uk,
      p.name_ru,
      p.sku,
      p.price,
      p.old_price,
      p.cost_price,
      p.currency,
      p.quantity,
      p.stock_status,
      p.is_visible,
      p.is_in_stock,
      p.is_popular,
      p.views_count,
      p.image,
      p.images,
      p.description_uk,
      p.description_ru,
      p.created_at,
      COALESCE(
        (SELECT string_agg(COALESCE(NULLIF(c.name_ru, ''), c.name_uk), ' | ' ORDER BY c.id)
         FROM product_category pc
         JOIN categories c ON c.id = pc.category_id
         WHERE pc.product_id = p.id),
        ''
      ) AS categories,
      COALESCE(
        (SELECT string_agg(ch.name || ': ' || ch.value, '; ' ORDER BY ch.sort_order)
         FROM product_characteristics ch
         WHERE ch.product_id = p.id),
        ''
      ) AS characteristics
    FROM products p
    WHERE p.deleted_at IS NULL
    ORDER BY p.id
    LIMIT 5001
  `)

  const header = [
    'ID',
    'Название (укр)',
    'Название (рус)',
    'Артикул',
    'Цена',
    'Старая цена',
    'Цена закупки',
    'Валюта',
    'Остаток',
    'Статус наличия',
    'Видим',
    'В наличии',
    'Популярный',
    'Просмотры',
    'Категории',
    'Характеристики',
    'Главное фото',
    'Все фото',
    'Описание (укр)',
    'Описание (рус)',
    'Создан',
  ]

  const truncated = rows.length > 5000
  const exportRows = truncated ? rows.slice(0, 5000) : rows
  const dataRows: (string | number | null)[][] = []
  for (const r of exportRows) {
    let images = ''
    try {
      const arr = typeof r.images === 'string' ? JSON.parse(r.images) : r.images
      images = Array.isArray(arr) ? arr.join(' | ') : ''
    } catch {
      images = ''
    }
    dataRows.push(
      [
        r.id,
        r.name_uk,
        r.name_ru,
        r.sku,
        r.price,
        r.old_price,
        // Margins are for those who set prices, not for a read-only role.
        showCost ? r.cost_price : null,
        r.currency,
        r.quantity,
        r.stock_status,
        r.is_visible ? 'да' : 'нет',
        r.is_in_stock ? 'да' : 'нет',
        r.is_popular ? 'да' : 'нет',
        r.views_count,
        r.categories,
        r.characteristics,
        r.image,
        images,
        r.description_uk,
        r.description_ru,
        r.created_at ? new Date(r.created_at).toISOString().slice(0, 10) : '',
      ],
    )
  }

  const date = new Date().toISOString().slice(0, 10)

  if (format === 'xlsx') {
    // Postgres returns prices as text; Excel can only add up numbers.
    const priceColumns = new Set(['Цена', 'Старая цена', 'Цена закупки'].map((name) => header.indexOf(name)))
    const numbered = dataRows.map((row) => row.map((cell, i) => (cell != null && priceColumns.has(i) ? Number(cell) : cell)))
    const rows = truncated ? [...numbered, ['EXPORT TRUNCATED AT 5000 ROWS']] : numbered
    const buffer = buildXlsx('Товари', header, rows)
    return new Response(new Uint8Array(buffer), {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="products-export-${date}.xlsx"`,
      },
    })
  }

  const lines = [header.map(csvCell).join(';')]
  for (const row of dataRows) lines.push(row.map(csvCell).join(';'))
  if (truncated) {
    lines.push(csvCell('EXPORT TRUNCATED AT 5000 ROWS'))
  }

  // BOM so Excel opens the file with correct Cyrillic encoding.
  const csv = '\uFEFF' + lines.join('\r\n')

  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="products-export-${date}.csv"`,
    },
  })
}
