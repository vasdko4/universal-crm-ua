import { dismissAbandonedCarts, getAbandonedCarts, sendCartReminder } from '@/app/actions/abandoned-carts'
import { createPromotion, generatePromoCode, getPromotions, togglePromotionActive } from '@/app/actions/promotions'
import { can, type BotUser } from '@/lib/bot/access'
import { refusal, type Handler, type Section } from '@/lib/bot/sections'
import { btn, chunk, cut, esc, home, idOf, kyivDay, lines, link, uah, when, type Answer, type Button, type Screen } from '@/lib/bot/ui'
import { digitsPhone } from '@/lib/delivery/ttn'
import { promoState, type PromoState } from '@/lib/shop/promo-dates'

const SHOWN = 10

async function carts(): Promise<Screen> {
  const { carts: list, stats } = await getAbandonedCarts()
  const open = list.filter((c) => c.status !== 'recovered').slice(0, SHOWN)
  return {
    text: lines(
      '🛒 <b>Покинуті кошики</b>',
      `Відкритих: ${stats.open} · нагадано: ${stats.reminded} · повернулися: ${stats.recovered}`,
      `Можна повернути: <b>${uah(stats.potentialRevenue)}</b>`,
    ),
    rows: [...open.map((c) => [btn(`${c.status === 'reminded' ? '✉️' : '▫️'} ${cut(c.customerName || c.customerPhone || c.customerEmail || 'Без імені', 24)} · ${uah(c.itemsTotal)}`, 'c', c.id)]), [home]],
  }
}

async function cart(user: BotUser, rawId: string): Promise<Screen> {
  const c = (await getAbandonedCarts()).carts.find((x) => x.id === idOf(rawId))
  if (!c) return { text: 'Кошик не знайдено.', rows: [[btn('‹ Кошики', 'cl'), home]] }
  const items = (Array.isArray(c.items) ? c.items : []) as { name?: string; quantity?: number; price?: number }[]
  const phone = digitsPhone(c.customerPhone ?? '')
  const rows: Button[][] = []
  if (can(user, 'abandoned_carts', true) && c.status !== 'recovered') {
    rows.push([...(c.customerEmail ? [btn('✉️ Надіслати нагадування', 'cr', c.id)] : []), btn('🗑 Прибрати', 'cd', c.id)])
  }
  if (phone) rows.push([link('Telegram покупця', `https://t.me/+${phone}`), link('WhatsApp', `https://wa.me/${phone}`)])
  return {
    text: lines(
      `🛒 <b>${esc(c.customerName || 'Без імені')}</b> · ${when(c.updatedAt)}`,
      c.customerPhone && `📞 ${esc(c.customerPhone)}`,
      c.customerEmail && `✉️ ${esc(c.customerEmail)}`,
      '',
      ...items.slice(0, 20).map((i) => `▪️ ${esc(cut(String(i.name ?? '—'), 90))} — ${Number(i.quantity) || 1} шт`),
      `\n💰 ${uah(c.itemsTotal)}`,
      c.remindedAt && `✉️ Нагадали ${when(c.remindedAt)}`,
    ),
    rows: [...rows, [btn('‹ Кошики', 'cl'), home]],
  }
}

const PERCENTS = [5, 10, 15, 20, 25, 30]
const DAYS = [1, 3, 7, 14, 30]
const inDays = (days: number) => kyivDay(new Date(Date.now() + days * 86_400_000))

const STATE: Record<PromoState, { icon: string; note: string }> = {
  on: { icon: '🟢', note: '' },
  off: { icon: '⚪️', note: '' },
  planned: { icon: '🕒', note: ' · ще не почалась' },
  ended: { icon: '⌛️', note: ' · завершилась' },
  used: { icon: '⌛️', note: ' · ліміт вичерпано' },
}

