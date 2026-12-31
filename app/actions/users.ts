'use server'

import { revalidatePath } from 'next/cache'
import { asc, eq, sql } from 'drizzle-orm'
import { getAuth } from '@/lib/auth'
import { db, pool } from '@/lib/db'
import { roles } from '@/lib/db/schema'
import { getAdminUser, staffTwoFactorSatisfied } from '@/lib/session'
import { auditBy, auditLog, fillAuditTemplate } from '@/lib/audit-log'
import { GRANTABLE_PERMISSIONS, readPermission, writePermission } from '@/lib/permissions'
import { getAdminDictionary } from '@/lib/i18n/admin/dictionaries'
import { getLocale } from '@/lib/i18n/server'
import type { Locale } from '@/lib/i18n/config'
import { reportError } from '@/lib/server-errors'

export type AdminUserRow = {
  id: string
  name: string
  email: string
  role: string
  isActive: boolean
  createdAt: string | null
}

export async function listUsers(): Promise<AdminUserRow[]> {
  const me = await getAdminUser()
  if (!me || !me.permissions.includes('*')) return []
  if (!(await staffTwoFactorSatisfied(me.id))) return []
  const res = await pool.query(
    `SELECT id, name, email, role, is_active, "createdAt" FROM "user" ORDER BY "createdAt" ASC`,
  )
  return res.rows.map((r) => ({
    id: r.id,
    name: r.name,
    email: r.email,
    role: r.role,
    isActive: r.is_active,
    createdAt: r.createdAt ? new Date(r.createdAt).toISOString() : null,
  }))
}

async function requireExistingRole(code: string, locale: Locale) {
  const [row] = await db.select({ code: roles.code }).from(roles).where(eq(roles.code, code)).limit(1)
  if (!row) return { success: false as const, error: getAdminDictionary(locale).users.unknownRole }
  return { success: true as const }
}

async function requireAdminGuard() {
  const me = await getAdminUser()
  const e = getAdminDictionary(me?.locale ?? (await getLocale())).users
  if (!me || !me.permissions.includes('*')) {
    throw new Error(e.insufficientRights)
  }
  if (!(await staffTwoFactorSatisfied(me.id))) {
    throw new Error(e.twoFactorRequired)
  }
  return me
}

export async function createUser(input: {
  name: string
  email: string
  password: string
  role: string
}) {
  const me = await requireAdminGuard()
  const roleOk = await requireExistingRole(input.role, me.locale)
  if (!roleOk.success) return roleOk
  // Better Auth stores emails lowercased. Every lookup below must use the same
  // form, or the role UPDATE and the rollback DELETE both miss the new row.
  const email = input.email.trim().toLowerCase()
  const [dup] = await pool
    .query(`SELECT id FROM "user" WHERE lower(email) = lower($1) LIMIT 1`, [email])
    .then((r) => r.rows)
    .catch(() => [])
  if (dup) {
    return {
      success: false,
      error:
        me.locale === 'ru'
          ? 'Пользователь с таким email уже существует'
          : 'Користувач з таким email вже існує',
    }
  }
  // Create the account via email sign-up, then assign the chosen role directly.
  try {
    const auth = await getAuth()
    await auth.api.signUpEmail({
      body: { name: input.name, email, password: input.password },
    })
  } catch (e) {
    // Better Auth / DB internals must not reach the admin UI; a duplicate
    // email is pre-checked below, so anything else is a generic failure.
    console.error('[users] createUser sign-up failed:', e)
    const dict = getAdminDictionary(me.locale).users
    return { success: false, error: dict.createFailed }
  }
  try {
    const res = await pool.query(`UPDATE "user" SET role = $1 WHERE email = $2`, [input.role, email])
    if (res.rowCount === 0) {
      // No row matched (e.g. the sign-up stored a normalized email): roll the
      // account back instead of leaving it with the wrong default role.
      throw new Error(getAdminDictionary(me.locale).users.createFailed)
    }
  } catch (e) {
    // BUGFIX: signup and the role UPDATE were not atomic — if the UPDATE
    // failed, a half-created account (wrong default role) stayed behind and
    // every retry died with "user already exists". Roll the account back
    // (session/account rows cascade) so the admin can retry cleanly.
    await pool.query(`DELETE FROM "user" WHERE email = $1`, [email]).catch(() => {})
    console.error('[users] createUser role update failed:', e)
    const dict = getAdminDictionary(me.locale).users
    return { success: false, error: dict.createFailed }
  }
  void auditLog({
    userId: me.id, userName: me.name, userEmail: me.email,
    action: 'create', entity: 'user',
    details: fillAuditTemplate(getAdminDictionary(me.locale).auditLog.userCreated, {
      email,
      role: input.role,
    }),
  })
  revalidatePath('/admin/users')
  return { success: true }
}

