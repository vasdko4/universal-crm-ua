import type { Metadata } from 'next'
import { UnsubscribeForm } from '@/components/shop/unsubscribe-form'
import { getServerDictionary } from '@/lib/i18n/server'
import { isUnsubscribeLink } from '@/lib/reminders/optout'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { robots: { index: false, follow: false } }

/** Opened from the last line of a reminder letter. */
export default async function UnsubscribePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const { email, key } = await searchParams
  const t = (await getServerDictionary()).dict.unsubscribe
  const valid = typeof email === 'string' && typeof key === 'string' && isUnsubscribeLink(email, key)
  return (
    <div className="mx-auto max-w-md px-4 py-16 text-center">
      <h1 className="text-2xl font-bold text-foreground">{t.title}</h1>
      {valid ? <UnsubscribeForm email={email} linkKey={key} /> : <p className="mt-3 text-muted-foreground">{t.badLink}</p>}
    </div>
  )
}
