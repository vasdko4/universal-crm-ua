import { redirect } from 'next/navigation'

export const dynamic = 'force-dynamic'

// Merged into Статистика → Кампанії та ROAS tab.
export default async function AnalyticsPage(props: { searchParams: Promise<{ from?: string; to?: string }> }) {
  const { from, to } = await props.searchParams
  const params = new URLSearchParams({ tab: 'campaigns' })
  if (typeof from === 'string') params.set('from', from)
  if (typeof to === 'string') params.set('to', to)
  redirect(`/admin/statistics?${params}`)
}