export async function updateUserRole(userId: string, role: string) {
  const me = await requireAdminGuard()
  const roleOk = await requireExistingRole(role, me.locale)
  if (!roleOk.success) return roleOk
  if (me.id === userId) {
    // Prevent a super-admin from locking themselves (and everyone else) out
    // of user management by changing their own role to one without '*'.
    const [newRole] = await db.select().from(roles).where(eq(roles.code, role)).limit(1)
    const newPermissions = (newRole?.permissions as string[] | null) ?? []
    if (!newPermissions.includes('*')) {
      return { success: false, error: getAdminDictionary(me.locale).users.cannotDemoteSelf }
    }
  }
  const roleRes = await pool.query(`UPDATE "user" SET role = $1, "updatedAt" = NOW() WHERE id = $2`, [role, userId])
  // BUGFIX: reported success even when the user id didn't exist (0 rows).
  if (roleRes.rowCount === 0) {
    return { success: false, error: getAdminDictionary(me.locale).users.userNotFound }
  }
  void auditLog({
    userId: me.id, userName: me.name, userEmail: me.email,
    action: 'security', entity: 'user', entityId: userId,
    details: fillAuditTemplate(getAdminDictionary(me.locale).auditLog.userRoleChanged, { role }),
  })
  revalidatePath('/admin/users')
  return { success: true }
}

export async function setUserActive(userId: string, isActive: boolean) {
  const me = await requireAdminGuard()
  if (me.id === userId && !isActive) {
    return { success: false, error: getAdminDictionary(me.locale).users.cannotDeactivateSelf }
  }
  const activeRes = await pool.query(`UPDATE "user" SET is_active = $1, "updatedAt" = NOW() WHERE id = $2`, [
    isActive,
    userId,
  ])
  // BUGFIX: reported success even when the user id didn't exist (0 rows).
  if (activeRes.rowCount === 0) {
    return { success: false, error: getAdminDictionary(me.locale).users.userNotFound }
  }
  if (!isActive) {
    // SECURITY (3.4.107 fix 2): deactivation must kill the user's sessions —
    // flipping is_active alone left every existing session valid until it
    // expired, so a deactivated user kept acting. Same DELETE pattern as
    // deleteUser below. Runs only after the UPDATE matched a row, so an
    // unknown id deletes nothing. getShopUser also refuses deactivated
    // users, so a session created in the race between the two statements
    // still cannot act.
    await pool.query(`DELETE FROM session WHERE "userId" = $1`, [userId])
  }
  void auditLog({
    userId: me.id, userName: me.name, userEmail: me.email,
    action: 'security', entity: 'user', entityId: userId,
    details: isActive
      ? getAdminDictionary(me.locale).auditLog.userActivated
      : getAdminDictionary(me.locale).auditLog.userDeactivated,
  })
  revalidatePath('/admin/users')
  return { success: true }
}

export async function deleteUser(userId: string) {
  const me = await requireAdminGuard()
  if (me.id === userId) return { success: false, error: getAdminDictionary(me.locale).users.cannotDeleteSelf }
  // BUGFIX: the bare DELETE used to leave orphaned Better Auth sessions and
  // accounts behind — a "deleted" user's session token stayed valid and they
  // could keep acting. Remove everything that belongs to the user atomically.
  // (admin_logs are intentionally kept as an audit trail; verification rows
  // expire on their own.)
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    await client.query(`DELETE FROM session WHERE "userId" = $1`, [userId])
    await client.query(`DELETE FROM account WHERE "userId" = $1`, [userId])
    // user_favorites / user_addresses have ON DELETE CASCADE; the explicit
    // deletes are harmless and keep the intent visible.
    await client.query(`DELETE FROM user_favorites WHERE user_id = $1`, [userId])
    await client.query(`DELETE FROM user_addresses WHERE user_id = $1`, [userId])
    const userRes = await client.query(`DELETE FROM "user" WHERE id = $1`, [userId])
    // BUGFIX: reported success even when the user id didn't exist (0 rows).
    if ((userRes.rowCount ?? 0) === 0) {
      await client.query('ROLLBACK').catch(() => {})
      return { success: false, error: getAdminDictionary(me.locale).users.userNotFound }
    }
    await client.query('COMMIT')
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {})
    // BUGFIX: used to re-throw the raw DB error, which surfaced as a 500
    // with a technical message in the admin UI. Return the same typed
    // { success: false, error } shape as the other actions in this file
    // (the UI renders it via toast.error) and report the raw error
    // server-side instead of leaking it to the admin.
    void reportError('delete-user', e, { context: { reason: 'delete-failed' } })
    return { success: false, error: getAdminDictionary(me.locale).users.deleteFailed }
  } finally {
    client.release()
  }
  void auditLog({
    userId: me.id, userName: me.name, userEmail: me.email,
    action: 'delete', entity: 'user', entityId: userId,
    details: getAdminDictionary(me.locale).auditLog.userDeleted,
  })
  revalidatePath('/admin/users')
  return { success: true }
}

