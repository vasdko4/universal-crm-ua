'use client'

import { toast as sonner, type ExternalToast } from 'sonner'
import { serverMessage } from '@/lib/i18n/server-messages'
import type { Locale } from '@/lib/i18n/config'

let locale: Locale = 'uk'

/** Called by the admin locale provider, so toasts follow the language switcher. */
export function setToastLocale(next: Locale) {
  locale = next
}

type Show = (message: string | undefined, options?: ExternalToast) => string | number
const inLocale =
  (show: Show): Show =>
  (message, options) =>
    show(message && serverMessage(message, locale), options)

/** Admin toasts: a server answer is shown in the language of the interface. */
export const toast = {
  success: inLocale(sonner.success),
  error: inLocale(sonner.error),
  warning: inLocale(sonner.warning),
  info: inLocale(sonner.info),
  message: inLocale(sonner.message),
}
