import { isRateLimited } from '@/lib/api/rate-limit'
import { keepAlive } from '@/lib/keep-alive'
import { getSecuritySettings } from '@/lib/security/ip-bans'
import { getStoreSettingsInternal } from '@/lib/store-settings'
import type { NotificationSettings } from '@/lib/store-settings-normalize'

const HOUR_MS = 3_600_000

type Text = { uk: string; ru: string }

const escapeHtml = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

async function deliver(to: NotificationSettings, message: string, subject: string): Promise<void> {
  if (to.telegramEnabled && to.telegramBotToken && to.telegramChatId) {
    const { sendTelegramMessage } = await import('@/lib/notifications')
    if (await sendTelegramMessage(to.telegramBotToken, to.telegramChatId, `🛡 ${escapeHtml(message)}`)) return
  }
  // No Telegram, or it did not take the message: the owner's mailbox.
  if (!to.adminEmail) return
  const { sendMail } = await import('@/lib/mailer')
  await sendMail({ to: to.adminEmail, subject, text: message, html: `<p>${escapeHtml(message).replace(/\n/g, '<br>')}</p>` })
}

/**
 * Tells the owner about something that looks like a break-in: Telegram, or
 * the admin e-mail when Telegram is off. The same `key` is sent once per
 * `cooldownMs`. `via` replaces the current channel: when somebody switches
 * the channel itself, the old one has to hear of it. `force` is for the
 * message that these alerts were switched off. Never throws.
 */
export function securityAlert(
  key: string,
  text: string | Text,
  { cooldownMs = HOUR_MS, via, force = false }: { cooldownMs?: number; via?: NotificationSettings; force?: boolean } = {},
): Promise<void> {
  return keepAlive(
    (async () => {
      try {
        if (!force && !(await getSecuritySettings()).alertsEnabled) return
        if (await isRateLimited('sec-alert', key.slice(0, 150), 1, cooldownMs)) return
        const settings = await getStoreSettingsInternal()
        const locale = settings.defaultLocale === 'ru' ? 'ru' : 'uk'
        const body = typeof text === 'string' ? text : text[locale]
        const title = { uk: 'Безпека магазину', ru: 'Безопасность магазина' }[locale]
        await deliver(via ?? settings.notifications, `${title}\n${body}`, title)
      } catch (e) {
        console.error('[security-alert] failed:', (e as Error).message)
      }
    })(),
  )
}
