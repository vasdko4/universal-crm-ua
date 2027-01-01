import { isDaytime, readAnomalyConfig } from '@/lib/analytics/anomaly'
import { getStoreSettingsInternal } from '@/lib/store-settings'
import { remindCarts } from './carts'
import { reportLowStock } from './low-stock'
import { requestReviews } from './reviews'
import { sendStockAlerts } from './stock-alerts'

export type RemindersResult = { stock: number; carts: number; reviews: number; lowStock: number }

/** Everything the shop sends on its own (cron job `reminders`). One failing part does not stop the others. */
export async function runReminders(now = new Date()): Promise<RemindersResult> {
  const { emailSettings, notifications: n } = await getStoreSettingsInternal()
  const mail = Boolean(emailSettings.enabled)
  // Nobody asked for these to come at night.
  const day = isDaytime(now, readAnomalyConfig())
  const errors: string[] = []
  const part = async (on: boolean, job: () => Promise<number>) => {
    if (!on) return 0
    try {
      return await job()
    } catch (e) {
      errors.push((e as Error).message)
      return 0
    }
  }
  const result = {
    stock: await part(mail && n.stockAlertEnabled, () => sendStockAlerts()),
    carts: await part(mail && day && n.cartReminderEnabled, () => remindCarts(n.cartReminderHours)),
    reviews: await part(mail && day && n.reviewRequestEnabled, () => requestReviews(n.reviewRequestDays)),
    lowStock: await part(
      day && n.lowStockEnabled && n.telegramEnabled && Boolean(n.telegramBotToken && n.telegramChatId),
      () => reportLowStock(n.lowStockThreshold, n.telegramBotToken, n.telegramChatId),
    ),
  }
  if (errors.length > 0) throw new Error([...new Set(errors)].join('; '))
  return result
}
