import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { btn, cut, lines, pager } from '@/lib/bot/ui'
import { DEFAULTS } from '@/lib/store-settings-normalize'
import { liveDatabase } from './helpers/live-db'

const settings = vi.hoisted(() => ({ current: {} as Record<string, unknown> }))
vi.mock('next/cache', () => ({ revalidatePath: () => undefined, revalidateTag: () => undefined, updateTag: () => undefined, unstable_cache: (f: unknown) => f, cacheTag: () => undefined, cacheLife: () => undefined }))
vi.mock('next/headers', () => ({ cookies: async () => ({ get: () => undefined }), headers: async () => new Headers() }))
vi.mock('@/lib/store-settings', async (real) => ({ ...(await real<object>()), getStoreSettingsInternal: async () => settings.current, getStoreSettingsOrNull: async () => settings.current }))
vi.mock('@/lib/seo', async (real) => ({ ...(await real<object>()), getPublicSiteUrl: async () => 'https://shop.test' }))
vi.mock('@/lib/server-errors', () => ({ reportError: async (tag: string, e: Error) => void errors.push(`${tag}: ${e.message}`) }))
const errors = vi.hoisted(() => [] as string[])

const live = await liveDatabase('bot_test')

describe('short texts of the bot', () => {
  it('never leaves half an emoji: Telegram refuses the whole message', () => {
    expect(cut('Дякую😀!!', 7)).toBe('Дякую…')
    expect(cut('Дякую😀!!', 8)).toBe('Дякую😀…')
    expect(cut('Дякую😀', 7)).toBe('Дякую😀')
  })
})

