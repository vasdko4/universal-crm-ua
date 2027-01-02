import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { isShopOpen } from '@/lib/chat/hours'
import { publicChat } from '@/lib/chat/public'
import { getDictionary } from '@/lib/i18n/dictionaries'
import { DEFAULTS } from '@/lib/store-settings-normalize'
import { liveDatabase } from './helpers/live-db'

const jar = vi.hoisted(() => new Map<string, string>())
const settings = vi.hoisted(() => ({ chat: { enabled: true, contactRequired: false }, notifications: { telegramBotToken: '1:token' } }))
const limited = vi.hoisted(() => ({ on: false }))
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (n: string) => (jar.has(n) ? { value: jar.get(n) } : undefined),
    set: (n: string, v: string) => void jar.set(n, v),
  }),
}))
vi.mock('@/lib/store-settings', () => ({ getStoreSettingsInternal: async () => settings }))
vi.mock('@/lib/seo', () => ({ getPublicSiteUrl: async () => 'https://shop.test' }))
vi.mock('@/lib/session', () => ({ getShopUser: async () => null, loadStaff: async () => null, mustEnrollTwoFactor: async () => false }))
vi.mock('@/lib/server-errors', () => ({ reportError: async () => undefined }))
vi.mock('@/lib/api/rate-limit', () => ({ clientIp: () => '1', isRateLimited: async () => limited.on, isRateLimitedHot: async () => false }))

const live = await liveDatabase('chat_test')

describe('shop hours', () => {
  const day = (open: string, close: string, closed = false) => ({ open, close, closed })
  const hours = { mon: day('09:00', '18:00'), tue: day('20:00', '02:00'), wed: day('09:00', '18:00', true), thu: day('', ''), fri: day('09:00', '18:00'), sat: day('09:00', '18:00'), sun: day('09:00', '18:00') }
  // 2027-01-04 is a Monday; Kyiv is UTC+2 in winter.
  it.each([
    ['2027-01-04T07:00:00Z', true],
    ['2027-01-04T06:59:00Z', false],
    ['2027-01-04T16:00:00Z', false],
    ['2027-01-05T21:30:00Z', true],
    ['2027-01-05T23:30:00Z', true],
    ['2027-01-06T00:30:00Z', false],
    ['2027-01-06T10:00:00Z', false],
    ['2027-01-07T10:00:00Z', false],
  ])('%s → %s', (at, open) => expect(isShopOpen(hours, new Date(at))).toBe(open))

  it('gives the window its texts only when the chat is on', () => {
    const s = { contact: { ...DEFAULTS.contact, workingHours: hours }, chat: { ...DEFAULTS.chat, enabled: true, greetingUk: ' Привіт ' } }
    expect(publicChat(DEFAULTS, 'uk', getDictionary('uk'))).toBeNull()
    expect(publicChat(s, 'uk', getDictionary('uk'), new Date('2027-01-04T08:00:00Z'))).toEqual({ greeting: 'Привіт', offline: null, contactRequired: false })
    const away = publicChat(s, 'ru', getDictionary('ru'), new Date('2027-01-04T20:00:00Z'))
    expect(away?.offline).toBe(getDictionary('ru').chat.offline)
    expect(away?.greeting).toBe(getDictionary('ru').chat.greeting)
  })
})