// Roles CRUD
export async function listRoles() {
  // Matches the hard '*'-only gate on every other function in this file
  // (createUser/updateUserRole/saveRole/etc. all use requireAdminGuard) —
  // was the only reader in this file with no check at all, reachable
  // directly as a server action regardless of the /admin/users page guard.
  await requireAdminGuard()
  return db.select().from(roles).orderBy(asc(roles.id))
}

export async function saveRole(input: {
  id?: number
  code: string
  name: string
  description?: string
  permissions: string[]
}) {
  const me = await requireAdminGuard()
  const dict = getAdminDictionary(me.locale).users
  const name = typeof input.name === 'string' ? input.name.trim() : ''
  if (!name) return { success: false as const, error: dict.roleNameRequired }
  // Only keys the editor offers: owner-only sections and '*' cannot be granted.
  const grantable = new Set(GRANTABLE_PERMISSIONS.flatMap((p) => [p.key, readPermission(p.key), writePermission(p.key)]))
  const permissions = Array.isArray(input.permissions)
    ? [...new Set(input.permissions.filter((p) => typeof p === 'string' && grantable.has(p)))]
    : []
  try {
  if (input.id) {
    const [existing] = await db.select().from(roles).where(eq(roles.id, input.id)).limit(1)
    // BUGFIX: reported success even when the role id didn't exist.
    if (!existing) return { success: false as const, error: dict.unknownRole }
    // Same guard as updateUserRole: do not lock yourself out through the role.
    if (existing.code === me.role && existing.code !== 'admin') {
      return { success: false as const, error: dict.cannotDemoteSelf }
    }
    const updated = await db
      .update(roles)
      .set(
        existing.isSystem && existing.code === 'admin'
          // keep admin permissions as '*'
          ? { name, description: input.description, updatedAt: new Date() }
          : {
              name,
              description: input.description,
              permissions,
              updatedAt: new Date(),
            },
      )
      .where(eq(roles.id, input.id))
      .returning({ id: roles.id })
    if (updated.length === 0) return { success: false as const, error: dict.unknownRole }
  } else {
    const code = input.code.trim()
    if (!code) return { success: false as const, error: dict.roleNameRequired }
    const [taken] = await db.select({ id: roles.id }).from(roles).where(eq(roles.code, code)).limit(1)
    if (taken) return { success: false as const, error: dict.roleCodeTaken }
    await db.insert(roles).values({
      code,
      name,
      description: input.description,
      permissions,
      isSystem: false,
    })
  }
  void auditBy(me, { action: 'security', entity: 'role', entityId: input.id ?? input.code }, 'roleSaved', {
    name,
    permissions: permissions.join(', ') || '—',
  })
  revalidatePath('/admin/users')
  return { success: true as const, error: undefined as string | undefined }
  } catch (e) {
    console.error('[users] saveRole failed:', e)
    return { success: false as const, error: dict.roleSaveFailed }
  }
}

export async function deleteRole(id: number) {
  const me = await requireAdminGuard()
  const [existing] = await db.select().from(roles).where(eq(roles.id, id)).limit(1)
  // BUGFIX: reported success even when the role id didn't exist (0 rows).
  if (!existing) return { success: false, error: getAdminDictionary((await getAdminUser())?.locale ?? (await getLocale())).users.unknownRole }
  if (existing.isSystem) return { success: false, error: getAdminDictionary((await getAdminUser())?.locale ?? (await getLocale())).users.cannotDeleteSystemRole }
  const inUse = await pool.query(`SELECT COUNT(*)::int AS c FROM "user" WHERE role = $1`, [
    existing.code,
  ])
  if ((inUse.rows[0]?.c ?? 0) > 0) {
    return { success: false, error: getAdminDictionary((await getAdminUser())?.locale ?? (await getLocale())).users.roleInUse }
  }
  const deleted = await db.delete(roles).where(eq(roles.id, id)).returning({ id: roles.id })
  if (deleted.length === 0) return { success: false, error: getAdminDictionary((await getAdminUser())?.locale ?? (await getLocale())).users.unknownRole }
  void auditBy(me, { action: 'security', entity: 'role', entityId: id }, 'recordDeleted', { name: existing.name })
  revalidatePath('/admin/users')
  return { success: true }
}
