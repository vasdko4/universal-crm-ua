import { requireOwner } from '@/lib/session'
import { getAdminDictionary } from '@/lib/i18n/admin/dictionaries'
import { getIpBansAdmin } from '@/app/actions/ip-bans'
import { IpBansManager } from '@/components/security/ip-bans-manager'

export const dynamic = 'force-dynamic'

export default async function AdminIpBansPage() {
  const user = await requireOwner('ip_bans')
  const dict = getAdminDictionary(user?.locale ?? 'uk')
  const initial = await getIpBansAdmin()

  return (
    <main className="p-4 md:p-6">
      <IpBansManager initial={initial} t={dict.ipBans} />
    </main>
  )
}
