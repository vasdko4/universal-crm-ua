import { fail } from '@/lib/api/helpers'
import { localeFromRequest } from '@/lib/i18n/request-locale'
import { serverMessage } from '@/lib/i18n/server-messages'

/** fail() with the message in the language the app asked for (?locale= or x-locale). */
export function failFor(request: { url: string; headers: Headers }, message: string, status = 400) {
  return fail(serverMessage(message, localeFromRequest(request)), status)
}
