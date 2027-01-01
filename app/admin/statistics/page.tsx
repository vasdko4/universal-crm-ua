import Link from 'next/link'
import {
  getStatsSummary,
  getTimeseries,
  getTopPaths,
  getTopReferrers,
  getRevenueTimeseries,
  getOrderStatusBreakdown,
  getDeliveryBreakdown,
  getPaymentBreakdown,
  getTopProductsPeriod,
  getCategorySales,
  getCustomerInsights,
  getWeekdayActivity,
  getAbandonedCartStats,
  getVisitorSplit,
  getTopBots,
  getGeoStats,
  getCampaignReport,
  getCheckoutFunnel,
  getBestsellers,
  resetAnalyticsTraffic,
} from '@/app/actions/analytics'
import { StatsDashboard } from '@/components/statistics/stats-dashboard'
import { AnalyticsDashboard } from '@/components/analytics/analytics-dashboard'
import { BestsellersList } from '@/components/statistics/bestsellers-list'
import { requirePermission, getAdminUserWithWritePermission } from '@/lib/session'
import { parsePage } from '@/lib/api/helpers'
import { getAdminDictionary } from '@/lib/i18n/admin/dictionaries'
import { cn } from '@/lib/utils'

export const dynamic = 'force-dynamic'

type Tab = 'sales' | 'campaigns' | 'bestsellers'

/**
 * One statistics section with three tabs — sales, campaigns/ROAS and top
 * products used to be three separate sidebar screens (Статистика,
 * Кампанії та ROAS, Топ продажів). Old URLs redirect here with ?tab=.
 */
export default async function StatisticsPage(props: {
  searchParams: Promise<{ days?: string; traffic?: string; tab?: string; from?: string; to?: string }>
}) {
  const user = await requirePermission('statistics')
  const sp = await props.searchParams
  const tab: Tab = sp.tab === 'campaigns' || sp.tab === 'bestsellers' ? sp.tab : 'sales'
  const dict = getAdminDictionary(user.locale)
  const tabs: { key: Tab; label: string }[] = [
    { key: 'sales', label: dict.navItems.statistics },
    { key: 'campaigns', label: dict.navItems.analyticsNav },
    { key: 'bestsellers', label: dict.navItems.bestsellers },
  ]

  return (
    <div className="flex flex-col">
      <nav className="flex flex-wrap gap-1 px-4 pt-4 md:px-8" aria-label={dict.navItems.statistics}>
        {tabs.map((item) => (
          <Link
            key={item.key}
            href={item.key === 'sales' ? '/admin/statistics' : `/admin/statistics?tab=${item.key}`}
            className={cn(
              'rounded-lg px-3 py-2 text-sm font-medium transition-colors',
              tab === item.key
                ? 'bg-primary/10 text-primary'
                : 'text-muted-foreground hover:bg-muted hover:text-foreground',
            )}
          >
            {item.label}
          </Link>
        ))}
      </nav>
      {tab === 'sales' && <SalesTab daysParam={sp.days} trafficParam={sp.traffic} />}
      {tab === 'campaigns' && <CampaignsTab from={sp.from} to={sp.to} />}
      {tab === 'bestsellers' && <BestsellersTab />}
    </div>
  )
}

async function SalesTab({ daysParam, trafficParam }: { daysParam?: string; trafficParam?: string }) {
  const days = parsePage(daysParam, 30)
  // Traffic filter: bots inflate pageviews, so the dashboard can show
  // human traffic only. Default keeps the old "everything" view so
  // existing numbers do not silently change.
  const humansOnly = trafficParam === 'humans'
  // Reset is destructive and gated by 'settings' server-side too; the
  // button is only rendered for users who actually have that permission.
  const canReset = (await getAdminUserWithWritePermission('settings')) !== null

  const [
    summary,
    timeseries,
    topPaths,
    referrers,
    revenueSeries,
    orderStatuses,
    deliveryBreakdown,
    paymentBreakdown,
    topProducts,
    categorySales,
    customers,
    weekdays,
    abandoned,
    visitorSplit,
    topBots,
    geo,
  ] = await Promise.all([
    getStatsSummary(days, { humansOnly }),
    getTimeseries(days, { humansOnly }),
    getTopPaths(days, 8, { humansOnly }),
    getTopReferrers(days, 8, { humansOnly }),
    getRevenueTimeseries(days),
    getOrderStatusBreakdown(days),
    getDeliveryBreakdown(days),
    getPaymentBreakdown(days),
    getTopProductsPeriod(days, 10),
    getCategorySales(days, 8),
    getCustomerInsights(days),
    getWeekdayActivity(days),
    getAbandonedCartStats(days),
    getVisitorSplit(days),
    getTopBots(days, 8),
    getGeoStats(days, 10),
  ])

  return (
    <StatsDashboard
      summary={summary}
      timeseries={timeseries}
      topPaths={topPaths}
      referrers={referrers}
      revenueSeries={revenueSeries}
      orderStatuses={orderStatuses}
      deliveryBreakdown={deliveryBreakdown}
      paymentBreakdown={paymentBreakdown}
      topProducts={topProducts}
      categorySales={categorySales}
      customers={customers}
      weekdays={weekdays}
      abandoned={abandoned}
      visitorSplit={visitorSplit}
      topBots={topBots}
      geo={geo}
      days={days}
      humansOnly={humansOnly}
      canReset={canReset}
      onReset={resetAnalyticsTraffic}
    />
  )
}

async function CampaignsTab({ from, to }: { from?: string; to?: string }) {
  const [report, funnel] = await Promise.all([getCampaignReport(from, to), getCheckoutFunnel(from, to)])
  // The actions normalize the date filter — the UI reflects the effective
  // range so a typo in the URL never shows mismatched data.
  return <AnalyticsDashboard report={report} funnel={funnel} />
}

async function BestsellersTab() {
  const rows = await getBestsellers(30)
  return <BestsellersList rows={rows} />
}
