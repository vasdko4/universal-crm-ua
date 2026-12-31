'use server'

import { headers } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { assertOwner } from '@/lib/session'
import { auditBy } from '@/lib/audit-log'
import { clientIpFromHeaders } from '@/lib/api/rate-limit'
import {
  addManualBan,
  banKey,
  getSecuritySettings,
  isBannableIp,
  listIpBans,
  removeBan,
  saveIpBanSettings,
  type IpBanRow,
  type IpBanSettings,
} from '@/lib/security/ip-bans'

export type IpBansAdminData = {
  bans: IpBanRow[]
  settings: IpBanSettings
}

export async function getIpBansAdmin(): Promise<IpBansAdminData> {
  await assertOwner()
  const [bans, settings] = await Promise.all([listIpBans(), getSecuritySettings()])
  return { bans, settings }
}

/** `minutes = null` — permanent ban. */
export async function addIpBanAction(
  ip: string,
  reason: string,
  minutes: number | null,
): Promise<{ ok: boolean; error?: string }> {
  try {
    const me = await assertOwner()
    const clean = banKey(String(ip ?? ''))
    if (!isBannableIp(clean.replace(/\/64$/, ''))) return { ok: false, error: 'invalid_ip' }
    if (clean === banKey(clientIpFromHeaders(await headers()))) return { ok: false, error: 'own_ip' }
    const duration =
      minutes === null ? null : Math.min(Math.max(Math.round(minutes) || 10, 1), 7 * 24 * 60)
    await addManualBan(clean, String(reason ?? '').trim(), duration, me.email)
    void auditBy(me, { action: 'security', entity: 'ip_ban', entityId: clean }, 'ipBanAdded', {
      ip: clean,
      duration: duration === null ? '∞' : `${duration}m`,
    })
    revalidatePath('/admin/ip-bans')
    return { ok: true }
  } catch (e) {
    console.error('[ip-bans] add failed:', e)
    return { ok: false, error: 'ip_ban_failed' }
  }
}

export async function removeIpBanAction(id: number): Promise<{ ok: boolean; error?: string }> {
  try {
    const me = await assertOwner()
    const ip = await removeBan(Number(id))
    if (ip) {
      void auditBy(me, { action: 'security', entity: 'ip_ban', entityId: ip }, 'ipBanRemoved', {
        ip,
      })
    }
    revalidatePath('/admin/ip-bans')
    return { ok: true }
  } catch (e) {
    console.error('[ip-bans] remove failed:', e)
    return { ok: false, error: 'ip_ban_failed' }
  }
}

export async function saveIpBanSettingsAction(
  input: IpBanSettings,
): Promise<{ ok: boolean; error?: string }> {
  try {
    const me = await assertOwner()
    const saved = await saveIpBanSettings({
      autoBanEnabled: input.autoBanEnabled === true,
      autoBanMinutes: Number(input.autoBanMinutes),
      alertsEnabled: input.alertsEnabled === true,
      botLimitEnabled: input.botLimitEnabled === true,
      botLimitPerMinute: Number(input.botLimitPerMinute),
    })
    void auditBy(
      me,
      { action: 'security', entity: 'ip_ban_settings', entityId: 1 },
      'ipBanSettingsSaved',
      {
        enabled: saved.autoBanEnabled ? '+' : '−',
        minutes: saved.autoBanMinutes,
        alerts: saved.alertsEnabled ? '+' : '−',
        bots: saved.botLimitEnabled ? saved.botLimitPerMinute : '−',
      },
    )
    revalidatePath('/admin/ip-bans')
    return { ok: true }
  } catch (e) {
    console.error('[ip-bans] settings failed:', e)
    return { ok: false, error: 'ip_ban_failed' }
  }
}
