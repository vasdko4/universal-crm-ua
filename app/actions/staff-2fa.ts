'use server'

import { cookies, headers } from 'next/headers'
import { pool } from '@/lib/db'
import {
  assertOwner,
  getAdminUser,
  getStaffSessionId,
  staffTwoFactorRequired,
  staffTwoFactorSatisfied,
  type AdminUser,
} from '@/lib/session'
import { auditBy } from '@/lib/audit-log'
import { getAdminDictionary } from '@/lib/i18n/admin/dictionaries'
import { getAuth } from '@/lib/auth'
import {
  generateRecoveryCodes,
  generateTotpSecret,
  matchTotpStep,
  otpauthUrl,
  recoveryCodeHash,
  twoFactorCookieValue,
} from '@/lib/staff-2fa'
import { getStoreSettingsInternal } from '@/lib/store-settings'
import { isRateLimited } from '@/lib/api/rate-limit'
import { decryptSecret, encryptSecret } from '@/lib/secrets'

const COOKIE = 'staff_2fa'
const MAX_AGE = 60 * 60 * 24 * 14

function cookieSecret(): string {
  const secret = process.env.BETTER_AUTH_SECRET
  if (secret) return secret
  if (process.env.NODE_ENV === 'production') {
    throw new Error('BETTER_AUTH_SECRET is required')
  }
  return 'dev-staff-2fa'
}

const WRONG_CODE = 'Невірний або вже використаний код'

/**
 * Checks a code against the user's active secret and burns it, so the same
 * code is never accepted twice. Both UPDATEs carry the check in their WHERE:
 * of two parallel requests with one code only one gets a row back.
 */
async function consumeCode(
  me: AdminUser,
  secret: string,
  code: string,
): Promise<{ ok: boolean; recoveryLeft?: number }> {
  const step = matchTotpStep(secret, code)
  if (step !== null) {
    try {
      const { rowCount } = await pool.query(
        `UPDATE "user" SET two_factor_last_step = $2
          WHERE id = $1 AND (two_factor_last_step IS NULL OR two_factor_last_step < $2)`,
        [me.id, step],
      )
      return { ok: (rowCount ?? 0) > 0 }
    } catch (e) {
      // Column not migrated yet. The migration is applied from the admin
      // center, so refusing a correct code here would lock the owner out.
      if ((e as { code?: string }).code === '42703') return { ok: true }
      throw e
    }
  }
  const hash = recoveryCodeHash(code)
  if (!hash) return { ok: false }
  const { rows } = await pool.query<{ left: number }>(
    `UPDATE "user" SET two_factor_recovery_codes = two_factor_recovery_codes - $2::text
      WHERE id = $1 AND two_factor_recovery_codes @> to_jsonb($2::text)
      RETURNING jsonb_array_length(two_factor_recovery_codes) AS left`,
    [me.id, hash],
  )
  if (!rows[0]) return { ok: false }
  void auditBy(me, { action: 'security', entity: 'user', entityId: me.id }, 'twoFactorRecoveryUsed', {
    left: rows[0].left,
  })
  return { ok: true, recoveryLeft: rows[0].left }
}

export async function getStaffTwoFactorState(): Promise<{
  enabled: boolean
  pending: boolean
  recoveryLeft: number
  required: boolean
}> {
  const off = { enabled: false, pending: false, recoveryLeft: 0, required: false }
  const me = await getAdminUser()
  if (!me) return off
  try {
    const { rows } = await pool.query<{
      two_factor_enabled: boolean
      two_factor_pending_secret: string | null
      recovery_left: number
    }>(
      `SELECT two_factor_enabled, two_factor_pending_secret,
              jsonb_array_length(two_factor_recovery_codes) AS recovery_left FROM "user" WHERE id = $1`,
      [me.id],
    )
    const row = rows[0]
    return {
      enabled: Boolean(row?.two_factor_enabled),
      pending: Boolean(row?.two_factor_pending_secret),
      recoveryLeft: row?.recovery_left ?? 0,
      required: await staffTwoFactorRequired(),
    }
  } catch {
    return off
  }
}

async function setTwoFactorCookie(userId: string) {
  const sessionId = await getStaffSessionId()
  if (!sessionId) throw new Error('no session')
  const jar = await cookies()
  jar.set(COOKIE, twoFactorCookieValue(userId, cookieSecret(), sessionId), {
    httpOnly: true,
    sameSite: 'lax',
    // Same rule as the session cookie (lib/auth.ts): over plain http the browser
    // drops a secure cookie, and the code would be asked for again and again.
    secure: (process.env.BETTER_AUTH_URL ?? '').startsWith('https://') || Boolean(process.env.VERCEL),
    path: '/',
    maxAge: MAX_AGE,
  })
}

export async function beginStaffTwoFactor(): Promise<
  { ok: true; secret: string; otpauth: string } | { ok: false; error: string }
