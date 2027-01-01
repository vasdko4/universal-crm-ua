import { timingSafeEqual } from 'node:crypto'
import { fail, ok, readJson } from '@/lib/api/helpers'
import { botToken } from '@/lib/bot/api'
import { webhookSecret } from '@/lib/chat/telegram'
import { handleUpdate, type TelegramUpdate } from '@/lib/chat/webhook'
import { reportError } from '@/lib/server-errors'

export const dynamic = 'force-dynamic'

/** The bot: chat operators and staff (lib/bot). Only Telegram knows the secret (setWebhook). */
export async function POST(req: Request) {
  const token = await botToken()
  const given = Buffer.from(req.headers.get('x-telegram-bot-api-secret-token') ?? '')
  const expected = Buffer.from(token ? webhookSecret(token) : '')
  if (!token || given.length !== expected.length || !timingSafeEqual(given, expected)) return fail('forbidden', 403)
  const update = await readJson<TelegramUpdate>(req)
  if (!update || !Number.isSafeInteger(update.update_id)) return ok(null)
  try {
    await handleUpdate(token, update)
  } catch (e) {
    void reportError('telegram.chat', e)
    // Telegram delivers it again; a saved reply is not repeated.
    return fail('not_saved', 500)
  }
  return ok(null)
}
