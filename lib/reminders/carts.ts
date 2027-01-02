import { pool } from '@/lib/db'
import { localizedPath } from '@/lib/i18n/config'
import { LEFT_UNPAID, SAME_CART_OWNER } from '@/lib/orders/left-cart'
import { deliver, letterMoney, letterShop, MailDownError, type Delivery, type LetterLocale, type LetterShop } from './letter'

export type CartLine = { name: string; image: string | null; price: number; quantity: number }

const COPY = {
  uk: {
    subject: 'Ви забули товари в кошику',
    intro: 'Ви залишили товари в кошику нашого магазину. Вони чекають на вас.',
    sum: 'Сума',
    button: 'Повернутися в кошик',
    stock: 'Кількість товарів на складі обмежена.',
    qty: 'шт.',
  },
  ru: {
    subject: 'Вы забыли товары в корзине',
    intro: 'Вы оставили товары в корзине нашего магазина. Они ждут вас.',
    sum: 'Сумма',
    button: 'Вернуться в корзину',
    stock: 'Количество товаров на складе ограничено.',
    qty: 'шт.',
  },
}

export function sendCartLetter(to: string, lines: CartLine[], shop: LetterShop, locale: LetterLocale): Promise<Delivery> {
  const copy = COPY[locale]
  const total = lines.reduce((sum, l) => sum + l.price * l.quantity, 0)
  return deliver(
    to,
    {
      locale,
      subject: copy.subject,
      title: copy.subject,
      intro: copy.intro,
      rows: lines.map((l) => ({
        name: l.name,
        image: l.image,
        note: `${l.quantity} ${copy.qty} × ${letterMoney(l.price, locale)}`,
        amount: letterMoney(l.price * l.quantity, locale),
      })),
      total: { label: copy.sum, value: letterMoney(total, locale) },
      button: { label: copy.button, path: localizedPath('/cart', locale) },
      footnote: copy.stock,
    },
    shop,
  )
}

/** Same rule as `inStock` on the storefront. */
export const BUYABLE = `p.deleted_at IS NULL AND p.is_visible AND ((p.quantity > 0 AND p.is_in_stock) OR p.availability_mode = 'preorder')`

/**
 * What of a stored cart can still be bought, with the shop's own names and
 * prices. The cart itself was written by an anonymous visitor: its texts must
 * never go out in a letter nobody from the shop has looked at.
 */
async function currentLines(items: unknown, locale: LetterLocale): Promise<CartLine[]> {
  const { rows } = await pool.query<{ name: string; options: Record<string, string> | null; image: string | null; price: string; quantity: number }>(
    `SELECT COALESCE(NULLIF(CASE WHEN $2 = 'ru' THEN p.name_ru END, ''), p.name_uk) AS name, v.options,
            COALESCE(NULLIF(v.image, ''), p.image) AS image, COALESCE(v.price, p.price) AS price,
            LEAST(99, GREATEST(1, SUM((i->>'quantity')::numeric)))::int AS quantity
       FROM jsonb_array_elements($1::jsonb) i
       JOIN products p ON p.id = (i->>'productId')::numeric
       LEFT JOIN product_variants v ON v.id = (i->>'variantId')::numeric AND v.product_id = p.id AND p.variants_enabled
      WHERE ${BUYABLE} AND COALESCE(v.price, p.price) > 0
        AND (i->>'variantId' IS NULL OR NOT p.variants_enabled OR (v.id IS NOT NULL
             AND (p.availability_mode = 'preorder' OR (v.quantity > 0 AND v.is_in_stock IS NOT FALSE))))
      GROUP BY p.id, v.id ORDER BY p.id, v.id LIMIT 20`,
    [JSON.stringify(items), locale],
  )
  return rows.map(({ options, ...r }) => {
    const choice = Object.values(options ?? {}).join(' / ')
    return { ...r, name: choice ? `${r.name} (${choice})` : r.name, price: Number(r.price) }
  })
}

/**
 * One letter per address a week, and none to somebody who has bought since. The day before
 * counts too: Back from the payment page saves the cart of the order being paid again.
 */
export async function remindCarts(hours: number, limit = 30): Promise<number> {
  const { rows } = await pool.query<{ id: number; email: string; items: unknown }>(
    `SELECT DISTINCT ON (lower(c.customer_email)) c.id, c.customer_email AS email, c.items
       FROM abandoned_carts c
      WHERE c.status = 'open' AND c.customer_email LIKE '%@%'
        AND c.updated_at < NOW() - make_interval(hours => $1) AND c.updated_at > NOW() - INTERVAL '4 days'
        AND NOT EXISTS (SELECT 1 FROM mail_optouts o WHERE o.email = lower(c.customer_email))
        AND NOT EXISTS (SELECT 1 FROM abandoned_carts x
                         WHERE lower(x.customer_email) = lower(c.customer_email) AND x.reminded_at > NOW() - INTERVAL '7 days')
        AND NOT EXISTS (SELECT 1 FROM orders x WHERE x.created_at >= c.created_at - INTERVAL '1 day' AND ${SAME_CART_OWNER} AND NOT ${LEFT_UNPAID})
        AND EXISTS (SELECT 1 FROM jsonb_array_elements(c.items) i JOIN products p ON p.id = (i->>'productId')::numeric
                     WHERE ${BUYABLE} AND p.price > 0)
      ORDER BY lower(c.customer_email), c.updated_at DESC
      LIMIT $2`,
    [hours, limit],
  )
  if (rows.length === 0) return 0
  const shop = await letterShop()
  let sent = 0
  for (const cart of rows) {
    const lines = await currentLines(cart.items, shop.defaultLocale)
    if (lines.length === 0) continue
    // Claimed before sending: a crash in between loses one letter instead of repeating it.
    const claim = await pool.query(
      `UPDATE abandoned_carts SET status = 'reminded', reminded_at = NOW() WHERE id = $1 AND status = 'open'`,
      [cart.id],
    )
    if (!claim.rowCount) continue
    const result = await sendCartLetter(cart.email, lines, shop, shop.defaultLocale)
    if (result === 'down' || result === 'off') {
      await pool.query(`UPDATE abandoned_carts SET status = 'open', reminded_at = NULL WHERE id = $1 AND status = 'reminded'`, [cart.id])
      throw new MailDownError()
    }
    if (result === 'sent') sent++
  }
  return sent
}
