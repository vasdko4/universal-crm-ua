import { pool } from '@/lib/db'
import { canWrite, hasPermission, isOwner, type PermissionKey } from '@/lib/permissions'
import { loadStaff, mustEnrollTwoFactor, type AdminUser } from '@/lib/session'
import { kyivClock } from '@/lib/bot/ui'

export const TOPICS = ['orders', 'chat', 'reviews'] as const
export type Topic = (typeof TOPICS)[number]
export type Prefs = {
  /** Topics the person does not want to hear about. */
  mute: Topic[]
  /** Hour of the daily summary, null = none. */
  report: number | null
  /** Messages come without a sound between these hours. */
  quiet: [number, number] | null
  /** Ready answers for the chat. */
  quick: string[]
}
export const QUICK_MAX = 10
const QUICK = ['Вітаю! Зараз уточню й напишу вам.', 'Так, товар є в наявності.', 'Відправляємо Новою Поштою, зазвичай 1–2 дні.', 'Дякуємо за звернення! Гарного дня.']

const hour = (raw: unknown): raw is number => Number.isInteger(raw) && (raw as number) >= 0 && (raw as number) <= 23

export function readPrefs(raw: unknown): Prefs {
  const p = (raw ?? {}) as Record<string, unknown>
  const quiet = Array.isArray(p.quiet) && p.quiet.length === 2 && p.quiet.every(hour) ? (p.quiet as [number, number]) : null
  return {
    mute: TOPICS.filter((t) => Array.isArray(p.mute) && p.mute.includes(t)),
    report: 'report' in p ? (hour(p.report) ? p.report : null) : 20,
    quiet,
    quick: Array.isArray(p.quick) ? p.quick.filter((q): q is string => typeof q === 'string').slice(0, QUICK_MAX) : QUICK,
  }
}

export function isQuiet({ quiet }: Prefs, now = new Date()): boolean {
  if (!quiet) return false
  const [from, to] = quiet
  const at = kyivClock(now)
  return from < to ? at >= from && at < to : at >= from || at < to
}

/** `staff` null: a chat operator added by hand, who sees conversations only. */
export type BotUser = { id: number; chatId: string; name: string; staff: AdminUser | null; prefs: Prefs }
export type Need = PermissionKey | 'owner' | null

type Row = { id: number; name: string; telegram_chat_id: string; user_id: string | null; prefs: unknown }

/** Null when the account behind the row may not enter the admin center any more. */
/** The account as it is now: switched off, without rights or without its second step = nobody. */
export async function staffOf(userId: string): Promise<AdminUser | null> {
  const staff = await loadStaff(userId)
  return !staff || staff.permissions.length === 0 || (await mustEnrollTwoFactor(staff.id)) ? null : staff
}

async function toUser(row: Row): Promise<BotUser | null> {
  const base = { id: row.id, chatId: row.telegram_chat_id, prefs: readPrefs(row.prefs) }
  if (!row.user_id) return { ...base, name: row.name, staff: null }
  const staff = await staffOf(row.user_id)
  if (!staff) return null
  return { ...base, name: staff.name, staff }
}

export async function botUser(chatId: string): Promise<BotUser | null> {
  const { rows } = await pool.query<Row>(`SELECT * FROM chat_operators WHERE telegram_chat_id = $1 AND is_active`, [chatId])
  return rows[0] ? toUser(rows[0]) : null
}

export async function botUsers(): Promise<BotUser[]> {
  const { rows } = await pool.query<Row>(`SELECT * FROM chat_operators WHERE is_active AND telegram_chat_id IS NOT NULL ORDER BY id`)
  return (await Promise.all(rows.map(toUser))).filter((u) => u !== null)
}

export function can({ staff }: BotUser, need: Need, write = false): boolean {
  if (need === null) return true
  if (!staff) return need === 'chat'
  if (need === 'owner') return isOwner(staff.permissions)
  return write ? canWrite(staff.permissions, need) : hasPermission(staff.permissions, need)
}

export async function savePrefs(user: BotUser, patch: Partial<Prefs>): Promise<BotUser> {
  const prefs = { ...user.prefs, ...patch }
  await pool.query(`UPDATE chat_operators SET prefs = $2 WHERE id = $1`, [user.id, JSON.stringify(prefs)])
  return { ...user, prefs }
}
