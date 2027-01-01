import type { BotUser, Need } from '@/lib/bot/access'
import type { Answer } from '@/lib/bot/ui'

/** What a button does. The router has already checked `need` (and the right to change, for `write`). */
export type Handler = { need: Need; write?: boolean; run: (user: BotUser, ...args: string[]) => Promise<Answer> }
/** What the reply to a question does; the last argument is the text. */
export type Section = { buttons: Record<string, Handler>; inputs?: Record<string, Handler> }

/** Result of a server action: its own words when it refused. */
export const refusal = (res: { success: boolean; error?: string } | undefined) =>
  res?.success === false ? { toast: `⚠️ ${res.error ?? 'Не вдалося'}`, alert: true } : null
