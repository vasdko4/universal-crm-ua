import { pool } from '@/lib/db'
import { localizedPath } from '@/lib/i18n/config'
import { BUYABLE } from './carts'
import { deliver, letterMoney, letterShop, MailDownError, type LetterLocale } from './letter'

const COPY = {
  uk: {
    subject: 'Товар знову в наявності',
    intro: 'Ви просили повідомити, коли товар з’явиться. Його вже можна замовити.',
    button: 'Перейти до товару',
    note: 'Кількість обмежена, ми не резервуємо товар до оформлення замовлення.',
  },
  ru: {
    subject: 'Товар снова в наличии',
    intro: 'Вы просили сообщить, когда товар появится. Его уже можно заказать.',
    button: 'Перейти к товару',
    note: 'Количество ограничено, мы не резервируем товар до оформления заказа.',
  },
}

const AVAILABLE = `${BUYABLE} AND (a.variant_id IS NULL OR NOT p.variants_enabled OR p.availability_mode = 'preorder'
  OR (v.quantity > 0 AND v.is_in_stock IS NOT FALSE))`

export async function sendStockAlerts(limit = 50): Promise<number> {
  const { rows } = await pool.query<{
    id: number
    email: string
    locale: string
    slug: string
    name_uk: string
    name_ru: string | null
    image: string | null
    price: string
    options: Record<string, string> | null
  }>(
    `SELECT a.id, a.email, a.locale, p.slug, p.name_uk, p.name_ru, COALESCE(NULLIF(v.image, ''), p.image) AS image,
            COALESCE(v.price, p.price) AS price, v.options
       FROM stock_alerts a
       JOIN products p ON p.id = a.product_id
       LEFT JOIN product_variants v ON v.id = a.variant_id AND v.product_id = p.id
      WHERE a.sent_at IS NULL AND ${AVAILABLE}
      ORDER BY a.id LIMIT $1`,
    [limit],
  )
  if (rows.length === 0) return 0
  const shop = await letterShop()
  let sent = 0
  for (const row of rows) {
    const claim = await pool.query(`UPDATE stock_alerts SET sent_at = NOW() WHERE id = $1 AND sent_at IS NULL`, [row.id])
    if (!claim.rowCount) continue
    const locale: LetterLocale = row.locale === 'ru' ? 'ru' : 'uk'
    const copy = COPY[locale]
    const path = localizedPath(`/product/${row.slug}`, locale)
    const result = await deliver(
      row.email,
      {
        locale,
        subject: copy.subject,
        title: copy.subject,
        intro: copy.intro,
        rows: [
          {
            name: (locale === 'ru' && row.name_ru) || row.name_uk,
            image: row.image,
            note: row.options ? Object.entries(row.options).map(([k, v]) => `${k}: ${v}`).join(', ') : undefined,
            amount: letterMoney(Number(row.price), locale),
            url: shop.siteUrl ? `${shop.siteUrl}${path}` : undefined,
          },
        ],
        button: { label: copy.button, path },
        footnote: copy.note,
      },
      shop,
    )
    if (result === 'down' || result === 'off') {
      // The shopper may have asked again meanwhile: then the newer row does the job.
      await pool.query(
        `UPDATE stock_alerts a SET sent_at = NULL WHERE id = $1 AND NOT EXISTS (
           SELECT 1 FROM stock_alerts b WHERE b.sent_at IS NULL AND b.product_id = a.product_id
              AND COALESCE(b.variant_id, 0) = COALESCE(a.variant_id, 0) AND lower(b.email) = lower(a.email))`,
        [row.id],
      )
      throw new MailDownError()
    }
    if (result === 'sent') sent++
  }
  return sent
}
