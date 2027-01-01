import { pool } from '@/lib/db'
import { localizedPath } from '@/lib/i18n/config'
import { deliver, letterShop, MailDownError, type LetterLocale } from './letter'
import { isSignedLink, signLink } from './optout'

const COPY = {
  uk: {
    subject: 'Як вам покупка?',
    intro: (n: string) => `Ви отримали замовлення №${n}. Розкажіть, чи все сподобалося: ваш відгук допоможе іншим покупцям. Можна додати фото.`,
    button: 'Залишити відгук',
  },
  ru: {
    subject: 'Как вам покупка?',
    intro: (n: string) => `Вы получили заказ №${n}. Расскажите, всё ли понравилось: ваш отзыв поможет другим покупателям. Можно добавить фото.`,
    button: 'Оставить отзыв',
  },
}

/** Orders finished long before the letters were switched on are left alone. */
const WINDOW_DAYS = 10

/** Goes into the link of the letter and proves that the author bought the product. */
export const reviewKey = (orderId: number) => `${orderId}.${signLink('review', String(orderId))}`

/** The order behind a link from the letter, when it holds this product. */
export async function orderForReview(key: string, productId: number): Promise<{ email: string | null; name: string | null } | null> {
  const [id, signature = ''] = key.split('.')
  if (!/^\d{1,9}$/.test(id) || !isSignedLink('review', id, signature)) return null
  const { rows } = await pool.query<{ email: string | null; name: string | null }>(
    `SELECT customer_email AS email, customer_name AS name FROM orders o
      WHERE id = $1 AND status = 'done' AND EXISTS (SELECT 1 FROM order_items i WHERE i.order_id = o.id AND i.product_id = $2)`,
    [Number(id), productId],
  )
  return rows[0] ?? null
}

export async function requestReviews(days: number, limit = 30): Promise<number> {
  const { rows: orders } = await pool.query<{ id: number; order_number: string; email: string; locale: string | null }>(
    `SELECT id, order_number, customer_email AS email, locale FROM orders o
      WHERE status = 'done' AND review_request_at IS NULL AND customer_email LIKE '%@%'
        AND payment_status NOT IN ('refunded', 'partially_refunded')
        AND updated_at < NOW() - make_interval(days => $1) AND updated_at > NOW() - make_interval(days => $1 + ${WINDOW_DAYS})
        AND NOT EXISTS (SELECT 1 FROM mail_optouts m WHERE m.email = lower(o.customer_email))
      ORDER BY updated_at LIMIT $2`,
    [days, limit],
  )
  if (orders.length === 0) return 0
  const shop = await letterShop()
  // Without a domain the letter would have nowhere to lead.
  if (!shop.siteUrl) return 0
  let sent = 0
  for (const order of orders) {
    const claim = await pool.query(`UPDATE orders SET review_request_at = NOW() WHERE id = $1 AND review_request_at IS NULL`, [order.id])
    if (!claim.rowCount) continue
    const locale: LetterLocale = (order.locale ?? shop.defaultLocale) === 'ru' ? 'ru' : 'uk'
    const { rows: items } = await pool.query<{ slug: string; name: string; image: string | null }>(
      `SELECT DISTINCT ON (p.id) p.slug, i.name, p.image FROM order_items i JOIN products p ON p.id = i.product_id
        WHERE i.order_id = $1 AND p.deleted_at IS NULL AND p.is_visible
          AND NOT EXISTS (SELECT 1 FROM product_reviews r WHERE r.product_id = p.id AND lower(r.author_email) = lower($2))
        ORDER BY p.id LIMIT 10`,
      [order.id, order.email],
    )
    if (items.length === 0) continue
    const copy = COPY[locale]
    const path = (slug: string) => `${localizedPath(`/product/${slug}`, locale)}?review=${reviewKey(order.id)}#reviews`
    const result = await deliver(
      order.email,
      {
        locale,
        subject: copy.subject,
        title: copy.subject,
        intro: copy.intro(order.order_number),
        rows: items.map((i) => ({ name: i.name, image: i.image, url: `${shop.siteUrl}${path(i.slug)}` })),
        button: { label: copy.button, path: path(items[0].slug) },
      },
      shop,
    )
    if (result === 'down' || result === 'off') {
      await pool.query(`UPDATE orders SET review_request_at = NULL WHERE id = $1`, [order.id])
      throw new MailDownError()
    }
    if (result === 'sent') sent++
  }
  return sent
}
