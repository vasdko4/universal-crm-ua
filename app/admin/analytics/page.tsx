import { redirect } from 'next/navigation'

export const dynamic = 'force-dynamic'

// Merged into Статистика → Кампанії та ROAS tab.
export default function AnalyticsPage() {
  redirect('/admin/statistics?tab=campaigns')
}