describe.skipIf(!live.available)('staff bot', () => {
  let pool: typeof import('@/lib/db').pool
  let handle: typeof import('@/lib/chat/webhook').handleUpdate
  let notify: typeof import('@/lib/bot/notify')
  let router: typeof import('@/lib/bot/router')
  type Call = { method: string; body: Record<string, any> }
  const calls: Call[] = []
  let refuse: string | null = null
  let next = 500
  let update = 1
  const OWNER = 11
  const MANAGER = 22

  beforeAll(async () => {
    pool = await live.create()
    vi.stubEnv('BETTER_AUTH_SECRET', 'test-secret')
    handle = (await import('@/lib/chat/webhook')).handleUpdate
    notify = await import('@/lib/bot/notify')
    router = await import('@/lib/bot/router')
    vi.stubGlobal('fetch', async (url: string, init: { body: string }) => {
      const method = String(url).split('/').pop()!
      calls.push({ method, body: JSON.parse(init.body) })
      if (refuse === method) return Response.json({ ok: false, description: 'Bad Request: there is no text in the message to edit' })
      return Response.json({ ok: true, result: method === 'sendMessage' ? { message_id: next++ } : true })
    })
    await pool.query(`INSERT INTO roles (code, name, permissions) VALUES ('boss', 'Власник', '["*"]'), ('seller', 'Продавець', '["orders","chat:read"]')`)
    await pool.query(`INSERT INTO "user" (id, name, email, role) VALUES ('own', 'Власник <b>', 'o@shop.test', 'boss'), ('man', 'Ігор', 'm@shop.test', 'seller')`)
    await pool.query(`INSERT INTO products (id, name_uk, slug, price, quantity, is_visible) VALUES (1, 'Чайник <синій>', 'kettle', 500, 2, true)`)
  }, 30_000)
  afterAll(async () => {
    vi.unstubAllGlobals()
    await live.drop()
  })
  beforeEach(async () => {
    settings.current = { ...DEFAULTS, notifications: { ...DEFAULTS.notifications, telegramBotToken: '1:t', telegramEnabled: true, telegramChatId: '' } }
    await pool.query('TRUNCATE chat_threads, chat_messages, chat_operators, chat_telegram_messages, orders, order_items, order_history, product_reviews, product_questions RESTART IDENTITY CASCADE')
    await pool.query(`UPDATE "user" SET is_active = true, two_factor_enabled = false`)
    await pool.query(`INSERT INTO chat_operators (name, user_id, telegram_chat_id, report_on) VALUES ('x', 'own', $1, CURRENT_DATE + 2), ('y', 'man', $2, CURRENT_DATE + 2)`, [OWNER, MANAGER])
    await pool.query(
      `INSERT INTO orders (id, order_number, status, customer_name, customer_phone, total, items_total, payment_method, payment_status, delivery_method)
       VALUES (7, 'A-7', 'new', 'Олена <i>', '+380501112233', 1000, 1000, 'cod', 'unpaid', 'nova_poshta')`,
    )
    await pool.query(`INSERT INTO order_items (order_id, product_id, name, price, quantity, total) VALUES (7, 1, 'Чайник', 500, 2, 1000)`)
    calls.length = 0
    errors.length = 0
    refuse = null
  })

  const say = (chat: number, text: string, replyTo?: number, type = 'private') =>
    handle('1:t', { update_id: update++, message: { message_id: next++, chat: { id: chat, type }, from: { username: 'u' }, text, reply_to_message: replyTo ? { message_id: replyTo } : undefined } })
  const press = (chat: number, data: string, type = 'private') =>
    handle('1:t', { update_id: update++, callback_query: { id: 'c', data, message: { message_id: 400, chat: { id: chat, type } } } })
  const of = (method: string) => calls.filter((c) => c.method === method).map((c) => c.body)
  const toast = () => of('answerCallbackQuery').at(-1)?.text
  const screen = () => of('editMessageText').at(-1) ?? of('sendMessage').at(-1)!
  const data = (body: Record<string, any>) => body.reply_markup.inline_keyboard.flat().map((b: any) => b.callback_data ?? b.url) as string[]
  const one = async (sql: string) => (await pool.query(sql)).rows[0]
  /** Presses a button that asks something and returns the id of the question. */
  const ask = async (chat: number, button: string) => {
    await press(chat, button)
    expect(of('sendMessage').at(-1)!.reply_markup.force_reply).toBe(true)
    return next - 1
  }

  it('shows each person the menu of their rights', async () => {
    await say(OWNER, '/menu')
    expect(data(screen())).toEqual(expect.arrayContaining(['ol', 'pl', 'st', 'ml', 'sy', 'gs']))
    expect(screen().text).toContain('Власник &lt;b&gt;')
    expect(screen().text).toContain('Нових замовлень: 1')
    await say(MANAGER, '☰ Меню')
    expect(data(screen())).toEqual(['ol', 'oa', 'tl', 'gs'])
    expect(of('setMyCommands')[0].scope).toEqual({ type: 'chat', chat_id: '11' })
    expect(errors).toEqual([])
  })

  it('opens every screen without an error', async () => {
    await pool.query(`INSERT INTO product_reviews (product_id, author_name, rating, body) VALUES (1, 'А', 5, 'Добре')`)
    await pool.query(`INSERT INTO product_questions (product_id, author_name, question) VALUES (1, 'Б', 'Є?')`)
    for (const name of ['home', 'ol', 'ol:all:1', 'ol:new:99', 'oa', 'oa:notStarted', 'o:7', 'o:999', 'o:x', 'cf:+380501112233', 'pl', 'p:1', 'p:5', 'rv', 'qv', 'st', 'st:7', 'st:30', 'cl', 'c:1', 'ml', 'mn', 'mn:10', 'sy', 'se', 'cu', 'tl', 't:1', 'gs', 'gr', 'gq', 'gf', 'gc', 'gx', 'oc:7', 'op:7', 'ot:7', 'qd:1']) {
      calls.length = 0
      await press(OWNER, name)
      expect(errors, name).toEqual([])
      expect(toast(), name).toBeUndefined()
      const body = screen()
      expect(body.text.length, name).toBeLessThan(4097)
      expect(data(body).every((d) => d.startsWith('https://') || (Buffer.byteLength(d) <= 64 && router.BUTTONS.has(d.replace(/^n:/, '').split(':')[0]))), name).toBe(true)
    }
    await press(OWNER, 'nope:1')
    expect(toast()).toContain('застаріла')
  })

  it('changes an order as that person and writes it to the history', async () => {
    await press(OWNER, 'os:7:accepted')
    expect(await one(`SELECT status FROM orders WHERE id = 7`)).toEqual({ status: 'accepted' })
    expect((await pool.query(`SELECT actor FROM order_history`)).rows).toContainEqual({ actor: 'Власник <b>' })
    expect(screen().text).toContain('Олена &lt;i&gt;')
    await press(OWNER, 'os:7:new')
    expect(toast()).toContain('⚠️')
    await press(OWNER, 'opy:7')
    expect(await one(`SELECT payment_status FROM orders WHERE id = 7`)).toEqual({ payment_status: 'paid' })
    const question = await ask(OWNER, 'om:7')
    await say(OWNER, 'передзвонити', question)
    expect(await one(`SELECT message, actor FROM order_history WHERE type = 'note'`)).toEqual({ message: 'передзвонити', actor: 'Власник <b>' })
  })

  it('refuses what the person may not do, whatever button they send', async () => {
    for (const button of ['p:1', 'ps:1', 'pv:1:0', 'st', 'sy', 'se', 'mc:30:30', 'gcy', 'rv', 'ta:1', 'cu', 'ts:1:0', 'tc:1']) {
      await press(MANAGER, button)
      expect(toast(), button).toContain('Немає прав')
    }
    expect(of('editMessageText')).toEqual([])
    expect(await one(`SELECT is_visible FROM products WHERE id = 1`)).toEqual({ is_visible: true })
    expect(errors).toEqual([])
  })

  it('stops at once when the account is switched off or must set up two steps', async () => {
    await pool.query(`UPDATE "user" SET is_active = false WHERE id = 'own'`)
    await press(OWNER, 'os:7:accepted')
    await say(OWNER, '/menu')
    expect(calls.map((c) => c.method)).toEqual(['answerCallbackQuery'])
    expect(toast()).toBe('Немає доступу')
    expect(await one(`SELECT status FROM orders WHERE id = 7`)).toEqual({ status: 'new' })
  })

  it('ignores strangers and groups', async () => {
    await say(99, '/menu')
    await say(OWNER, '/menu', undefined, 'group')
    await press(OWNER, 'home', 'group')
    expect(calls.map((c) => c.method)).toEqual(['answerCallbackQuery'])
  })

  it('sets the stock and the price by a reply, once and only for a number', async () => {
    const question = await ask(OWNER, 'ps:1')
    await say(OWNER, '15', question)
    expect(await one(`SELECT quantity FROM products WHERE id = 1`)).toEqual({ quantity: 15 })
    await say(OWNER, '99', question)
    expect(await one(`SELECT quantity FROM products WHERE id = 1`)).toEqual({ quantity: 15 })
    await say(OWNER, '0', await ask(OWNER, 'pp:1'))
    await say(OWNER, 'дорого', await ask(OWNER, 'pp:1'))
    expect(Number((await one(`SELECT price FROM products WHERE id = 1`)).price)).toBe(500)
    await say(OWNER, '549,90', await ask(OWNER, 'pp:1'))
    expect(Number((await one(`SELECT price FROM products WHERE id = 1`)).price)).toBe(549.9)
  })

  it('finds orders and products by plain text', async () => {
    await say(OWNER, 'чайник')
    expect(data(screen())).toContain('p:1')
    await say(OWNER, '№A-7')
    expect(data(screen())).toContain('o:7')
    await say(MANAGER, 'чайник')
    expect(data(screen())).not.toContain('p:1')
  })

  it('answers a visitor from the open conversation, but not through a screen that shows something else', async () => {
    await pool.query(`INSERT INTO chat_threads (id, token_hash) VALUES (1, 'h')`)
    await pool.query(`INSERT INTO chat_messages (thread_id, author, body) VALUES (1, 'visitor', 'Привіт')`)
    await press(OWNER, 't:1')
    expect(screen().text).toContain('Привіт')
    await say(OWNER, 'Вітаю', 400)
    await say(OWNER, 'Ще', await ask(OWNER, 'ta:1'))
    await press(OWNER, 'ts:1:1')
    const bodies = async () => (await pool.query(`SELECT body FROM chat_messages WHERE author = 'staff' ORDER BY id`)).rows.map((r) => r.body)
    expect(await bodies()).toEqual(['Вітаю', 'Ще', 'Так, товар є в наявності.'])
    await press(OWNER, 'home')
    await say(OWNER, 'чайник', 400)
    expect(await bodies()).toHaveLength(3)
    await press(OWNER, 'tc:1')
    expect(toast()).toBe('Діалог завершено')
  })

  it('makes a promo code', async () => {
    await press(OWNER, 'mc:15:7')
    const { promo_code: code, discount_value: value } = await one(`SELECT promo_code, discount_value FROM promotions ORDER BY id DESC LIMIT 1`)
    expect(Number(value)).toBe(15)
    expect(screen().text).toContain(code)
    const count = async () => (await one(`SELECT COUNT(*)::int AS n FROM promotions`)).n
    const before = await count()
    await press(OWNER, 'mc:99:7')
    expect(await count()).toBe(before)
  })

  it('links a Telegram by a fresh code once', async () => {
    await pool.query(`DELETE FROM chat_operators`)
    await pool.query(`INSERT INTO chat_operators (name, user_id, link_code, link_until) VALUES ('x', 'own', 'good', NOW() + INTERVAL '5 minutes'), ('y', 'man', 'old', NOW() - INTERVAL '1 minute')`)
    await say(33, '/start old')
    expect(of('sendMessage').at(-1)!.text).toContain('недійсне')
    await say(33, '/start good')
    expect(of('sendMessage').at(-1)!.reply_markup.keyboard.flat()).toContainEqual({ text: '☰ Меню' })
    await say(44, '/start good')
    expect(of('sendMessage').at(-1)!.text).toContain('недійсне')
    await vi.waitFor(async () => expect((await pool.query(`SELECT 1 FROM admin_logs WHERE details LIKE '%Telegram @u%'`)).rowCount).toBe(1))
  })

  it('makes a chat the main one by a link, in private and in a group', async () => {
    const main = async () => (await one(`SELECT notifications->>'telegramChatId' AS id, notifications->>'telegramEnabled' AS on FROM store_settings`)) as { id: string; on: string } | undefined
    const give = (user: string, code: string) =>
      pool.query(`UPDATE chat_operators SET link_code = $2, link_until = NOW() + INTERVAL '5 minutes' WHERE user_id = $1`, [user, code])
    await give('own', 'main-abc')
    await say(33, '/start main-abc')
    expect(await main()).toEqual({ id: '33', on: 'true' })
    expect(of('sendMessage').at(-1)!.text).toContain('нові замовлення')
    expect((await one(`SELECT telegram_chat_id AS id FROM chat_operators WHERE user_id = 'own'`)).id).toBe('33')

    await give('own', 'group-abc')
    await say(33, '/start group-abc')
    expect(of('sendMessage').at(-1)!.text).toContain('для групи')
    await say(-500, 'привіт', undefined, 'group')
    await say(-500, '/start main-abc', undefined, 'group')
    expect((await main())?.id).toBe('33')
    await say(-500, '/start@shop_bot group-abc', undefined, 'supergroup')
    expect((await main())?.id).toBe('-500')
    // Members of the group get no rights, and the code is spent.
    expect((await pool.query(`SELECT 1 FROM chat_operators WHERE telegram_chat_id = '-500'`)).rowCount).toBe(0)
    await say(-600, '/start group-abc', undefined, 'group')
    expect((await main())?.id).toBe('-500')

    // The seller may not change the settings, even with such a code.
    await give('man', 'main-man')
    await say(44, '/start main-man')
    await give('man', 'group-man')
    await say(-700, '/start group-man', undefined, 'group')
    expect((await main())?.id).toBe('-500')
    expect(of('sendMessage').at(-1)).toMatchObject({ chat_id: '-700', text: expect.stringContaining('недійсне') })

    await handle('1:t', { update_id: update++, message: { message_id: next++, chat: { id: -500, type: 'group' }, migrate_to_chat_id: -100500 } })
    expect((await main())?.id).toBe('-100500')
  })

  it('tells about a new order everybody who wants it, without doubling the main chat', async () => {
    await pool.query(`UPDATE chat_operators SET prefs = '{"quiet":[0,23]}' WHERE user_id = 'man'`)
    await notify.announceOrder(7, 'замовлення', 'new', String(OWNER))
    expect(of('sendMessage').map((b) => b.chat_id)).toEqual(['22'])
    expect(data(of('sendMessage')[0])).toEqual(['n:os:7:accepted', 'n:o:7'])
    await pool.query(`UPDATE chat_operators SET prefs = '{"mute":["orders"]}'`)
    await notify.announceOrder(7, 'замовлення', 'new')
    expect(of('sendMessage')).toHaveLength(1)
    expect((await notify.mainChatExtras(String(OWNER), 7, 'new')).muted).toBe(true)
    expect(await notify.mainChatExtras('-100500', 7, 'new')).toEqual({ muted: false, fields: {} })
    // The seller may not see reviews.
    await pool.query(`UPDATE chat_operators SET prefs = '{}'`)
    await notify.announceFeedback('review', 1, 'А', 'x', 4)
    expect(of('sendMessage').map((b) => b.chat_id)).toEqual(['22', '11'])
  })

  it('sends a new message when the old one cannot be changed', async () => {
    refuse = 'editMessageText'
    await press(OWNER, 'o:7')
    expect(of('sendMessage').at(-1)!.text).toContain('A-7')
    calls.length = 0
    await press(OWNER, 'n:o:7')
    expect(of('editMessageText')).toEqual([])
  })

  it('sends the summary once a day after the chosen hour', async () => {
    await pool.query(`UPDATE chat_operators SET report_on = NULL`)
    expect(await notify.sendReports(new Date('2027-01-04T17:59:00Z'))).toBe(0)
    expect(await notify.sendReports(new Date('2027-01-04T18:01:00Z'))).toBe(2)
    expect(await notify.sendReports(new Date('2027-01-04T18:16:00Z'))).toBe(0)
    const [first, second] = of('sendMessage').map((b) => b.text)
    expect(first).toContain('Відвідувачів')
    expect(second).not.toContain('₴')
    await press(OWNER, 'grs:off')
    expect(await notify.sendReports(new Date('2027-01-05T18:01:00Z'))).toBe(1)
  })
})

