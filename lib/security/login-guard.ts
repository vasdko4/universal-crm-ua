import { createHmac, timingSafeEqual } from 'node:crypto'
import { pool } from '@/lib/db'
import { networkOf } from '@/lib/net/ip'
import { securityAlert } from '@/lib/security/alerts'

/**
 * Password guessing spread over many addresses. The per-IP limits in
 * lib/auth.ts see one or two tries from each, so failures are also counted
 * per account. An account cannot simply be locked, or anybody could lock the
 * owner out: while it is under attack, sign-in stays open from the networks
 * and browsers its owner has used before and is closed to everybody else.
 */
export const FAILURES_TO_ALERT = 10
export const FAILURES_TO_GUARD = 30
const ALL_FAILURES_TO_ALERT = 100
const HOUR_S = 3_600
const ALL_WINDOW_S = 600
const HISTORY = `INTERVAL '90 days'`

export const DEVICE_COOKIE = 'staff_device'
export const DEVICE_COOKIE_DAYS = 180

const emailKey = (email: string) => `login-fail:${email.trim().toLowerCase().slice(0, 120)}`

type Account = { id: string; role: string | null }

async function accountOf(email: string): Promise<Account | undefined> {
  const { rows } = await pool.query<Account>(`SELECT id, role FROM "user" WHERE lower(email) = lower($1) LIMIT 1`, [
    email.trim(),
  ])
  return rows[0]
}

const isStaffRole = (role: string | null | undefined) => Boolean(role) && role !== 'customer'

async function countUp(key: string, windowSeconds: number): Promise<number> {
  const { rows } = await pool.query<{ count: number }>(
    `INSERT INTO rate_limits AS r (key, count, reset_at) VALUES ($1, 1, NOW() + $2::int * INTERVAL '1 second')
     ON CONFLICT (key) DO UPDATE SET
       count = CASE WHEN r.reset_at <= NOW() THEN 1 ELSE r.count + 1 END,
       reset_at = CASE WHEN r.reset_at <= NOW() THEN EXCLUDED.reset_at ELSE r.reset_at END
     RETURNING count`,
    [key, windowSeconds],
  )
  return rows[0].count
}

/** Called after a wrong password. */
export async function recordLoginFailure(email: string, ip: string): Promise<void> {
  try {
    const [own, all] = await Promise.all([countUp(emailKey(email), HOUR_S), countUp('login-fail-all', ALL_WINDOW_S)])
    if (own === FAILURES_TO_ALERT && isStaffRole((await accountOf(email))?.role)) {
      void securityAlert(`login-fail:${email}`, {
        uk: `Підбирають пароль співробітника ${email}: ${own} невдалих входів за годину, останній з IP ${ip}. Після ${FAILURES_TO_GUARD} вхід дозволено лише зі знайомих мереж і браузерів.`,
        ru: `Подбирают пароль сотрудника ${email}: ${own} неудачных входов за час, последний с IP ${ip}. После ${FAILURES_TO_GUARD} вход разрешён только из знакомых сетей и браузеров.`,
      })
    }
    if (all === ALL_FAILURES_TO_ALERT) {
      void securityAlert('login-fail-all', {
        uk: `Масовий підбір паролів: ${all} невдалих входів за 10 хвилин.`,
        ru: `Массовый подбор паролей: ${all} неудачных входов за 10 минут.`,
      })
    }
  } catch (e) {
    console.error('[login-guard] failure not counted:', (e as Error).message)
  }
}

async function usedNetworks(userId: string): Promise<Set<string>> {
  const { rows } = await pool.query<{ ip: string }>(
    `SELECT DISTINCT ip FROM admin_logs
      WHERE user_id = $1 AND action = 'login' AND ip IS NOT NULL AND created_at > NOW() - ${HISTORY}
      LIMIT 1000`,
    [userId],
  )
  return new Set(rows.map((r) => networkOf(r.ip)).filter((n): n is string => n !== null))
}

function deviceSignature(userId: string): Buffer {
  return createHmac('sha256', process.env.BETTER_AUTH_SECRET ?? '').update(`staff-device:${userId}`).digest()
}

/** Marks a browser that has signed in to this account; opens nothing by itself. */
export function deviceToken(userId: string): string {
  return deviceSignature(userId).toString('hex')
}

export function isKnownDevice(userId: string, token: string | null | undefined): boolean {
  if (!token || !process.env.BETTER_AUTH_SECRET) return false
  const given = Buffer.from(token, 'hex')
  const real = deviceSignature(userId)
  return given.length === real.length && timingSafeEqual(given, real)
}

/** True when this sign-in must be refused before the password is looked at. */
export async function isLoginGuarded(email: string, ip: string, device: string | null | undefined): Promise<boolean> {
  try {
    const { rows } = await pool.query<{ count: number }>(
      `SELECT count FROM rate_limits WHERE key = $1 AND reset_at > NOW()`,
      [emailKey(email)],
    )
    if ((rows[0]?.count ?? 0) < FAILURES_TO_GUARD) return false
    const account = await accountOf(email)
    // An unknown address answers like a staff one: the reply must not tell who works here.
    if (!account) return true
    if (!isStaffRole(account.role) || isKnownDevice(account.id, device)) return false
    const network = networkOf(ip)
    return !network || !(await usedNetworks(account.id)).has(network)
  } catch (e) {
    console.error('[login-guard] check failed:', (e as Error).message)
    return false
  }
}

/** Called for a new staff session, before it gets into the log. */
export async function alertNewPlace(user: { id: string; email: string }, ip: string | null, agent: string | null): Promise<void> {
  const network = ip && networkOf(ip)
  if (!network) return
  const used = await usedNetworks(user.id)
  // The first sign-in ever has nothing to be compared with.
  if (!used.size || used.has(network)) return
  const time = new Date().toLocaleString('uk-UA', { timeZone: 'Europe/Kyiv', dateStyle: 'short', timeStyle: 'short' })
  const browser = (agent ?? '').slice(0, 160) || '—'
  void securityAlert(`new-place:${user.id}:${network}`, {
    uk: `Вхід у адмінку з нового місця: ${user.email}, IP ${ip}, ${time}.\nБраузер: ${browser}\nЯкщо це не ви, змініть пароль і вимкніть користувача в розділі «Користувачі».`,
    ru: `Вход в админку с нового места: ${user.email}, IP ${ip}, ${time}.\nБраузер: ${browser}\nЕсли это не вы, смените пароль и отключите пользователя в разделе «Пользователи».`,
  })
}
