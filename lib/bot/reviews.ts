import { answerQuestion, deleteQuestion, replyToReview, setReviewStatus } from '@/app/actions/feedback'
import { can, type BotUser } from '@/lib/bot/access'
import { refusal, type Handler, type Section } from '@/lib/bot/sections'
import { btn, cut, esc, home, idOf, lines, when, type Button, type Screen } from '@/lib/bot/ui'
import { pool } from '@/lib/db'

type Review = { id: number; author_name: string; rating: number; body: string; pros: string | null; cons: string | null; status: string; admin_reply: string | null; created_at: Date; photos: number; product: string | null }
type Question = { id: number; author_name: string; question: string; answer: string | null; created_at: Date; product: string | null }

export const pendingFeedback = async () =>
  (await pool.query<{ reviews: number; questions: number }>(
    `SELECT (SELECT COUNT(*)::int FROM product_reviews WHERE status = 'pending') AS reviews,
            (SELECT COUNT(*)::int FROM product_questions WHERE status = 'pending') AS questions`,
  )).rows[0]

const STATUS: Record<string, string> = { pending: '⏳ Чекає перевірки', approved: '✅ Опубліковано', rejected: '🚫 Відхилено' }

/** Without an id: the oldest one nobody has looked at, or the next one after `after`. */
export async function reviewScreen(user: BotUser, rawId?: string, after?: string): Promise<Screen> {
  const id = idOf(rawId)
  const { rows } = await pool.query<Review>(
    `SELECT r.id, r.author_name, r.rating, r.body, r.pros, r.cons, r.status, r.admin_reply, r.created_at,
            jsonb_array_length(r.images) AS photos, COALESCE(p.name_uk, p.name_ru) AS product
       FROM product_reviews r LEFT JOIN products p ON p.id = r.product_id
      WHERE ${id ? 'r.id = $1' : `r.status = 'pending' AND r.id > $1`} ORDER BY r.id LIMIT 1`,
    [id || idOf(after)],
  )
  const r = rows[0]
  const nav: Button[] = [btn('❓ Питання', 'qv'), home]
  if (!r) return { text: '⭐ Нових відгуків немає. 🎉', rows: [nav] }
  const actions: Button[][] = can(user, 'reviews', true)
    ? [
        [...(r.status === 'approved' ? [] : [btn('✅ Опублікувати', 'rs', r.id, 'approved')]), ...(r.status === 'rejected' ? [] : [btn('🚫 Відхилити', 'rs', r.id, 'rejected')])],
        [btn(r.admin_reply ? '✍️ Змінити відповідь' : '✍️ Відповісти', 'rp', r.id)],
      ]
    : []
  return {
    text: lines(
      `${'⭐'.repeat(Math.min(5, Math.max(0, r.rating)))} <b>${esc(r.author_name)}</b> · ${when(r.created_at)}`,
      r.product && `🏷 ${esc(cut(r.product, 150))}`,
      STATUS[r.status],
      '',
      esc(cut(r.body, 1800)),
      r.pros && `➕ ${esc(cut(r.pros, 500))}`,
      r.cons && `➖ ${esc(cut(r.cons, 500))}`,
      r.photos > 0 && `📷 Фото: ${r.photos} (перегляньте в адмін-центрі)`,
      r.admin_reply && `\n↩️ ${esc(cut(r.admin_reply, 500))}`,
    ),
    rows: [...actions, [btn('Наступний ›', 'rv', 0, r.id), ...nav]],
  }
}

export async function questionScreen(user: BotUser, rawId?: string, after?: string): Promise<Screen> {
  const id = idOf(rawId)
  const { rows } = await pool.query<Question>(
    `SELECT q.id, q.author_name, q.question, q.answer, q.created_at, COALESCE(p.name_uk, p.name_ru) AS product
       FROM product_questions q LEFT JOIN products p ON p.id = q.product_id
      WHERE ${id ? 'q.id = $1' : `q.status = 'pending' AND q.id > $1`} ORDER BY q.id LIMIT 1`,
    [id || idOf(after)],
  )
  const q = rows[0]
  const nav: Button[] = [btn('⭐ Відгуки', 'rv'), home]
  if (!q) return { text: '❓ Питань без відповіді немає. 🎉', rows: [nav] }
  return {
    text: lines(
      `❓ <b>${esc(q.author_name)}</b> · ${when(q.created_at)}`,
      q.product && `🏷 ${esc(cut(q.product, 150))}`,
      '',
      esc(cut(q.question, 2000)),
      q.answer && `\n↩️ ${esc(cut(q.answer, 1000))}`,
    ),
    rows: [
      ...(can(user, 'reviews', true) ? [[btn('✍️ Відповісти', 'qa', q.id), btn('🗑 Видалити', 'qd', q.id)]] : []),
      [btn('Наступне ›', 'qv', 0, q.id), ...nav],
    ],
  }
}

const change = (run: Handler['run']): Handler => ({ need: 'reviews', write: true, run })

export const REVIEWS: Section = {
  buttons: {
    rv: { need: 'reviews', run: reviewScreen },
    qv: { need: 'reviews', run: questionScreen },
    rs: change(async (user, id, status) => {
      if (status !== 'approved' && status !== 'rejected') return { toast: '⚠️ Невідома дія' }
      return refusal(await setReviewStatus(idOf(id), status)) ?? { toast: status === 'approved' ? 'Опубліковано' : 'Відхилено', then: await reviewScreen(user, id) }
    }),
    rp: change(async (_, id) => ({ ask: 'Напишіть відповідь магазину. Її побачать усі під відгуком.', action: `rp:${id}` })),
    qa: change(async (_, id) => ({ ask: 'Напишіть відповідь. Вона з’явиться на сторінці товару.', action: `qa:${id}` })),
    qd: change(async (_, id) => ({ text: 'Видалити це питання назавжди?', rows: [[btn('🗑 Так, видалити', 'qdy', id), btn('‹ Назад', 'qv', id)]] })),
    qdy: change(async (user, id) => {
      await deleteQuestion(idOf(id))
      return { toast: 'Видалено', then: await questionScreen(user) }
    }),
  },
  inputs: {
    rp: change(async (user, id, text) => refusal(await replyToReview(idOf(id), cut(text, 3000))) ?? { toast: 'Відповідь додано', then: await reviewScreen(user, id) }),
    qa: change(async (user, id, text) => refusal(await answerQuestion(idOf(id), cut(text, 3000))) ?? { toast: 'Відповідь опубліковано', then: await questionScreen(user) }),
  },
}