> {
  const me = await getAdminUser()
  if (!me) return { ok: false, error: 'Не авторизовано' }
  try {
    const { rows } = await pool.query<{ two_factor_enabled: boolean }>(
      `SELECT two_factor_enabled FROM "user" WHERE id = $1`,
      [me.id],
    )
    if (rows[0]?.two_factor_enabled && !(await staffTwoFactorSatisfied(me.id))) {
      return { ok: false, error: 'Спочатку підтвердіть поточний код 2FA' }
    }
    // SECURITY: binding a new authenticator is account-takeover-grade. A
    // stolen session cookie alone must not be enough — require a FRESH login
    // (≤15 min). Otherwise an attacker with the cookie binds their own
    // authenticator, confirms it, and locks the legitimate owner out behind
    // their 2FA. createdAt is the login moment (sliding expiry only moves
    // expiresAt), so this is a genuine re-authentication check.
    if (!rows[0]?.two_factor_enabled) {
      const auth = await getAuth()
      const session = await auth.api.getSession({ headers: await headers() }).catch(() => null)
      const createdAt = session?.session?.createdAt ? new Date(session.session.createdAt).getTime() : Number.NaN
      if (!Number.isFinite(createdAt) || Date.now() - createdAt > 15 * 60 * 1000) {
        return { ok: false, error: 'З міркувань безпеки увімкнення 2FA потребує свіжого входу — вийдіть і увійдіть знову.' }
      }
    }
    const secret = generateTotpSecret()
    // BUGFIX: TOTP secrets used to be stored in plaintext. Encrypt at rest;
    // decryptSecret passes legacy plaintext rows through, so no data migration needed.
    await pool.query(`UPDATE "user" SET two_factor_pending_secret = $1, "updatedAt" = NOW() WHERE id = $2`, [
      encryptSecret(secret),
      me.id,
    ])
    const settings = await getStoreSettingsInternal().catch(() => null)
    const issuer = settings?.storeName?.trim() || 'Мій магазин'
    const otpauth = otpauthUrl({ secret, account: me.email, issuer })
    return { ok: true, secret, otpauth }
  } catch (e) {
    console.error('[staff-2fa] beginStaffTwoFactor failed:', e)
    return { ok: false, error: 'Не вдалося увімкнути 2FA. Оновіть сторінку і спробуйте ще раз.' }
  }
}

export async function confirmStaffTwoFactor(
  code: string,
): Promise<{ ok: boolean; error?: string; recoveryCodes?: string[] }> {
  const me = await getAdminUser()
  if (!me) return { ok: false, error: 'Не авторизовано' }
  if (await isRateLimited('staff-2fa', me.id, 5)) {
    return { ok: false, error: 'Забагато спроб. Зачекайте хвилину.' }
  }
  try {
    const { rows } = await pool.query<{ two_factor_pending_secret: string | null }>(
      `SELECT two_factor_pending_secret FROM "user" WHERE id = $1`,
      [me.id],
    )
    const secret = decryptSecret(rows[0]?.two_factor_pending_secret)
    if (!secret) return { ok: false, error: 'Спочатку згенеруйте секрет' }
    const step = matchTotpStep(secret, code)
    if (step === null) return { ok: false, error: WRONG_CODE }
    const recoveryCodes = generateRecoveryCodes()
    await pool.query(
      `UPDATE "user" SET two_factor_secret = $1, two_factor_enabled = true, two_factor_pending_secret = NULL,
              two_factor_last_step = $3, two_factor_recovery_codes = $4::jsonb, "updatedAt" = NOW()
        WHERE id = $2`,
      [encryptSecret(secret), me.id, step, JSON.stringify(recoveryCodes.map(recoveryCodeHash))],
    )
    await setTwoFactorCookie(me.id)
    void auditBy(me, { action: 'security', entity: 'user', entityId: me.id }, 'twoFactorOn')
    return { ok: true, recoveryCodes }
  } catch (e) {
    console.error('[staff-2fa] confirmStaffTwoFactor failed:', e)
    return { ok: false, error: 'Не вдалося підтвердити 2FA.' }
  }
}

export async function disableStaffTwoFactor(code: string): Promise<{ ok: boolean; error?: string }> {
  const me = await getAdminUser()
  if (!me) return { ok: false, error: 'Не авторизовано' }
  if (await isRateLimited('staff-2fa', me.id, 5)) {
    return { ok: false, error: 'Забагато спроб. Зачекайте хвилину.' }
  }
  const { rows } = await pool.query<{ two_factor_secret: string | null; two_factor_enabled: boolean | null }>(
    `SELECT two_factor_secret, two_factor_enabled FROM "user" WHERE id = $1`,
    [me.id],
  )
  const secret = decryptSecret(rows[0]?.two_factor_secret)
  // BUGFIX: when two_factor_enabled was true but the secret was NULL
  // (corrupt state), the code check was skipped entirely and 2FA got
  // disabled with no verification. Refuse instead of silently disabling.
  if (rows[0]?.two_factor_enabled && !secret) {
    return { ok: false, error: '2FA у пошкодженому стані — зверніться до адміністратора' }
  }
  if (secret && !(await consumeCode(me, secret, code)).ok) return { ok: false, error: WRONG_CODE }
  await pool.query(
    `UPDATE "user" SET two_factor_secret = NULL, two_factor_enabled = false, two_factor_pending_secret = NULL,
            two_factor_last_step = NULL, two_factor_recovery_codes = '[]'::jsonb, "updatedAt" = NOW()
      WHERE id = $1`,
    [me.id],
  )
  void auditBy(me, { action: 'security', entity: 'user', entityId: me.id }, 'twoFactorOff')
  const jar = await cookies()
  jar.delete(COOKIE)
  return { ok: true }
}

