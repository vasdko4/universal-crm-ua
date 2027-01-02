import { pool } from '@/lib/db'
import { sendTelegramMessage } from '@/lib/notifications'
import { getPublicSiteUrl } from '@/lib/seo'
import { cutText } from '@/lib/text'

const SHOWN = 20

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** One message for all products that ran low since the last check; each is named once until it is restocked. */
export async function reportLowStock(threshold: number, botToken: string, chatId: string): Promise<number> {
  await pool.query(`UPDATE products SET low_stock_alert_at = NULL WHERE low_stock_alert_at IS NOT NULL AND quantity > $1`, [threshold])
  const { rows } = await pool.query<{ id: number; name_uk: string; sku: string | null; quantity: number }>(
    `SELECT id, name_uk, sku, quantity FROM products
      WHERE deleted_at IS NULL AND is_visible AND availability_mode = 'default' AND quantity <= $1 AND low_stock_alert_at IS NULL
      ORDER BY (quantity > 0) DESC, quantity, id`,
    [threshold],
  )
  if (rows.length === 0) return 0
  const site = await getPublicSiteUrl()
  const lines = rows.slice(0, SHOWN).map((p) => {
    const name = esc(cutText(p.name_uk, 90)) + (p.sku ? ` (${esc(p.sku.slice(0, 40))})` : '')
    const label = site ? `<a href="${site}/admin/products/${p.id}/edit">${name}</a>` : name
    return `${p.quantity > 0 ? '🟡' : '🔴'} ${label} — ${p.quantity > 0 ? `${p.quantity} шт.` : 'закінчився'}`
  })
  if (rows.length > SHOWN) lines.push(`… та ще ${rows.length - SHOWN}`)
  const sent = await sendTelegramMessage(botToken, chatId, `📉 <b>Закінчуються товари</b>\n\n${lines.join('\n')}`)
  if (!sent) throw new Error('Telegram не прийняв повідомлення про залишки')
  await pool.query(`UPDATE products SET low_stock_alert_at = NOW() WHERE id = ANY($1::int[])`, [rows.map((r) => r.id)])
  return rows.length
}