describe.skipIf(!live.available)('live chat', () => {
  let pool: typeof import('@/lib/db').pool
  let site: typeof import('@/app/api/chat/route')
  let bot: typeof import('@/app/api/telegram/chat/route')
  let tg: typeof import('@/lib/chat/telegram')
  let store: typeof import('@/lib/chat/store')
  const calls: { method: string; body: Record<string, unknown> }[] = []
  let answers: Record<string, unknown> = {}
  let nextMessage = 100
  let update = 1

  beforeAll(async () => {
    pool = await live.create()
    vi.stubEnv('BETTER_AUTH_SECRET', 'test-secret')
    site = await import('@/app/api/chat/route')
    bot = await import('@/app/api/telegram/chat/route')
    tg = await import('@/lib/chat/telegram')
    store = await import('@/lib/chat/store')
    vi.stubGlobal('fetch', async (url: string, init: { body: string }) => {
      const method = String(url).split('/').pop()!
      calls.push({ method, body: JSON.parse(init.body) })
      const result = answers[method] ?? (method === 'sendMessage' ? { message_id: nextMessage++ } : true)
      return Response.json({ ok: true, result })
    })
  }, 30_000)
  afterAll(async () => {
    vi.unstubAllGlobals()
    await live.drop()
  })
  beforeEach(async () => {
    await pool.query('TRUNCATE chat_threads, chat_messages, chat_operators, chat_telegram_messages CASCADE')
    jar.clear()
    calls.length = 0
    answers = {}
    limited.on = false
    settings.chat = { enabled: true, contactRequired: false }
  })

  const post = async (body: object) => {
    const res = await site.POST(new Request('https://shop.test/api/chat', { method: 'POST', body: JSON.stringify(body) }))
    return { status: res.status, body: await res.json() }
  }
  const read = async (after = 0) => (await (await site.GET(new Request(`https://shop.test/api/chat?after=${after}`))).json()).data as { id: number; body: string; staffName: string }[]
  const hook = async (body: object, secret = tg.webhookSecret('1:token')) =>
    (await bot.POST(new Request('https://shop.test/x', { method: 'POST', headers: { 'x-telegram-bot-api-secret-token': secret }, body: JSON.stringify({ update_id: update++, ...body }) }))).status
  const message = (chat: number, text: string, replyTo?: number, type = 'private') => ({
    message: { message_id: nextMessage++, chat: { id: chat, type }, from: { username: 'olena' }, text, reply_to_message: replyTo ? { message_id: replyTo } : undefined },
  })
  const operator = async (name: string, chatId: number | null, code: string | null = null) =>
    (await pool.query(`INSERT INTO chat_operators (name, telegram_chat_id, link_code) VALUES ($1, $2, $3) RETURNING id`, [name, chatId, code])).rows[0].id as number
  const sentTo = (chat: number) => calls.filter((c) => c.method === 'sendMessage' && c.body.chat_id === String(chat))
  const settled = (chat: number, n = 1) =>
    vi.waitFor(async () => {
      const { rows } = await pool.query(`SELECT message_id FROM chat_telegram_messages WHERE telegram_chat_id = $1 ORDER BY message_id`, [chat])
      expect(rows.length).toBeGreaterThanOrEqual(n)
      return Number(rows.at(-1).message_id)
    })

  it('carries a question to Telegram and the reply back to the same visitor', async () => {
    await operator('Олена', 11)
    await operator('Ігор', 22)
    expect((await post({ text: 'Є <b>синій</b>?', name: 'Іра', contact: '+380', page: '/product/x' })).status).toBe(200)
    const copy = await settled(11)
    await settled(22)
    expect(sentTo(11)[0].body.text).toContain('Є &lt;b&gt;синій&lt;/b&gt;?')
    expect(sentTo(11)[0].body.text).toContain('https://shop.test/product/x')

    expect(await hook(message(11, 'Так, є', copy))).toBe(200)
    const got = await read()
    expect(got.map((m) => [m.staffName, m.body])).toEqual([[null, 'Є <b>синій</b>?'], ['Олена', 'Так, є']])
    expect(await read(got[1].id)).toEqual([])
    // The colleague sees the answer, its author does not get a copy.
    expect(sentTo(22).some((c) => String(c.body.text).includes('Так, є'))).toBe(true)
    expect(sentTo(11).some((c) => String(c.body.text).includes('Так, є'))).toBe(false)
  })

  it('shows nobody else’s conversation', async () => {
    await post({ text: 'моє' })
    // No conversation is not an empty one: the window then asks for the contact again.
    jar.set('chat_token', 'guess')
    expect(await read()).toBeNull()
    jar.clear()
    expect(await read()).toBeNull()
    expect((await site.GET(new Request('https://shop.test/api/chat'))).headers.get('cache-control')).toBe('private, no-store')
  })

  it('does not repeat a reply that Telegram delivers twice', async () => {
    await operator('Олена', 11)
    await post({ text: 'привіт' })
    const copy = await settled(11)
    const body = { ...message(11, 'так', copy), update_id: 777_000 }
    await hook(body)
    await hook(body)
    expect((await read()).length).toBe(2)
  })

  it('takes replies only from linked, active operators in a private chat', async () => {
    const id = await operator('Олена', 11)
    await post({ text: 'привіт' })
    const copy = await settled(11)
    expect(await hook(message(11, 'x', copy), 'wrong')).toBe(403)
    await hook(message(99, 'чужий', copy))
    await hook(message(11, 'група', copy, 'group'))
    await hook(message(11, 'без відповіді'))
    await pool.query(`UPDATE chat_operators SET is_active = false WHERE id = $1`, [id])
    await hook(message(11, 'вимкнений', copy))
    expect((await read()).length).toBe(1)
    expect(sentTo(99)).toEqual([])
  })

  it('links an operator by a code that works once', async () => {
    await operator('Олена', null, 'code-1')
    await hook(message(11, '/start code-1'))
    await hook(message(22, '/start code-1'))
    await hook(message(33, '/start'))
    const { rows } = await pool.query('SELECT telegram_chat_id, telegram_name, link_code FROM chat_operators')
    expect(rows).toEqual([{ telegram_chat_id: '11', telegram_name: '@olena', link_code: null }])
    expect(sentTo(33)).toEqual([])
  })

  it('closes from the button, and a new question opens the conversation again', async () => {
    await operator('Олена', 11)
    await post({ text: 'привіт' })
    await settled(11)
    const [{ id }] = await store.listThreads()
    const press = (chat: number) => hook({ callback_query: { id: 'q', data: `close:${id}`, message: { message_id: 1, chat: { id: chat, type: 'private' } } } })
    await press(99)
    expect((await store.listThreads())[0].closed).toBe(false)
    await press(11)
    expect((await store.listThreads())[0].closed).toBe(true)
    await post({ text: 'ще питання' })
    expect(await store.listThreads()).toMatchObject([{ closed: false, unread: 2, last: 'ще питання' }])
    await store.markStaffRead(id)
    expect(await store.countUnread()).toBe(0)
  })

  it('refuses bad input, a missing contact, floods and a chat that is off', async () => {
    expect((await post({ text: '  ' })).status).toBe(400)
    expect((await post({ text: 'x'.repeat(2001) })).status).toBe(400)
    settings.chat.contactRequired = true
    expect((await post({ text: 'привіт' })).body.error).toBe('no_contact')
    limited.on = true
    expect((await post({ text: 'привіт', contact: 'a' })).status).toBe(429)
    settings.chat.enabled = false
    expect((await post({ text: 'привіт' })).status).toBe(404)
    expect((await pool.query('SELECT 1 FROM chat_threads')).rowCount).toBe(0)
  })

  it('connects the bot, but never takes it away from another program', async () => {
    answers = { getMe: { username: 'shop_bot' }, getWebhookInfo: { url: 'https://n8n.example/hook', pending_update_count: 0 } }
    expect(await tg.botStatus(true)).toEqual({ state: 'foreign', username: 'shop_bot', foreignHost: 'n8n.example' })
    expect(calls.some((c) => c.method === 'setWebhook')).toBe(false)
    answers.getWebhookInfo = { url: '', pending_update_count: 0 }
    expect((await tg.botStatus()).state).toBe('off')
    expect((await tg.botStatus(true)).state).toBe('on')
    expect(calls.find((c) => c.method === 'setWebhook')?.body).toMatchObject({ url: 'https://shop.test/api/telegram/chat', secret_token: tg.webhookSecret('1:token') })
  })
})
