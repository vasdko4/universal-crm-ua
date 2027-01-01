import { isQuiet, type BotUser } from '@/lib/bot/access'
import { keyboard, type Screen } from '@/lib/bot/ui'
import { reportError } from '@/lib/server-errors'
import { getStoreSettingsInternal } from '@/lib/store-settings'

export async function botToken(): Promise<string> {
  return (await getStoreSettingsInternal()).notifications.telegramBotToken.trim()
}

/** `error` is Telegram's own words, or 'network'. */
export async function callBot<T>(token: string, method: string, body: object = {}): Promise<{ ok: true; result: T } | { ok: false; error: string }> {
  // The token may come from a form: it must stay one segment of the path.
  const [id, secret = ''] = token.split(':')
  try {
    const res = await fetch(`https://api.telegram.org/bot${encodeURIComponent(id)}:${encodeURIComponent(secret)}/${method}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(10_000),
    })
    const data = (await res.json()) as { ok: boolean; result: T; description?: string }
    return data.ok ? { ok: true, result: data.result } : { ok: false, error: data.description ?? String(res.status) }
  } catch {
    return { ok: false, error: 'network' }
  }
}

/** News the person did not ask for: without a sound in their quiet hours. The id of the message, or null. */
export async function sendTo(token: string, user: BotUser, { text, rows }: Screen): Promise<number | null> {
  const res = await callBot<{ message_id: number }>(token, 'sendMessage', {
    chat_id: user.chatId,
    text,
    parse_mode: 'HTML',
    link_preview_options: { is_disabled: true },
    disable_notification: isQuiet(user.prefs),
    reply_markup: rows && keyboard(rows),
  })
  if (res.ok) return res.result.message_id
  void reportError('telegram.bot', new Error(res.error))
  return null
}
