import Link from 'next/link'
import { CheckCircle2, TriangleAlert } from 'lucide-react'
import { StatusBadge } from '@/components/orders/status-badge'
import { getAdminDictionary } from '@/lib/i18n/admin/dictionaries'
import { getAttentionGroups } from '@/lib/orders/attention'
import { requirePermission } from '@/lib/session'

export const dynamic = 'force-dynamic'

export default async function AttentionPage() {
  const user = await requirePermission('orders')
  const t = getAdminDictionary(user.locale).attention
  const groups = await getAttentionGroups()
  const tag = user.locale === 'ru' ? 'ru-RU' : 'uk-UA'

  return (
    <main className="flex flex-col gap-6 p-4 md:p-8">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">{t.title}</h1>
        <p className="text-sm text-muted-foreground">{t.subtitle}</p>
      </header>

      {groups.length === 0 && (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-border bg-card p-10 text-center">
          <CheckCircle2 className="size-8 text-success" />
          <p className="text-foreground">{t.empty}</p>
        </div>
      )}

      {groups.map(({ kind, total, orders }) => (
        <section key={kind} className="rounded-xl border border-border bg-card">
          <div className="border-b border-border p-4">
            <h2 className="flex items-center gap-2 font-semibold text-foreground">
              <TriangleAlert className="size-4 shrink-0 text-warning" />
              {t.kinds[kind].title}
              <span className="rounded-full bg-warning/15 px-2 py-0.5 text-xs font-medium text-warning">{total}</span>
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">{t.kinds[kind].hint}</p>
          </div>
          <ul className="divide-y divide-border">
            {orders.map((o) => (
              <li key={o.id}>
                <Link
                  href={`/admin/orders/${o.id}`}
                  className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 p-4 transition-colors hover:bg-muted/50"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-foreground">№{o.orderNumber}</p>
                    <p className="truncate text-sm text-muted-foreground">
                      {o.customerName ?? '—'} · {new Date(o.createdAt).toLocaleDateString(tag, { timeZone: 'Europe/Kyiv' })}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="whitespace-nowrap font-semibold text-foreground">{o.total.toLocaleString(tag)} ₴</span>
                    <StatusBadge status={o.status} />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
          {total > orders.length && (
            <p className="border-t border-border p-4 text-sm text-muted-foreground">
              {t.more.replace('{n}', String(total - orders.length))}
            </p>
          )}
        </section>
      ))}
    </main>
  )
}
