import { getStoreSettingsInternal } from '@/lib/store-settings'

/** The storefront offers a letter only when the shop is able to send it. */
export async function stockAlertsOn(): Promise<boolean> {
  const { emailSettings, notifications } = await getStoreSettingsInternal()
  return Boolean(emailSettings.enabled && notifications.stockAlertEnabled)
}