export async function verifyStaffTwoFactorLogin(code: string): Promise<{ ok: boolean; error?: string }> {
  const me = await getAdminUser()
  if (!me) return { ok: false, error: 'Не авторизовано' }
  if (await isRateLimited('staff-2fa', me.id, 5)) {
    return { ok: false, error: 'Забагато спроб. Зачекайте хвилину.' }
  }
  const { rows } = await pool.query<{ two_factor_secret: string | null; two_factor_enabled: boolean }>(
    `SELECT two_factor_secret, two_factor_enabled FROM "user" WHERE id = $1`,
    [me.id],
  )
  const row = rows[0]
  if (!row?.two_factor_enabled || !row.two_factor_secret) return { ok: false, error: '2FA не увімкнено' }
  const secret = decryptSecret(row.two_factor_secret)
  if (!secret || !(await consumeCode(me, secret, code)).ok) return { ok: false, error: WRONG_CODE }
  try {
    await setTwoFactorCookie(me.id)
  } catch {
    return { ok: false, error: 'Сесія застаріла. Увійдіть ще раз.' }
  }
  return { ok: true }
}

export async function clearStaffTwoFactorCookie(): Promise<void> {
  const jar = await cookies()
  jar.delete(COOKIE)
}

export async function currentUserRequiresTwoFactor(): Promise<boolean> {
  const me = await getAdminUser()
  if (!me) return false
  try {
    const { rows } = await pool.query<{ two_factor_enabled: boolean }>(
      `SELECT two_factor_enabled FROM "user" WHERE id = $1`,
      [me.id],
    )
    return Boolean(rows[0]?.two_factor_enabled)
  } catch {
    return false
  }
}

/** Replaces all recovery codes. Needs a current code: a stolen session alone must not get them. */
export async function regenerateRecoveryCodes(
  code: string,
): Promise<{ ok: boolean; error?: string; recoveryCodes?: string[] }> {
  const me = await getAdminUser()
  if (!me || !(await staffTwoFactorSatisfied(me.id))) return { ok: false, error: 'Не авторизовано' }
  if (await isRateLimited('staff-2fa', me.id, 5)) {
    return { ok: false, error: 'Забагато спроб. Зачекайте хвилину.' }
  }
  const { rows } = await pool.query<{ two_factor_secret: string | null; two_factor_enabled: boolean }>(
    `SELECT two_factor_secret, two_factor_enabled FROM "user" WHERE id = $1`,
    [me.id],
  )
  const secret = rows[0]?.two_factor_enabled ? decryptSecret(rows[0].two_factor_secret) : ''
  if (!secret) return { ok: false, error: '2FA не увімкнено' }
  if (!(await consumeCode(me, secret, code)).ok) return { ok: false, error: WRONG_CODE }
  const recoveryCodes = generateRecoveryCodes()
  await pool.query(`UPDATE "user" SET two_factor_recovery_codes = $2::jsonb WHERE id = $1`, [
    me.id,
    JSON.stringify(recoveryCodes.map(recoveryCodeHash)),
  ])
  void auditBy(me, { action: 'security', entity: 'user', entityId: me.id }, 'twoFactorCodesRegenerated')
  return { ok: true, recoveryCodes }
}

/** Owner switch: staff without 2FA only get the page where they can enable it. */
export async function setStaffTwoFactorRequired(required: boolean): Promise<{ ok: boolean; error?: string }> {
  const me = await assertOwner()
  if (required) {
    // The owner must not lock themselves out with their own switch.
    const { rows } = await pool.query<{ two_factor_enabled: boolean }>(
      `SELECT two_factor_enabled FROM "user" WHERE id = $1`,
      [me.id],
    )
    if (!rows[0]?.two_factor_enabled) {
      return { ok: false, error: getAdminDictionary(me.locale).twoFactor.requireNeedOwn }
    }
  }
  await pool.query(
    `INSERT INTO store_settings (id, require_staff_2fa) VALUES (1, $1)
     ON CONFLICT (id) DO UPDATE SET require_staff_2fa = EXCLUDED.require_staff_2fa`,
    [required === true],
  )
  void auditBy(
    me,
    { action: 'security', entity: 'settings' },
    required ? 'twoFactorRequiredOn' : 'twoFactorRequiredOff',
  )
  return { ok: true }
}
