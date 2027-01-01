import 'server-only'

import { headers } from 'next/headers'
import { pool } from '@/lib/db'
import { keepAlive } from '@/lib/keep-alive'
import { clientIpFromHeaders } from '@/lib/api/rate-limit'
import { securityAlert } from '@/lib/security/alerts'
import { reportError } from '@/lib/server-errors'
import { getAdminDictionary, type AdminDictionary } from '@/lib/i18n/admin/dictionaries'
import type { Locale } from '@/lib/i18n/config'

export type AuditAction = 'login' | 'create' | 'update' | 'delete' | 'toggle' | 'settings' | 'security'

export type AuditEntry = {
  userId?: string | null
  userName?: string | null
  userEmail?: string | null
  action: AuditAction
  entity: string
  entityId?: string | number | null
  details?: string | null
}

/**
 * Fills `{{name}}`-style placeholders in an audit-log dictionary string, e.g.
 * `fillAuditTemplate(t.auditLog.cartsHidden, { count: 3 })`. Kept here (not
 * in the dictionaries file) since it's purely a string-formatting helper used
 * by every admin server action that writes audit log entries.
 */
export function fillAuditTemplate(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key) => String(values[key] ?? ''))
}

/**
 * Fire-and-forget audit logging for the admin center. Never throws: a broken
 * log write must not take down the action that triggered it.
 */
export function auditLog(entry: AuditEntry): Promise<void> {
  return keepAlive(writeAuditLog(entry))
}

async function writeAuditLog(entry: AuditEntry): Promise<void> {
  try {
    let ip: string | null = null
    try {
      const extracted = clientIpFromHeaders(await headers())
      ip = extracted === 'unknown' ? null : extracted
    } catch {
      // Not in a request scope (e.g. background job) — keep ip = null.
    }
    await pool.query(
      `INSERT INTO admin_logs (user_id, user_name, user_email, action, entity, entity_id, details, ip)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        entry.userId ?? null,
        entry.userName ?? null,
        entry.userEmail ?? null,
        entry.action,
        entry.entity,
        entry.entityId != null ? String(entry.entityId) : null,
        entry.details ?? null,
        ip,
      ],
    )
  } catch (e) {
    void reportError('audit-log.write', e)
  }
}

// What a burglar does first: these also go to the owner's Telegram.
const ALERT_KEYS = new Set<keyof AdminDictionary['auditLog']>([
  'userCreated', 'userRoleChanged', 'roleSaved', 'gatewayUpdated', 'methodUpdated',
  'twoFactorOff', 'twoFactorRequiredOff', 'ipBanSettingsSaved', 'botLinked',
])

type AuditActor = { id: string; name: string; email: string; locale: Locale }

/**
 * auditLog() for the common case: the acting admin is known and the message
 * comes from the `auditLog` dictionary section in that admin's language.
 */
export function auditBy(
  user: AuditActor,
  entry: Pick<AuditEntry, 'action' | 'entity' | 'entityId'>,
  key: keyof AdminDictionary['auditLog'],
  values: Record<string, string | number> = {},
): Promise<void> {
  const details = fillAuditTemplate(getAdminDictionary(user.locale).auditLog[key], values)
  if (ALERT_KEYS.has(key) && entry.entity !== 'delivery') {
    void securityAlert(`${key}:${user.id}:${details}`, `${details}\n${user.name} (${user.email})`, {
      cooldownMs: 60_000,
      force: key === 'ipBanSettingsSaved',
    })
  }
  return auditLog({ userId: user.id, userName: user.name, userEmail: user.email, ...entry, details })
}
