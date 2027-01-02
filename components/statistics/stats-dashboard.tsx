'use client'

import { useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Image from 'next/image'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  Eye,
  ShoppingCart,
  Package,
  TrendingUp,
  TrendingDown,
  Users,
  Globe,
  Wallet,
  Receipt,
  UserPlus,
  Repeat,
  Truck,
  CreditCard,
  ShoppingBag,
} from 'lucide-react'
import type {
  StatsSummary,
  TimeseriesPoint,
  TopPathRow,
  ReferrerRow,
  RevenuePoint,
  OrderStatusRow,
  MethodBreakdownRow,
  TopProductRow,
  CategorySalesRow,
  CustomerInsights,
  WeekdayRow,
  AbandonedCartStats,
  VisitorSplit,
  BotRow,
  GeoStats,
} from '@/app/actions/analytics'
import { useAdminI18n } from '@/lib/i18n/admin/context'
import { getOrderStatusLabel, getPaymentMethodLabel } from '@/lib/order-status'
import { isProxiedMedia } from '@/lib/shop/own-image-url'
import type { AdminDictionary } from '@/lib/i18n/admin/dictionaries'

function dayOptions(t: AdminDictionary) {
  return [
    { value: 1, label: t.statistics.days1 },
    { value: 7, label: t.statistics.days7 },
    { value: 30, label: t.statistics.days30 },
    { value: 90, label: t.statistics.days90 },
  ]
}

function statusLabels(t: AdminDictionary): Record<string, string> {
  return {
    new: t.statistics.statusNew,
    processing: t.statistics.statusProcessing,
    shipped: t.statistics.statusShipped,
    done: t.statistics.statusDone,
    cancelled: t.statistics.statusCancelled,
    pending_payment: t.statistics.statusPendingPayment,
  }
}

const STATUS_COLORS: Record<string, string> = {
  new: 'var(--color-info)',
  accepted: 'color-mix(in srgb, var(--color-info), var(--color-primary))',
  processing: 'var(--color-warning)',
  shipped: 'var(--color-primary)',
  done: 'var(--color-success)',
  cancelled: 'var(--color-destructive)',
  pending_payment: 'var(--color-muted-foreground)',
}

function methodLabels(t: AdminDictionary): Record<string, string> {
  return {
    nova_poshta: t.statistics.methodNovaPoshta,
    np_courier: t.deliveryMethods.np_courier,
    ukrposhta: t.statistics.methodUkrposhta,
    pickup: t.statistics.methodPickup,
    courier: t.statistics.methodCourier,
    cod: t.statistics.methodCod,
    card: t.statistics.methodCard,
    cash: t.statistics.methodCash,
    bank_transfer: t.statistics.methodBankTransfer,
    requisites: t.statistics.methodRequisites,
    unspecified: t.statistics.methodUnspecified,
  }
}

function weekdayLabels(t: AdminDictionary): string[] {
  return [
    t.statistics.weekdayMon,
    t.statistics.weekdayTue,
    t.statistics.weekdayWed,
    t.statistics.weekdayThu,
    t.statistics.weekdayFri,
    t.statistics.weekdaySat,
    t.statistics.weekdaySun,
  ]
}

function numberLocale(locale: string) {
  return locale === 'ru' ? 'ru-RU' : 'uk-UA'
}

function formatDate(iso: string, locale: string) {
  const d = new Date(iso)
  return d.toLocaleDateString(numberLocale(locale), {
    day: '2-digit',
    month: '2-digit',
    timeZone: 'Europe/Kyiv',
  })
}

function money(n: number, locale: string) {
  return `${Math.round(n).toLocaleString(numberLocale(locale))} ₴`
}

/** For the axis of a chart: "800 тис." fits where 800000 was cut. */
function shortCount(n: number, locale: string) {
  return n.toLocaleString(numberLocale(locale), { notation: 'compact', maximumFractionDigits: 1 })
}

function formatCount(n: number, locale: string) {
  return n.toLocaleString(numberLocale(locale))
}

function botShareLabel(part: number, total: number) {
  return `${((part / Math.max(total, 1)) * 100).toFixed(1)}%`
}

function countryFlag(code: string) {
  if (!/^[A-Z]{2}$/.test(code)) return ''
  return String.fromCodePoint(...[...code].map((c) => 127397 + c.charCodeAt(0)))
}

