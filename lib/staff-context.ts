import { AsyncLocalStorage } from 'node:async_hooks'
import type { AdminUser } from '@/lib/session'

const scope = new AsyncLocalStorage<AdminUser>()

/**
 * Runs `work` as this staff member, without a browser session: every server
 * action called inside checks their permissions and signs the journal with
 * their name. Only the Telegram bot does it, after it has recognised the chat.
 */
export const actAs = <T>(user: AdminUser, work: () => Promise<T>): Promise<T> => scope.run(user, work)

export const actingStaff = (): AdminUser | undefined => scope.getStore()