async function promos(user: BotUser): Promise<Screen> {
  const { items, total } = await getPromotions({ pageSize: SHOWN })
  const write = can(user, 'promotions', true)
  return {
    text: lines(
      `🏷 <b>Акції та промокоди</b>: ${total}`,
      '',
      ...items.map((p) => `${STATE[promoState(p)].icon} ${p.promoCode ? `<code>${esc(p.promoCode)}</code> ` : ''}${esc(cut(p.name, 60))} · −${Number(p.discountValue)}${p.discountType === 'percentage' ? '%' : ' ₴'}${p.endsAt ? ` · до ${when(p.endsAt).slice(0, 5)}` : ''}${STATE[promoState(p)].note}`),
      write && items.length > 0 && '\nКнопка вмикає або вимикає акцію.',
    ),
    rows: [
      ...(write ? chunk(items.map((p) => btn(`${p.isActive ? '🟢' : '⚪️'} ${cut(p.promoCode || p.name, 20)}`, 'mt', p.id, p.isActive ? 0 : 1)), 2) : []),
      [...(write ? [btn('➕ Новий промокод', 'mn')] : []), home],
    ],
  }
}

async function newPromo(_: BotUser, percent?: string): Promise<Screen> {
  if (!percent) {
    return { text: '➕ <b>Новий промокод</b>\n\nЯка знижка?', rows: [...chunk(PERCENTS.map((p) => btn(`−${p}%`, 'mn', p)), 3), [btn('‹ Назад', 'ml')]] }
  }
  return {
    text: `➕ <b>Новий промокод −${esc(percent)}%</b>\n\nСкільки діятиме? Він працюватиме на всі товари.`,
    rows: [...chunk(DAYS.map((d) => btn(d === 1 ? 'До кінця дня' : `${d} дн.`, 'mc', percent, d)), 3), [btn('‹ Назад', 'mn')]],
  }
}

async function createPromo(_: BotUser, rawPercent: string, rawDays: string): Promise<Answer> {
  const percent = Number(rawPercent)
  const days = Number(rawDays)
  if (!PERCENTS.includes(percent) || !DAYS.includes(days)) return { toast: '⚠️ Невідома дія' }
  const code = await generatePromoCode()
  const res = await createPromotion({
    type: 'promocode', name: `Промокод −${percent}%`, discountType: 'percentage', discountValue: percent, promoCode: code,
    targetType: 'all', startsAt: kyivDay(), endsAt: inDays(days - 1),
  })
  return refusal(res) ?? {
    toast: 'Промокод створено',
    next: {
      text: lines(`🎉 <b>Промокод готовий</b>`, '', `<code>${code}</code>`, `Знижка ${percent}% на все до ${inDays(days - 1).split('-').reverse().join('.')} включно.`, '', 'Натисніть на код, щоб скопіювати.'),
      rows: [[btn('‹ Промокоди', 'ml'), home]],
    },
  }
}

const promo = (run: Handler['run']): Handler => ({ need: 'promotions', write: true, run })
const cartWrite = (run: Handler['run']): Handler => ({ need: 'abandoned_carts', write: true, run })

export const MARKETING: Section = {
  buttons: {
    cl: { need: 'abandoned_carts', run: carts },
    c: { need: 'abandoned_carts', run: cart },
    cr: cartWrite(async (user, id) => refusal(await sendCartReminder(idOf(id))) ?? { toast: 'Нагадування надіслано', next: await cart(user, id) }),
    cd: cartWrite(async (_, id) => {
      await dismissAbandonedCarts([idOf(id)])
      return { toast: 'Прибрано', next: await carts() }
    }),
    ml: { need: 'promotions', run: promos },
    mt: promo(async (user, id, on) => refusal(await togglePromotionActive(idOf(id), on === '1')) ?? { toast: on === '1' ? 'Увімкнено' : 'Вимкнено', next: await promos(user) }),
    mn: promo(newPromo),
    mc: promo(createPromo),
  },
}
