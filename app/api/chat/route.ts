import { cookies } from 'next/headers'
import { secureCookies } from '@/lib/secure-cookies'
import { csrfCheck } from '@/lib/api/csrf'
import { fail, ok, readJson } from '@/lib/api/helpers'
import { clientIp, isRateLimited, isRateLimitedHot } from '@/lib/api/rate-limit'
import { addVisitorMessage, createThread, findThread, markVisitorSeen, messagesOf } from '@/lib/chat/store'
import { announceVisitor } from '@/lib/chat/telegram'
import { MAX_CHAT_TEXT } from '@/lib/chat/types'
import { keepAlive } from '@/lib/keep-alive'
import { reportError } from '@/lib/server-errors'
import { getShopUser } from '@/lib/session'
import { getStoreSettingsInternal } from '@/lib/store-settings'

export const dynamic = 'force-dynamic'

const COOKIE = 'chat_token'

async function currentThread() {
  const token = (await cookies()).get(COOKIE)?.value
  return token && token.length <= 64 ? findThread(token) : null
}

const field = (value: unknown, max: number) => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) || null : null)

/** One person's letters: a CDN told to "cache everything" must not keep them. */
function fresh(data: unknown) {
  const res = ok(data)
  res.headers.set('Cache-Control', 'private, no-store')
  return res
}

/** New messages of this visitor's conversation; the window asks every few seconds. */
export async function GET(req: Request) {
  if (await isRateLimitedHot('chat-read', clientIp(req), 240)) return fail('rate_limited', 429)
  const thread = await currentThread()
  // Not an empty list: the window must ask for the name and the contact again.
  if (!thread) return fresh(null)
  const after = Number(new URL(req.url).searchParams.get('after'))
  await markVisitorSeen(thread.id)
  return fresh(await messagesOf(thread.id, Number.isInteger(after) && after > 0 && after <= 2147483647 ? after : 0))
}

export async function POST(req: Request) {
  const csrf = csrfCheck(req)
  if (csrf) return csrf
  const { chat } = await getStoreSettingsInternal()
  if (!chat.enabled) return fail('disabled', 404)
  const ip = clientIp(req)
  if (await isRateLimited('chat-send', ip, 12, 60_000)) return fail('rate_limited', 429)

  const input = await readJson<Record<string, unknown>>(req, 16 * 1024)
  const text = typeof input?.text === 'string' ? input.text.trim() : ''
  if (!input || !text || text.length > MAX_CHAT_TEXT) return fail('bad_text', 400)
  const page = typeof input.page === 'string' && input.page.startsWith('/') ? input.page.slice(0, 300) : null

  const existing = await currentThread()
  let threadId = existing?.id
  if (!threadId) {
    if (await isRateLimited('chat-new', ip, 6, 3_600_000)) return fail('rate_limited', 429)
    const user = await getShopUser()
    const contact = field(input.contact, 120) ?? user?.email ?? null
    if (chat.contactRequired && !contact) return fail('no_contact', 400)
    const created = await createThread({
      name: field(input.name, 80) ?? user?.name?.slice(0, 80) ?? null,
      contact,
      locale: input.locale === 'ru' ? 'ru' : 'uk',
      page,
    })
    threadId = created.id
    ;(await cookies()).set(COOKIE, created.token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: secureCookies(),
      path: '/api/chat',
      maxAge: 60 * 60 * 24 * 90,
    })
  }
  const message = await addVisitorMessage(threadId, text, page)
  void keepAlive(announceVisitor(threadId, text, !existing).catch((e) => void reportError('telegram.chat', e)))
  return ok(message)
}
