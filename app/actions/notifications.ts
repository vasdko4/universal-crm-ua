'use server'

import { updateStoreSettings } from '@/app/actions/settings-store'
import { callBot } from '@/lib/bot/api'
import { botStatus, type BotStatus } from '@/lib/chat/telegram'
import { assertPermission, assertWritePermission } from '@/lib/session'
import { sendTelegramMessage } from '@/lib/notifications'
import { getStoreSettingsInternal } from '@/lib/store-settings'
import { isRateLimited } from '@/lib/api/rate-limit'

// Telegram bot token as issued by @BotFather: <bot-id>:<~35-char secret>.
const TELEGRAM_BOT_TOKEN_RE = /^\d+:[A-Za-z0-9_-]{30,}$/
// Chat id: a user id, or a negative group/supergroup id.
const TELEGRAM_CHAT_ID_RE = /^-?\d+$/
// A public channel goes by its name.
const TELEGRAM_CHANNEL_RE = /^@[A-Za-z]\w{3,31}$/

/**
 * Sends a test message to verify the stored Telegram bot token + chat id.
 *
 * Audit #15: the old signature took a caller-supplied token/chatId, so any
 * admin session could use this endpoint as a Telegram relay to an arbitrary
 * bot/chat (spam / phishing from the shop's server IP). The test now uses
 * ONLY the token/chat id saved in settings — save them first, then test.
 * Stored values are format-checked before any outbound call, and the
 * action is capped at 3/min per admin.
 */
export async function sendTestTelegram(): Promise<{ success: boolean; error?: string }> {
  const me = await assertWritePermission('settings')
  if (await isRateLimited('telegram-test', me.id, 3, 60_000)) {
    return { success: false, error: 'Забагато спроб. Спробуйте через хвилину.' }
  }
  const settings = await getStoreSettingsInternal()
  const botToken = (settings.notifications.telegramBotToken ?? '').trim()
  const chatId = (settings.notifications.telegramChatId ?? '').trim()
  if (!botToken || !chatId) {
    return { success: false, error: 'Спочатку підключіть бота й чат для сповіщень' }
  }
  const knownChat = TELEGRAM_CHAT_ID_RE.test(chatId) || TELEGRAM_CHANNEL_RE.test(chatId)
  if (!TELEGRAM_BOT_TOKEN_RE.test(botToken) || !knownChat) {
    return { success: false, error: 'Невірний формат токена бота або Chat ID' }
  }
  const ok = await sendTelegramMessage(
    botToken,
    chatId,
    `✅ Тестовое уведомление от магазина «${settings.storeName}». Telegram настроен правильно!`,
  )
  return ok
    ? { success: true }
    : { success: false, error: 'Не удалось отправить. Проверьте токен и Chat ID (напишите боту /start)' }
}

export type TelegramSetup = {
  bot: BotStatus
  /** Who gets new orders; `name` null = the bot cannot write there. */
  main: { name: string | null; group: boolean } | null
}

async function mainChat(token: string, chatId: string): Promise<TelegramSetup['main']> {
  if (!token || !chatId) return null
  const chat = await callBot<{ type: string; title?: string; username?: string; first_name?: string }>(token, 'getChat', { chat_id: chatId })
  if (!chat.ok) return { name: null, group: chatId.startsWith('-') }
  const { type, title, username, first_name } = chat.result
  return { name: title ?? (username ? `@${username}` : (first_name ?? chatId)), group: type !== 'private' }
}

export async function getTelegramSetup(): Promise<TelegramSetup> {
  await assertPermission('settings')
  const { telegramBotToken, telegramChatId } = (await getStoreSettingsInternal()).notifications
  const [bot, main] = await Promise.all([botStatus(), mainChat(telegramBotToken.trim(), telegramChatId.trim())])
  return { bot, main }
}

/** Saves a new token (none = the saved one) and points the bot at this shop. */
export async function connectTelegramBot(token?: string): Promise<{ success: true; bot: BotStatus } | { success: false; error: string }> {
  const me = await assertWritePermission('settings')
  if (await isRateLimited('telegram-connect', me.id, 10, 60_000)) return { success: false, error: 'Забагато спроб. Спробуйте через хвилину.' }
  const fresh = typeof token === 'string' ? token.trim() : ''
  if (!fresh) return { success: true, bot: await botStatus(true) }
  const check = TELEGRAM_BOT_TOKEN_RE.test(fresh) ? await callBot(fresh, 'getMe') : null
  if (!check?.ok) {
    return { success: false, error: check?.error === 'network' ? 'Telegram зараз не відповідає. Спробуйте ще раз.' : 'Telegram не приймає цей токен. Скопіюйте його з @BotFather повністю.' }
  }
  const { notifications } = await getStoreSettingsInternal()
  const saved = await updateStoreSettings({ notifications: { ...notifications, telegramBotToken: fresh, telegramEnabled: true, telegramChatId: '' } })
  if (!saved.success) return { success: false, error: ('error' in saved && saved.error) || 'Не вдалося зберегти' }
  return { success: true, bot: await botStatus(true, fresh) }
}
