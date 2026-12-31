import { requireOwner } from '@/lib/session'
import { getAdminDictionary } from '@/lib/i18n/admin/dictionaries'
import { getCronJobsAdmin } from '@/app/actions/cron'
import { listBackups } from '@/lib/shop/db-backup'
import { CronManager } from '@/components/cron/cron-manager'

export const dynamic = 'force-dynamic'

export default async function AdminCronPage() {
  const user = await requireOwner('system_cron')
  const dict = getAdminDictionary(user?.locale ?? 'uk')
  const [initial, backups] = await Promise.all([getCronJobsAdmin(), listBackups()])
  const date = new Intl.DateTimeFormat(user?.locale === 'ru' ? 'ru-RU' : 'uk-UA', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Europe/Kyiv',
  })

  return (
    <main className="flex flex-col gap-6 p-4 md:p-6">
      <CronManager initial={initial} t={dict.cron} />
      <section className="rounded-xl border border-border bg-card p-5">
        <h2 className="font-semibold text-foreground">{dict.cron.backupsTitle}</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {backups.length > 0 ? dict.cron.backupsHint : dict.cron.backupsEmpty}
        </p>
        <ul className="mt-3 divide-y divide-border text-sm">
          {backups.map((b) => (
            <li key={b.name} className="flex flex-wrap justify-between gap-x-4 py-2">
              <span className="text-foreground">{date.format(new Date(b.createdAt))}</span>
              <span className="break-all text-muted-foreground">
                {b.name} · {(b.bytes / 1024 / 1024).toFixed(2)} MB
              </span>
            </li>
          ))}
        </ul>
      </section>
    </main>
  )
}
