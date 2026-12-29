import { redirect } from 'next/navigation'

export const dynamic = 'force-dynamic'

// Merged into Статистика → Топ продажів tab.
export default function BestsellersPage() {
  redirect('/admin/statistics?tab=bestsellers')
}
