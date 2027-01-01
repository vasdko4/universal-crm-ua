import { isShopOpen } from '@/lib/chat/hours'
import type { PublicChat } from '@/lib/chat/types'
import type { Dictionary } from '@/lib/i18n/dictionaries'
import type { StoreSettingsData } from '@/lib/store-settings-normalize'

/** What the chat window shows, or null when the chat is off. */
export function publicChat(
  settings: Pick<StoreSettingsData, 'chat' | 'contact'> | null,
  locale: string,
  dict: Dictionary,
  now = new Date(),
): PublicChat | null {
  if (!settings?.chat.enabled) return null
  const { chat, contact } = settings
  const ru = locale === 'ru'
  const away = chat.byWorkingHours && !isShopOpen(contact.workingHours, now)
  return {
    greeting: (ru ? chat.greetingRu : chat.greetingUk).trim() || dict.chat.greeting,
    offline: away ? (ru ? chat.offlineRu : chat.offlineUk).trim() || dict.chat.offline : null,
    contactRequired: chat.contactRequired,
  }
}