// After the live part: these modules load lib/db, which must first get the throwaway database.
describe('small rules of the bot', () => {
  it('reads preferences of any shape', async () => {
    const { readPrefs } = await import('@/lib/bot/access')
    expect(readPrefs(null)).toMatchObject({ mute: [], report: 20, quiet: null })
    expect(readPrefs({ mute: ['orders', 'x'], report: null, quiet: [22, 99], quick: ['a', 1] })).toEqual({ mute: ['orders'], report: null, quiet: null, quick: ['a'] })
  })
  it('knows the quiet hours over midnight', async () => {
    const { isQuiet, readPrefs } = await import('@/lib/bot/access')
    const p = readPrefs({ quiet: [22, 8] })
    expect(isQuiet(p, new Date('2027-01-04T21:00:00Z'))).toBe(true)
    expect(isQuiet(p, new Date('2027-01-04T05:59:00Z'))).toBe(true)
    expect(isQuiet(p, new Date('2027-01-04T06:00:00Z'))).toBe(false)
    expect(isQuiet(readPrefs({ quiet: [0, 8] }), new Date('2027-01-04T12:00:00Z'))).toBe(false)
  })
  it('takes only plain numbers', async () => {
    const { numberOf } = await import('@/lib/bot/products')
    expect(['1 250,50', '10 шт', '99 грн.', '-5', '1e5', '12.345', 'abc', ''].map(numberOf)).toEqual([1250.5, 10, 99, NaN, NaN, NaN, NaN, NaN])
  })
  it('compares days and keeps the limits of Telegram', async () => {
    const { change } = await import('@/lib/bot/stats')
    expect([change(3, 2), change(1, 2), change(5, 0), change(2, 2)]).toEqual([' (▲ 50%)', ' (▼ 50%)', '', ''])
    expect((btn('x'.repeat(99), 'a'.repeat(99)) as { data: string }).data).toHaveLength(64)
    expect(lines('<b>a</b>', false, 'b'.repeat(5000))).toBe('<b>a</b>')
    expect(pager(1, 1, 'x')).toEqual([])
  })
})