function TrendBadge({ value }: { value: number | null }) {
  if (value === null) return null
  const up = value >= 0
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${
        up ? 'bg-success/10 text-success' : 'bg-destructive/10 text-destructive'
      }`}
    >
      {up ? <TrendingUp className="size-3" /> : <TrendingDown className="size-3" />}
      {Math.abs(value).toFixed(0)}%
    </span>
  )
}

const tooltipStyle = {
  background: 'var(--color-popover)',
  border: '1px solid var(--color-border)',
  borderRadius: '8px',
  color: 'var(--color-popover-foreground)',
}

export function StatsDashboard({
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
  days,
  humansOnly,
  canReset,
  onReset,
}: {
  summary: StatsSummary
  timeseries: TimeseriesPoint[]
  topPaths: TopPathRow[]
  referrers: ReferrerRow[]
  revenueSeries: RevenuePoint[]
  orderStatuses: OrderStatusRow[]
  deliveryBreakdown: MethodBreakdownRow[]
  paymentBreakdown: MethodBreakdownRow[]
  topProducts: TopProductRow[]
  categorySales: CategorySalesRow[]
  customers: CustomerInsights
  weekdays: WeekdayRow[]
  abandoned: AbandonedCartStats
  visitorSplit: VisitorSplit
  topBots: BotRow[]
  geo: GeoStats
  days: number
  humansOnly: boolean
  canReset: boolean
  onReset: () => Promise<{
    success: boolean
    eventsDeleted?: number
    geoDeleted?: number
    productsReset?: number
    error?: string
  }>
}) {
  const { dict: t, locale } = useAdminI18n()
  const router = useRouter()
  const searchParams = useSearchParams()
  const STATUS_LABELS = statusLabels(t)
  const METHOD_LABELS = methodLabels(t)
  const WEEKDAY_LABELS = weekdayLabels(t)

  function methodLabel(m: string) {
    // Payment codes the checkout really writes (online, prepay) are named in order-status.
    return METHOD_LABELS[m] ?? getPaymentMethodLabel(m, locale) ?? m
  }

  function sourceLabel(source: string) {
    return source === 'direct' ? t.statistics.directTraffic : source
  }

  function setDays(value: number) {
    const params = new URLSearchParams(searchParams.toString())
    params.set('days', String(value))
    router.push(`/admin/statistics?${params.toString()}`)
  }

  function setTraffic(value: 'all' | 'humans') {
    const params = new URLSearchParams(searchParams.toString())
    params.set('traffic', value)
    router.push(`/admin/statistics?${params.toString()}`)
  }

  // Statistics reset: two-step confirmation (arm, then confirm) so a
  // stray click cannot wipe data. The server action is gated by the
  // 'settings' permission and writes the deleted counts to the audit log.
  const [resetState, setResetState] = useState<'idle' | 'armed' | 'working' | 'done' | 'error'>('idle')
  const [resetResult, setResetResult] = useState<string | null>(null)

  async function handleReset() {
    if (resetState === 'idle') {
      setResetState('armed')
      return
    }
    if (resetState !== 'armed') return
    setResetState('working')
    setResetResult(null)
    try {
      const res = await onReset()
      if (res.success) {
        setResetState('done')
        setResetResult(
          t.statistics.resetDone
            .replace('{events}', String(res.eventsDeleted ?? 0))
            .replace('{geo}', String(res.geoDeleted ?? 0))
            .replace('{products}', String(res.productsReset ?? 0)),
        )
        router.refresh()
      } else {
        setResetState('error')
        setResetResult(res.error ?? t.statistics.resetFailed)
      }
    } catch (e) {
      setResetState('error')
      setResetResult(e instanceof Error ? e.message : t.statistics.resetFailed)
    }
  }

  function exportCsv() {
    const byDate = new Map<
      string,
      { pageViews: number; visitors: number; orders: number; revenue: number; profit: number }
    >()
    for (const p of timeseries) {
      byDate.set(p.date, { pageViews: p.pageViews, visitors: p.visitors, orders: p.orders, revenue: 0, profit: 0 })
    }
    for (const r of revenueSeries) {
      const row = byDate.get(r.date) ?? { pageViews: 0, visitors: 0, orders: 0, revenue: 0, profit: 0 }
      row.revenue = r.revenue
      row.profit = r.profit
      if (row.orders === 0) row.orders = r.orders
      byDate.set(r.date, row)
    }
    const lines = [
      'date,page_views,visitors,orders,revenue_uah,profit_uah',
      ...[...byDate.entries()]
        .sort(([a], [b]) => (a < b ? -1 : 1))
        .map(
          ([d, v]) =>
            `${d},${v.pageViews},${v.visitors},${v.orders},${Math.round(v.revenue)},${Math.round(v.profit)}`,
        ),
    ]
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `statistics-${days}d-${humansOnly ? 'humans' : 'all'}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const cards = [
    { label: t.statistics.cardVisitors, value: formatCount(summary.visitors, locale), icon: Users, tone: 'text-primary', trend: summary.trends.visitors },
    { label: t.statistics.cardPageViews, value: formatCount(summary.pageViews, locale), icon: Eye, tone: 'text-info', trend: summary.trends.pageViews },
    { label: t.statistics.cardProductViews, value: formatCount(summary.productViews, locale), icon: Package, tone: 'text-primary', trend: null },
    { label: t.statistics.cardAddToCart, value: formatCount(summary.addToCarts, locale), icon: ShoppingCart, tone: 'text-warning', trend: null },
    { label: t.statistics.cardOrders, value: formatCount(summary.orders, locale), icon: TrendingUp, tone: 'text-success', trend: summary.trends.orders },
  ]

  const maxViews = Math.max(...topPaths.map((p) => p.views), 1)
  const maxVisits = Math.max(...referrers.map((r) => r.visits), 1)
  const maxCatRevenue = Math.max(...categorySales.map((c) => c.revenue), 1)
  const maxProductRevenue = Math.max(...topProducts.map((p) => p.revenue), 1)
  const totalStatusCount = Math.max(orderStatuses.reduce((s, r) => s + r.count, 0), 1)

  // Humans vs bots pie (pageviews) and top bots.
  const totalBotViews = Math.max(visitorSplit.humans.pageViews + visitorSplit.bots.pageViews, 1)
  const botPieData = [
    {
      name: t.statistics.humansLabel,
      value: visitorSplit.humans.pageViews,
      color: 'var(--color-success)',
    },
    {
      name: t.statistics.botsLabel,
      value: visitorSplit.bots.pageViews,
      color: 'var(--color-warning)',
    },
  ]
  const maxBotHits = Math.max(...topBots.map((b) => b.hits), 1)
  const maxGeoViews = Math.max(
    ...geo.countries.map((g) => g.pageViews),
    ...geo.regions.map((g) => g.pageViews),
    ...geo.cities.map((g) => g.pageViews),
    1,
  )

  // Sales funnel. Values and conversions come from the server
  // (lib/analytics/funnel.ts) so the denominators are comparable units:
  // unique sessions for traffic stages, orders for order stages. Product
  // views per visitor is shown separately as a depth ratio — dividing raw
  // product views by visitors here is what produced "778.8% conversion".
  const FUNNEL_LABELS: Record<string, { label: string; icon: typeof Users }> = {
    visitors: { label: t.statistics.funnelVisitors, icon: Users },
    productViewers: { label: t.statistics.funnelProductViews, icon: Package },
    carts: { label: t.statistics.funnelAddToCart, icon: ShoppingCart },
    orders: { label: t.statistics.funnelOrders, icon: Receipt },
    paidOrders: { label: t.statistics.funnelPaid, icon: CreditCard },
    fulfilledOrders: { label: t.statistics.funnelFulfilled, icon: Truck },
  }
  const funnel = summary.funnel.stages.map((stage) => ({
    ...stage,
    label: FUNNEL_LABELS[stage.key]?.label ?? stage.key,
    icon: FUNNEL_LABELS[stage.key]?.icon ?? Users,
  }))
  // Bars are relative to the funnel entry point, so each step reads as a
  // share of all visitors instead of being rescaled to the largest step.
  const funnelBase = Math.max(funnel[0]?.value ?? 0, 1)

  const weekdayData = weekdays.map((w) => ({
    name: WEEKDAY_LABELS[w.weekday - 1],
    orders: w.orders,
    revenue: w.revenue,
  }))

  return (
    <div className="flex flex-col">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border px-6 py-5">
        <div>
          <h1 className="text-2xl font-semibold text-foreground text-balance">{t.statistics.pageTitle}</h1>
          <p className="text-sm text-muted-foreground">{t.statistics.pageSubtitle}</p>
        </div>
        <div className="flex items-center gap-1 rounded-lg border border-border bg-card p-1">
          {dayOptions(t).map((opt) => (
            <button
              key={opt.value}
              onClick={() => setDays(opt.value)}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                days === opt.value
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-muted'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
        <div className="flex w-full flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 rounded-lg border border-border bg-card p-1">
            <button
              onClick={() => setTraffic('all')}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                !humansOnly
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-muted'
              }`}
            >
              {t.statistics.trafficAll}
            </button>
            <button
              onClick={() => setTraffic('humans')}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                humansOnly
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-muted'
              }`}
            >
              {t.statistics.trafficHumans}
            </button>
          </div>
          <button
            onClick={exportCsv}
            className="rounded-lg border border-border bg-card px-3 py-1.5 text-sm font-medium text-foreground hover:bg-muted"
          >
            {t.statistics.exportCsv}
          </button>
          {canReset && resetState === 'idle' && (
            <button
              onClick={handleReset}
              className="rounded-lg border border-destructive/40 px-3 py-1.5 text-sm font-medium text-destructive hover:bg-destructive/10"
            >
              {t.statistics.resetButton}
            </button>
          )}
          {canReset && resetState === 'armed' && (
            <span className="flex flex-wrap items-center gap-2 text-sm">
              <span className="text-muted-foreground">{t.statistics.resetArmText}</span>
              <button
                onClick={handleReset}
                className="rounded-lg bg-destructive px-3 py-1.5 font-medium text-destructive-foreground"
              >
                {t.statistics.resetConfirmButton}
              </button>
              <button
                onClick={() => setResetState('idle')}
                className="rounded-lg border border-border px-3 py-1.5 font-medium hover:bg-muted"
              >
                {t.statistics.resetCancelButton}
              </button>
            </span>
          )}
          {canReset && resetState === 'working' && (
            <span className="text-sm text-muted-foreground">{t.statistics.resetWorking}</span>
          )}
          {canReset && (resetState === 'done' || resetState === 'error') && resetResult && (
            <span
              className={`text-sm ${resetState === 'done' ? 'text-success' : 'text-destructive'}`}
            >
              {resetResult}{' '}
              <button onClick={() => setResetState('idle')} className="underline">
                {t.statistics.resetDismiss}
              </button>
            </span>
          )}
        </div>
        {canReset && (
          <p className="w-full text-xs text-muted-foreground">{t.statistics.resetClearsNote}</p>
        )}
      </header>

      <div className="grid grid-cols-1 gap-6 p-4 md:p-6">
        {/* Traffic counters */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {cards.map((c) => (
            <div key={c.label} className="rounded-xl border border-border bg-card p-5">
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">{c.label}</p>
                <c.icon className={`size-5 shrink-0 ${c.tone}`} />
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
                <p className="whitespace-nowrap text-2xl font-semibold xl:text-xl 2xl:text-2xl text-foreground">{c.value}</p>
                <TrendBadge value={c.trend} />
              </div>
            </div>
          ))}
        </div>

        {/* Money counters */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          <div className="rounded-xl border border-border bg-card p-5">
            <p className="text-sm text-muted-foreground">{t.statistics.cardRevenuePeriod}</p>
            <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
              <p className="whitespace-nowrap text-2xl font-semibold xl:text-xl 2xl:text-2xl text-foreground">{money(summary.revenue, locale)}</p>
              <TrendBadge value={summary.trends.revenue} />
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {t.statistics.cardRevenueReceived.replace('{sum}', money(summary.receivedRevenue, locale))}
            </p>
          </div>
          <div className="rounded-xl border border-border bg-card p-5">
            <p className="text-sm text-muted-foreground">{t.statistics.cardCost}</p>
            <p className="mt-2 whitespace-nowrap text-2xl font-semibold xl:text-xl 2xl:text-2xl text-foreground">{money(summary.costTotal, locale)}</p>
          </div>
          <div className="rounded-xl border border-border bg-card p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">{t.statistics.cardNetProfit}</p>
              <Wallet className="size-5 shrink-0 text-success" />
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
              <p className="whitespace-nowrap text-2xl font-semibold xl:text-xl 2xl:text-2xl text-success">{money(summary.profit, locale)}</p>
              <TrendBadge value={summary.trends.profit} />
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {t.statistics.marginLabel}: {summary.profitMargin.toFixed(1)}%
            </p>
            {summary.costUnknownItems > 0 && (
              <p className="mt-1 text-xs text-muted-foreground">
                {t.statistics.profitUnknownNote.replace('{count}', String(summary.costUnknownItems))}
              </p>
            )}
          </div>
          <div className="rounded-xl border border-border bg-card p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">{t.statistics.cardAvgCheck}</p>
              <Receipt className="size-5 shrink-0 text-primary" />
            </div>
            <p className="mt-2 whitespace-nowrap text-2xl font-semibold xl:text-xl 2xl:text-2xl text-foreground">
              {money(customers.avgOrderValue, locale)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {t.statistics.avgItemsPerOrderPrefix} {customers.avgItemsPerOrder.toFixed(1)} {t.statistics.avgItemsPerOrderSuffix}
            </p>
          </div>
          <div className="rounded-xl border border-border bg-card p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">{t.statistics.cardAbandonedCarts}</p>
              <ShoppingBag className="size-5 shrink-0 text-warning" />
            </div>
            <p className="mt-2 whitespace-nowrap text-2xl font-semibold xl:text-xl 2xl:text-2xl text-foreground">
              {formatCount(abandoned.count, locale)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {t.statistics.potentialPrefix} {money(abandoned.total, locale)}
            </p>
          </div>
        </div>

        {/* Revenue & profit chart */}
        <div className="rounded-xl border border-border bg-card p-5">
          <h2 className="mb-4 text-lg font-semibold text-foreground">{t.statistics.chartRevenueProfitTitle}</h2>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueSeries} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--color-primary)" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="var(--color-primary)" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="prof" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--color-success)" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="var(--color-success)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis dataKey="date" tickFormatter={(d) => formatDate(String(d), locale)} stroke="var(--color-muted-foreground)" fontSize={12} />
                <YAxis stroke="var(--color-muted-foreground)" fontSize={12} width={68} tickFormatter={(n) => shortCount(Number(n), locale)} />
                <Tooltip
                  contentStyle={tooltipStyle}
                  labelFormatter={(l) => formatDate(String(l), locale)}
                  formatter={(value, name) =>
                    name === t.statistics.seriesOrders ? [Number(value ?? 0), name] : [money(Number(value ?? 0), locale), name]
                  }
                />
                <Area type="monotone" dataKey="revenue" name={t.statistics.seriesRevenue} stroke="var(--color-primary)" fill="url(#rev)" strokeWidth={2} />
                <Area type="monotone" dataKey="profit" name={t.statistics.seriesProfit} stroke="var(--color-success)" fill="url(#prof)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Funnel + order statuses */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-border bg-card p-5">
            <h2 className="mb-4 text-lg font-semibold text-foreground">{t.statistics.funnelTitle}</h2>
            <div className="flex flex-col gap-4">
              {funnel.map((step) => {
                const convFromPrev = step.conversionFromPrev
                return (
                  <div key={step.label} className="flex flex-col gap-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className="flex items-center gap-2 text-foreground">
                        <step.icon className="size-4 text-muted-foreground" />
                        {step.label}
                      </span>
                      <span className="flex items-center gap-2">
                        <span className="font-semibold text-foreground">
                          {formatCount(step.value, locale)}
                        </span>
                        {convFromPrev !== null && (
                          <span
                            className="text-xs text-muted-foreground"
                            title={`${convFromPrev.toFixed(1)}% ${t.statistics.funnelOfPrevSuffix}`}
                          >
                            {convFromPrev.toFixed(1)}%
                          </span>
                        )}
                      </span>
                    </div>
                    <div className="h-3 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary transition-all"
                        style={{ width: `${Math.min(100, (step.value / funnelBase) * 100)}%` }}
                      />
                    </div>
                  </div>
                )
              })}
              <div className="mt-1 flex flex-col gap-1 text-xs text-muted-foreground">
                <p>
                  {t.statistics.conversionOverallPrefix}: {summary.conversionRate.toFixed(2)}% ·{' '}
                  {t.statistics.conversionCartPrefix}: {summary.cartConversion.toFixed(1)}%
                </p>
                {/* Depth, not conversion: product views ÷ visitors is a
                    "per visitor" ratio and is labelled as such. */}
                <p>
                  {t.statistics.funnelDepthLabel}: {summary.productViewsPerVisitor.toFixed(1)} ·{' '}
                  <span className="opacity-80">{t.statistics.funnelDepthHint}</span>
                </p>
                {/* Traffic, funnel and conversion come from client-side
                    browser events (forgeable, no session→order link), so the
                    numbers are approximate, not audited. */}
                <p title={t.statistics.statsApproximateNote}>{t.statistics.statsApproximateNote}</p>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card p-5">
            <h2 className="mb-4 text-lg font-semibold text-foreground">{t.statistics.orderStatusesTitle}</h2>
            <div className="flex flex-col items-center gap-4 sm:flex-row lg:flex-col xl:flex-row">
              <div className="h-48 w-48 shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={orderStatuses}
                      dataKey="count"
                      nameKey="status"
                      innerRadius={50}
                      outerRadius={85}
                      paddingAngle={2}
                    >
                      {orderStatuses.map((s) => (
                        <Cell
                          key={s.status}
                          fill={STATUS_COLORS[s.status] ?? 'var(--color-muted-foreground)'}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={tooltipStyle}
                      formatter={(value, _n, item) => {
                        const v = Number(value ?? 0)
                        const status = String(
                          (item?.payload as { status?: string } | undefined)?.status ?? '',
                        )
                        return [
                          `${v} (${((v / totalStatusCount) * 100).toFixed(0)}%)`,
                          STATUS_LABELS[status] ?? getOrderStatusLabel(status, locale),
                        ]
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex w-full min-w-0 flex-col gap-2">
                {orderStatuses.map((s) => (
                  <div key={s.status} className="flex items-center justify-between gap-2 text-sm">
                    <span className="flex items-center gap-2 text-foreground">
                      <span
                        className="size-2.5 rounded-full"
                        style={{ background: STATUS_COLORS[s.status] ?? 'var(--color-muted-foreground)' }}
                      />
                      {STATUS_LABELS[s.status] ?? getOrderStatusLabel(s.status, locale)}
                    </span>
                    <span className="shrink-0 text-muted-foreground">
                      {s.count} · {money(s.total, locale)}
                    </span>
                  </div>
                ))}
                {orderStatuses.length === 0 && (
                  <p className="text-sm text-muted-foreground">{t.statistics.noOrdersPeriod}</p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Top products + categories */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-border bg-card p-5">
            <h2 className="mb-4 text-lg font-semibold text-foreground">{t.statistics.topProductsTitle}</h2>
            <div className="flex flex-col gap-3">
              {topProducts.map((p, i) => (
                <div key={`${p.productId}-${i}`} className="flex items-center gap-3">
                  <span className="w-5 shrink-0 text-sm font-medium tabular-nums text-muted-foreground">
                    {i + 1}
                  </span>
                  <div className="relative size-10 shrink-0 overflow-hidden rounded-md border border-border bg-muted">
                    {p.image ? (
                      <Image src={p.image || "/placeholder.svg"} alt="" fill sizes="40px" unoptimized={isProxiedMedia(p.image)} className="object-contain p-0.5" />
                    ) : (
                      <Package className="absolute inset-0 m-auto size-4 text-muted-foreground" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground">{p.name}</p>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary"
                        style={{ width: `${(p.revenue / maxProductRevenue) * 100}%` }}
                      />
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-sm font-semibold text-foreground">{money(p.revenue, locale)}</p>
                    <p className="text-xs text-muted-foreground">
                      {p.unitsSold} {t.statistics.unitsSoldSuffix} {money(p.profit, locale)}
                    </p>
                  </div>
                </div>
              ))}
              {topProducts.length === 0 && (
                <p className="text-sm text-muted-foreground">{t.statistics.noSalesPeriod}</p>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card p-5">
            <h2 className="mb-4 text-lg font-semibold text-foreground">{t.statistics.categorySalesTitle}</h2>
            <div className="flex flex-col gap-3">
              {categorySales.map((c) => (
                <div key={c.name} className="flex items-center gap-3">
                  <span className="w-40 shrink-0 truncate text-sm text-foreground">{c.name}</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-info"
                      style={{ width: `${(c.revenue / maxCatRevenue) * 100}%` }}
                    />
                  </div>
                  <span className="w-28 shrink-0 text-right text-sm text-muted-foreground">
                    {money(c.revenue, locale)}
                  </span>
                </div>
              ))}
              {categorySales.length === 0 && (
                <p className="text-sm text-muted-foreground">{t.statistics.noDataPeriod}</p>
              )}
            </div>

            <h2 className="mb-4 mt-8 text-lg font-semibold text-foreground">{t.statistics.weekdayOrdersTitle}</h2>
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weekdayData} margin={{ top: 4, right: 8, left: -24, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
                  <XAxis dataKey="name" stroke="var(--color-muted-foreground)" fontSize={12} />
                  <YAxis stroke="var(--color-muted-foreground)" fontSize={12} allowDecimals={false} />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(value, name) =>
                      name === t.statistics.seriesRevenue ? [money(Number(value ?? 0), locale), name] : [Number(value ?? 0), name]
                    }
                  />
                  <Bar dataKey="orders" name={t.statistics.seriesOrders} fill="var(--color-primary)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Customers + delivery/payment */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="rounded-xl border border-border bg-card p-5">
            <h2 className="mb-4 text-lg font-semibold text-foreground">{t.statistics.customersTitle}</h2>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg border border-border p-3">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Users className="size-4" />
                  <span className="text-xs">{t.statistics.uniqueLabel}</span>
                </div>
                <p className="mt-1 text-xl font-semibold text-foreground">
                  {formatCount(customers.uniqueCustomers, locale)}
                </p>
              </div>
              <div className="rounded-lg border border-border p-3">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <UserPlus className="size-4" />
                  <span className="text-xs">{t.statistics.newLabel}</span>
                </div>
                <p className="mt-1 text-xl font-semibold text-success">
                  {formatCount(customers.newCustomers, locale)}
                </p>
              </div>
              <div className="col-span-2 rounded-lg border border-border p-3">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Repeat className="size-4" />
                  <span className="text-xs">{t.statistics.returningLabel}</span>
                </div>
                <p className="mt-1 text-xl font-semibold text-primary">
                  {formatCount(customers.returningCustomers, locale)}
                </p>
              </div>
            </div>

            <h3 className="mb-2 mt-5 text-sm font-semibold text-foreground">{t.statistics.topCustomersTitle}</h3>
            <div className="flex flex-col gap-2">
              {customers.topCustomers.map((c, i) => (
                <div key={`${c.phone}-${i}`} className="flex items-center justify-between gap-2 text-sm">
                  <span className="min-w-0 truncate text-foreground">{c.name}</span>
                  <span className="shrink-0 text-muted-foreground">
                    {c.orders} {t.statistics.ordersShortSuffix} · {money(c.total, locale)}
                  </span>
                </div>
              ))}
              {customers.topCustomers.length === 0 && (
                <p className="text-sm text-muted-foreground">{t.statistics.noData}</p>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card p-5">
            <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-foreground">
              <Truck className="size-5 text-muted-foreground" />
              {t.statistics.deliveryMethodsTitle}
            </h2>
            <div className="flex flex-col gap-3">
              {deliveryBreakdown.map((d) => {
                const max = Math.max(...deliveryBreakdown.map((x) => x.count), 1)
                return (
                  <div key={d.method} className="flex flex-col gap-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-foreground">{methodLabel(d.method)}</span>
                      <span className="text-muted-foreground">
                        {d.count} · {money(d.total, locale)}
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary"
                        style={{ width: `${(d.count / max) * 100}%` }}
                      />
                    </div>
                  </div>
                )
              })}
              {deliveryBreakdown.length === 0 && (
                <p className="text-sm text-muted-foreground">{t.statistics.noData}</p>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card p-5">
            <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-foreground">
              <CreditCard className="size-5 text-muted-foreground" />
              {t.statistics.paymentMethodsTitle}
            </h2>
            <div className="flex flex-col gap-3">
              {paymentBreakdown.map((p) => {
                const max = Math.max(...paymentBreakdown.map((x) => x.count), 1)
                return (
                  <div key={p.method} className="flex flex-col gap-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-foreground">{methodLabel(p.method)}</span>
                      <span className="text-muted-foreground">
                        {p.count} · {money(p.total, locale)}
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-info"
                        style={{ width: `${(p.count / max) * 100}%` }}
                      />
                    </div>
                  </div>
                )
              })}
              {paymentBreakdown.length === 0 && (
                <p className="text-sm text-muted-foreground">{t.statistics.noData}</p>
              )}
            </div>
          </div>
        </div>

        {/* Traffic chart */}
        <div className="rounded-xl border border-border bg-card p-5">
          <h2 className="mb-4 text-lg font-semibold text-foreground">{t.statistics.trafficDynamicsTitle}</h2>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timeseries} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="views" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--color-primary)" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="var(--color-primary)" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="orders" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--color-success)" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="var(--color-success)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis
                  dataKey="date"
                  tickFormatter={(d) => formatDate(String(d), locale)}
                  stroke="var(--color-muted-foreground)"
                  fontSize={12}
                />
                <YAxis stroke="var(--color-muted-foreground)" fontSize={12} width={68} tickFormatter={(n) => shortCount(Number(n), locale)} />
                <Tooltip contentStyle={tooltipStyle} labelFormatter={(l) => formatDate(String(l), locale)} />
                <Area
                  type="monotone"
                  dataKey="pageViews"
                  name={t.statistics.seriesViews}
                  stroke="var(--color-primary)"
                  fill="url(#views)"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="visitors"
                  name={t.statistics.seriesVisitors}
                  stroke="var(--color-info)"
                  fill="transparent"
                  strokeWidth={2}
                  strokeDasharray="4 3"
                />
                <Area
                  type="monotone"
                  dataKey="orders"
                  name={t.statistics.seriesOrders}
                  stroke="var(--color-success)"
                  fill="url(#orders)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Pages + referrers */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-border bg-card p-5">
            <h2 className="mb-4 text-lg font-semibold text-foreground">{t.statistics.topPagesTitle}</h2>
            <div className="flex flex-col gap-3">
              {topPaths.map((p) => (
                <div key={p.path} className="flex items-center gap-3">
                  {p.product ? (
                    <>
                      <div className="relative size-10 shrink-0 overflow-hidden rounded-md border border-border bg-muted">
                        {p.product.image ? (
                          <Image
                            src={p.product.image}
                            alt=""
                            fill
                            sizes="40px"
                            unoptimized={isProxiedMedia(p.product.image)}
                            className="object-contain p-0.5"
                          />
                        ) : (
                          <Package className="absolute inset-0 m-auto size-4 text-muted-foreground" />
                        )}
                      </div>
                      <a
                        href={p.path}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={p.product.name}
                        className="min-w-0 basis-2/5 shrink-0 truncate text-sm font-medium text-foreground hover:text-primary hover:underline"
                      >
                        {p.product.name}
                      </a>
                    </>
                  ) : (
                    <span
                      className="min-w-0 basis-2/5 shrink-0 break-all font-mono text-sm text-foreground"
                      title={p.path}
                    >
                      {p.path}
                    </span>
                  )}
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${(p.views / maxViews) * 100}%` }}
                    />
                  </div>
                  <span className="w-16 shrink-0 text-right text-sm text-muted-foreground">
                    {formatCount(p.views, locale)}
                  </span>
                </div>
              ))}
              {topPaths.length === 0 && (
                <p className="text-sm text-muted-foreground">{t.statistics.noDataPeriod}</p>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card p-5">
            <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-foreground">
              <Globe className="size-5 text-muted-foreground" />
              {t.statistics.trafficSourcesTitle}
            </h2>
            <div className="flex flex-col gap-3">
              {referrers.map((r) => (
                <div key={r.source} className="flex items-center gap-3">
                  <span
                    className="min-w-0 basis-2/5 shrink-0 break-all text-sm text-foreground"
                    title={sourceLabel(r.source)}
                  >
                    {sourceLabel(r.source)}
                  </span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-info"
                      style={{ width: `${(r.visits / maxVisits) * 100}%` }}
                    />
                  </div>
                  <span className="w-16 shrink-0 text-right text-sm text-muted-foreground">
                    {formatCount(r.visits, locale)}
                  </span>
                </div>
              ))}
              {referrers.length === 0 && (
                <p className="text-sm text-muted-foreground">{t.statistics.noDataPeriod}</p>
              )}
            </div>
          </div>
        </div>

        {/* Humans vs bots + top bots */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-border bg-card p-5">
            <h2 className="mb-4 text-lg font-semibold text-foreground">
              {t.statistics.visitorsDetailTitle}
            </h2>
            <div className="flex flex-col items-center gap-6 sm:flex-row">
              <div className="h-44 w-44 shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={botPieData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={52}
                      outerRadius={80}
                      paddingAngle={3}
                    >
                      {botPieData.map((d) => (
                        <Cell key={d.name} fill={d.color} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex w-full min-w-0 flex-1 flex-col gap-4">
                <div className="flex items-center gap-3">
                  <span
                    className="size-3 shrink-0 rounded-full"
                    style={{ background: 'var(--color-success)' }}
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground">{t.statistics.humansLabel}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatCount(visitorSplit.humans.visitors, locale)} {t.statistics.visitorsLabel} ·{' '}
                      {formatCount(visitorSplit.humans.pageViews, locale)} {t.statistics.pageViewsShort}
                    </p>
                  </div>
                  <span className="ml-auto text-sm font-semibold text-foreground">
                    {botShareLabel(visitorSplit.humans.pageViews, totalBotViews)}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className="size-3 shrink-0 rounded-full"
                    style={{ background: 'var(--color-warning)' }}
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground">{t.statistics.botsLabel}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatCount(visitorSplit.bots.visitors, locale)} {t.statistics.visitorsLabel} ·{' '}
                      {formatCount(visitorSplit.bots.pageViews, locale)} {t.statistics.pageViewsShort}
                    </p>
                  </div>
                  <span className="ml-auto text-sm font-semibold text-foreground">
                    {botShareLabel(visitorSplit.bots.pageViews, totalBotViews)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card p-5">
            <h2 className="mb-4 text-lg font-semibold text-foreground">{t.statistics.topBotsTitle}</h2>
            <div className="flex flex-col gap-3">
              {topBots.map((b) => (
                <div key={b.name} className="flex items-center gap-3">
                  <span className="w-40 shrink-0 truncate text-sm text-foreground">{b.name}</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-warning"
                      style={{ width: `${(b.hits / maxBotHits) * 100}%` }}
                    />
                  </div>
                  <span className="w-16 shrink-0 text-right text-sm text-muted-foreground">
                    {formatCount(b.hits, locale)}
                  </span>
                </div>
              ))}
              {topBots.length === 0 && (
                <p className="text-sm text-muted-foreground">{t.statistics.noDataPeriod}</p>
              )}
            </div>
          </div>
        </div>

        {/* Geography (humans only) */}
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="mb-4 flex items-baseline justify-between gap-3">
            <h2 className="text-lg font-semibold text-foreground">{t.statistics.geoTitle}</h2>
            <p className="text-xs text-muted-foreground">{t.statistics.geoHumansHint}</p>
          </div>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div>
              <h3 className="mb-3 text-sm font-medium text-muted-foreground">
                {t.statistics.geoCountries}
              </h3>
              <div className="flex flex-col gap-2.5">
                {geo.countries.map((g) => (
                  <div key={g.label} className="flex items-center gap-3">
                    <span className="w-24 shrink-0 truncate xl:w-32 text-sm text-foreground">
                      {countryFlag(g.label)} {g.label}
                    </span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary"
                        style={{ width: `${(g.pageViews / maxGeoViews) * 100}%` }}
                      />
                    </div>
                    <span className="w-14 shrink-0 text-right text-sm text-muted-foreground">
                      {formatCount(g.pageViews, locale)}
                    </span>
                  </div>
                ))}
                {geo.countries.length === 0 && (
                  <p className="text-sm text-muted-foreground">{t.statistics.noDataPeriod}</p>
                )}
              </div>
            </div>
            <div>
              <h3 className="mb-3 text-sm font-medium text-muted-foreground">
                {t.statistics.geoRegions}
              </h3>
              <div className="flex flex-col gap-2.5">
                {geo.regions.map((g) => (
                  <div key={g.label} className="flex items-center gap-3">
                    <span className="w-24 shrink-0 truncate xl:w-32 text-sm text-foreground" title={g.label}>
                      {g.label}
                    </span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-info"
                        style={{ width: `${(g.pageViews / maxGeoViews) * 100}%` }}
                      />
                    </div>
                    <span className="w-14 shrink-0 text-right text-sm text-muted-foreground">
                      {formatCount(g.pageViews, locale)}
                    </span>
                  </div>
                ))}
                {geo.regions.length === 0 && (
                  <p className="text-sm text-muted-foreground">{t.statistics.noDataPeriod}</p>
                )}
              </div>
            </div>
            <div>
              <h3 className="mb-3 text-sm font-medium text-muted-foreground">
                {t.statistics.geoCities}
              </h3>
              <div className="flex flex-col gap-2.5">
                {geo.cities.map((g) => (
                  <div key={g.label} className="flex items-center gap-3">
                    <span className="w-24 shrink-0 truncate xl:w-32 text-sm text-foreground" title={g.label}>
                      {g.label}
                    </span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-success"
                        style={{ width: `${(g.pageViews / maxGeoViews) * 100}%` }}
                      />
                    </div>
                    <span className="w-14 shrink-0 text-right text-sm text-muted-foreground">
                      {formatCount(g.pageViews, locale)}
                    </span>
                  </div>
                ))}
                {geo.cities.length === 0 && (
                  <p className="text-sm text-muted-foreground">{t.statistics.noDataPeriod}</p>
                )}
              </div>
            </div>
          </div>
          {geo.unknown.pageViews > 0 && (
            <p className="mt-4 text-xs text-muted-foreground">
              {t.statistics.geoUnknown}: {formatCount(geo.unknown.pageViews, locale)}{' '}
              {t.statistics.pageViewsShort} — {t.statistics.geoUnknownHint}
            </p>
          )}
        </div>

        {/* How the numbers are counted — the accuracy notes. */}
        <div className="rounded-xl border border-border bg-card p-5">
          <p className="text-xs leading-relaxed text-muted-foreground">{t.statistics.qualityNote}</p>
        </div>
      </div>
    </div>
  )
}
