'use client'

import { useEffect, useMemo, useState } from 'react'
import { useAdminTransition } from '@/lib/hooks/use-admin-transition'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  createPromotion,
  updatePromotion,
  generatePromoCode,
  searchTargetProducts,
  type PromotionInput,
} from '@/app/actions/promotions'
import type { Promotion } from '@/lib/db/schema'
import {
  ArrowLeft,
  Ticket,
  Tag,
  RefreshCw,
  Package,
  Layers,
  Globe,
  ListChecks,
  CalendarDays,
  BarChart3,
  Check,
  Sparkles,
} from 'lucide-react'
import { toast } from '@/lib/admin-toast'
import { useAdminI18n } from '@/lib/i18n/admin/context'

type Option = { id: number; name: string | null }

const inputClass =
  'w-full rounded-lg border border-border bg-card px-3 py-2 text-sm text-foreground shadow-sm outline-none placeholder:text-muted-foreground focus:border-violet-400 focus:ring-2 focus:ring-violet-100'
const labelClass = 'mb-1.5 block text-sm font-medium text-foreground'
const cardClass = 'rounded-xl border border-border bg-card p-5 shadow-sm'
const cardTitleClass = 'mb-4 flex items-center gap-2 text-sm font-semibold text-foreground'

function kyivDateStr(d: Date): string {
  // BUGFIX: toISOString() is UTC — between 00:00 and 03:00 Kyiv time "today"
  // showed as yesterday. The shop works in Europe/Kyiv.
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Kyiv',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(d)
}

function todayStr() {
  return kyivDateStr(new Date())
}

function toDateInput(value: Date | string | null | undefined): string {
  if (!value) return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return ''
  return kyivDateStr(d)
}

function asIdList(value: unknown): number[] {
  if (!Array.isArray(value)) return []
  return value.filter((n): n is number => typeof n === 'number' && Number.isFinite(n))
}

export function PromotionForm({
  groups,
  products,
  promotion,
}: {
  groups: Option[]
  products: Option[]
  promotion?: Promotion
}) {
  const { dict: t, locale } = useAdminI18n()
  const router = useRouter()
  const [isPending, startTransition] = useAdminTransition()
  const isEdit = promotion != null

  const [type, setType] = useState<'promocode' | 'discount'>(
    promotion?.type === 'discount' ? 'discount' : 'promocode',
  )
  const [name, setName] = useState(promotion?.name ?? '')
  const [discountType, setDiscountType] = useState<'percentage' | 'fixed'>(
    promotion?.discountType === 'fixed' ? 'fixed' : 'percentage',
  )
  const [discountValue, setDiscountValue] = useState(
    promotion?.discountValue != null ? String(Number(promotion.discountValue)) : '',
  )
  const [promoCode, setPromoCode] = useState(promotion?.promoCode ?? '')

  const [targetType, setTargetType] = useState<'all' | 'groups' | 'products'>(
    promotion?.targetType === 'groups' || promotion?.targetType === 'products'
      ? promotion.targetType
      : 'all',
  )
  const [groupIds, setGroupIds] = useState<number[]>(asIdList(promotion?.targetGroupIds))
  const [productIds, setProductIds] = useState<number[]>(asIdList(promotion?.targetProductIds))

  const [limitUsage, setLimitUsage] = useState(promotion?.usageLimit != null)
  const [usageLimit, setUsageLimit] = useState(
    promotion?.usageLimit != null ? String(promotion.usageLimit) : '',
  )
  const [limitMinOrder, setLimitMinOrder] = useState(promotion?.minOrderAmount != null)
  const [minOrderAmount, setMinOrderAmount] = useState(
    promotion?.minOrderAmount != null ? String(Number(promotion.minOrderAmount)) : '',
  )
  const [noStacking, setNoStacking] = useState(promotion?.noStacking ?? false)
  // Exclude lines whose product.salesType is "wholesale". Retail + both stay eligible.
  const [excludeWholesale, setExcludeWholesale] = useState(promotion?.excludeWholesale ?? false)

  const [startsAt, setStartsAt] = useState(toDateInput(promotion?.startsAt) || todayStr())
  const [hasEnd, setHasEnd] = useState(Boolean(promotion?.endsAt))
  const [endsAt, setEndsAt] = useState(toDateInput(promotion?.endsAt))
  const [isActive, setIsActive] = useState(promotion?.isActive ?? true)

  function toggleId(list: number[], id: number, setter: (v: number[]) => void) {
    setter(list.includes(id) ? list.filter((x) => x !== id) : [...list, id])
  }

  function handleGenerate() {
    startTransition(async () => setPromoCode(await generatePromoCode()))
  }

  const summary = useMemo(() => {
    const rows: { label: string; value: string; done: boolean }[] = []
    rows.push({
      label: t.promotions.summaryTypeLabel,
      value: type === 'promocode' ? t.promotions.summaryTypePromo : t.promotions.summaryTypeDiscount,
      done: true,
    })
    rows.push({ label: t.promotions.summaryNameLabel, value: name || '—', done: !!name.trim() })
    rows.push({
      label: t.promotions.summaryDiscountLabel,
      value: discountValue
        ? discountType === 'percentage'
          ? `${discountValue}%`
          : `${discountValue} ₴`
        : '—',
      done: Number(discountValue) > 0,
    })
    if (type === 'promocode') {
      rows.push({ label: t.promotions.summaryPromoCodeLabel, value: promoCode || '—', done: !!promoCode.trim() })
    }
    rows.push({
      label: t.promotions.summaryScopeLabel,
      value:
        targetType === 'all'
          ? t.promotions.targetAll
          : targetType === 'groups'
            ? `${t.promotions.summaryGroupsPrefix} (${groupIds.length})`
            : `${t.promotions.summaryProductsPrefix} (${productIds.length})`,
      done: targetType === 'all' || (targetType === 'groups' ? groupIds.length > 0 : productIds.length > 0),
    })
    const limits: string[] = []
    if (limitUsage && usageLimit) limits.push(`${t.promotions.summaryLimitUsagePrefix} ${usageLimit}`)
    if (limitMinOrder && minOrderAmount) limits.push(`${t.promotions.summaryLimitMinOrderPrefix} ${minOrderAmount} ₴`)
    if (noStacking) limits.push(t.promotions.summaryNoStacking)
    if (excludeWholesale) limits.push(t.promotions.excludeWholesaleTitle)
    rows.push({
      label: t.promotions.summaryLimitsLabel,
      value: limits.length ? limits.join(', ') : t.promotions.summaryNone,
      done: true,
    })
    rows.push({
      label: t.promotions.summaryDatesLabel,
      value:
        hasEnd && endsAt
          ? `${startsAt} → ${endsAt}`
          : t.promotions.summaryFromNoEnd.replace('{date}', startsAt),
      done: true,
    })
    return rows
  }, [
    t, type, name, discountType, discountValue, promoCode, targetType, groupIds, productIds,
    limitUsage, usageLimit, limitMinOrder, minOrderAmount, noStacking, excludeWholesale,
    startsAt, hasEnd, endsAt,
  ])

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const payload: PromotionInput = {
      type,
      name,
      discountType,
      discountValue: Number(discountValue),
      promoCode: type === 'promocode' ? promoCode : null,
      targetType,
      targetGroupIds: groupIds,
      targetProductIds: productIds,
      usageLimit: limitUsage && usageLimit ? Number(usageLimit) : null,
      minOrderAmount: limitMinOrder && minOrderAmount ? Number(minOrderAmount) : null,
      noStacking,
      excludeWholesale,
      startsAt,
      endsAt: hasEnd && endsAt ? endsAt : null,
      isActive,
    }
    startTransition(async () => {
      const res = isEdit
        ? await updatePromotion(promotion.id, payload)
        : await createPromotion(payload)
      if (res.success) {
        toast.success(isEdit ? t.promotions.toastUpdated : t.promotions.toastCreated)
        router.push('/admin/promotions')
        router.refresh()
      } else {
        toast.error(res.error ?? (isEdit ? t.promotions.toastUpdateError : t.promotions.toastCreateError))
      }
    })
  }

  return (
    <div className="min-h-screen bg-muted/30">
      <header className="flex items-center gap-3 border-b border-border bg-card px-4 sm:px-6 py-4">
        <Link
          href="/admin/promotions"
          className="flex size-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted"
          aria-label={t.promotions.backAria}
        >
          <ArrowLeft className="size-5" />
        </Link>
        <div className="flex-1">
          <h1 className="text-lg font-semibold text-foreground">
            {isEdit ? t.promotions.formTitleEdit : t.promotions.formTitleNew}
          </h1>
          <p className="hidden text-sm text-muted-foreground sm:block">{t.promotions.formSubtitle}</p>
        </div>
        <button
          form="promo-form"
          type="submit"
          disabled={isPending}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-5 py-2 text-sm font-semibold text-white shadow-md shadow-violet-600/25 transition-all hover:shadow-lg hover:brightness-110 disabled:opacity-60"
        >
          {isPending ? t.promotions.saveButtonSaving : t.promotions.saveButtonDefault}
        </button>
      </header>

      <form
        id="promo-form"
        onSubmit={handleSubmit}
        className="mx-auto grid max-w-6xl grid-cols-1 gap-6 px-4 py-6 md:px-6 lg:grid-cols-[minmax(0,1fr)_340px]"
      >
        {/* Левая колонка */}
        <div className="flex min-w-0 flex-col gap-6">
          {/* Основная информация */}
          <section className={cardClass}>
            <h2 className={cardTitleClass}>
              <Tag className="size-4 text-violet-600 dark:text-violet-300" />
              {t.promotions.sectionMainInfo}
            </h2>

            <div className="mb-4 grid gap-3 min-[420px]:grid-cols-2">
              <TypeCard
                active={type === 'promocode'}
                icon={<Ticket className="size-5" />}
                title={t.promotions.typePromoTitle}
                desc={t.promotions.typePromoDesc}
                onClick={() => setType('promocode')}
              />
              <TypeCard
                active={type === 'discount'}
                icon={<Tag className="size-5" />}
                title={t.promotions.typeDiscountTitle}
                desc={t.promotions.typeDiscountDesc}
                onClick={() => setType('discount')}
              />
            </div>

            <div className="mb-4">
              <label className={labelClass} htmlFor="promo-name">
                {t.promotions.nameLabel}
              </label>
              <input
                id="promo-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t.promotions.namePlaceholder}
                className={inputClass}
              />
            </div>

            <div className="grid gap-3 min-[420px]:grid-cols-2">
              <div>
                <label className={labelClass}>{t.promotions.discountTypeLabel}</label>
                <div className="flex rounded-lg border border-border bg-muted p-1">
                  <button
                    type="button"
                    onClick={() => setDiscountType('percentage')}
                    className={`flex-1 rounded-md py-1.5 text-sm font-medium transition-colors ${
                      discountType === 'percentage' ? 'bg-violet-600 text-white' : 'text-muted-foreground'
                    }`}
                  >
                    {t.promotions.discountTypePercent}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDiscountType('fixed')}
                    className={`flex-1 rounded-md py-1.5 text-sm font-medium transition-colors ${
                      discountType === 'fixed' ? 'bg-violet-600 text-white' : 'text-muted-foreground'
                    }`}
                  >
                    {t.promotions.discountTypeFixed}
                  </button>
                </div>
              </div>
              <div>
                <label className={labelClass} htmlFor="promo-value">
                  {t.promotions.discountValueLabel}
                </label>
                <input
                  id="promo-value"
                  type="number"
                  min="0"
                  step="0.01"
                  value={discountValue}
                  onChange={(e) => setDiscountValue(e.target.value)}
                  placeholder={discountType === 'percentage' ? '15' : '300'}
                  className={inputClass}
                />
              </div>
            </div>

            {type === 'promocode' && (
              <div className="mt-4">
                <label className={labelClass} htmlFor="promo-code">
                  {t.promotions.promoCodeLabel}
                </label>
                <div className="flex gap-2">
                  <input
                    id="promo-code"
                    value={promoCode}
                    onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                    placeholder="SPRING15"
                    className={`${inputClass} font-mono uppercase`}
                  />
                  <button
                    type="button"
                    onClick={handleGenerate}
                    className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-violet-200 bg-violet-50 dark:bg-violet-500/15 px-3 text-sm font-medium text-violet-700 dark:text-violet-300 transition-colors hover:bg-violet-100 dark:hover:bg-violet-500/15"
                  >
                    <RefreshCw className="size-4" />
                    {t.promotions.generateButton}
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* Область действия */}
          <section className={cardClass}>
            <h2 className={cardTitleClass}>
              <Globe className="size-4 text-violet-600 dark:text-violet-300" />
              {t.promotions.sectionScope}
            </h2>
            <div className="grid gap-2">
              <RadioRow
                active={targetType === 'all'}
                icon={<Globe className="size-4" />}
                title={t.promotions.scopeAllTitle}
                desc={t.promotions.scopeAllDesc}
                onClick={() => setTargetType('all')}
              />
              <RadioRow
                active={targetType === 'groups'}
                icon={<Layers className="size-4" />}
                title={t.promotions.scopeGroupsTitle}
                desc={t.promotions.scopeGroupsDesc}
                onClick={() => setTargetType('groups')}
              />
              <RadioRow
                active={targetType === 'products'}
                icon={<Package className="size-4" />}
                title={t.promotions.scopeProductsTitle}
                desc={t.promotions.scopeProductsDesc}
                onClick={() => setTargetType('products')}
              />
            </div>

            {targetType === 'groups' && (
              <ChipSelect
                options={groups}
                selected={groupIds}
                onToggle={(id) => toggleId(groupIds, id, setGroupIds)}
                empty={t.promotions.noGroups}
              />
            )}
            {targetType === 'products' && (
              <ProductPicker
                initial={products}
                selected={productIds}
                onToggle={(id) => toggleId(productIds, id, setProductIds)}
                empty={t.promotions.noProducts}
              />
            )}
          </section>

          {/* Ограничения */}
          <section className={cardClass}>
            <h2 className={cardTitleClass}>
              <ListChecks className="size-4 text-violet-600 dark:text-violet-300" />
              {t.promotions.sectionLimits}
            </h2>
            <div className="grid gap-3">
              <CheckRow
                checked={limitUsage}
                onChange={setLimitUsage}
                title={t.promotions.limitUsageTitle}
              >
                {limitUsage && (
                  <input
                    type="number"
                    min="1"
                    required
                    value={usageLimit}
                    onChange={(e) => setUsageLimit(e.target.value)}
                    placeholder={t.promotions.limitUsagePlaceholder}
                    aria-label={t.promotions.limitUsageTitle}
                    className={`${inputClass} mt-2`}
                  />
                )}
              </CheckRow>
              <CheckRow
                checked={limitMinOrder}
                onChange={setLimitMinOrder}
                title={t.promotions.limitMinOrderTitle}
              >
                {limitMinOrder && (
                  <input
                    type="number"
                    min="0"
                    required
                    value={minOrderAmount}
                    onChange={(e) => setMinOrderAmount(e.target.value)}
                    placeholder={t.promotions.limitMinOrderPlaceholder}
                    aria-label={t.promotions.limitMinOrderTitle}
                    className={`${inputClass} mt-2`}
                  />
                )}
              </CheckRow>
              <CheckRow
                checked={noStacking}
                onChange={setNoStacking}
                title={t.promotions.noStackingTitle}
              />
              <CheckRow
                checked={excludeWholesale}
                onChange={setExcludeWholesale}
                title={t.promotions.excludeWholesaleTitle}
              />
            </div>
          </section>

          {/* Сроки действия */}
          <section className={cardClass}>
            <h2 className={cardTitleClass}>
              <CalendarDays className="size-4 text-violet-600 dark:text-violet-300" />
              {t.promotions.sectionDates}
            </h2>
            <div className="grid gap-3 min-[420px]:grid-cols-2">
              <div>
                <label className={labelClass} htmlFor="promo-start">
                  {t.promotions.startDateLabel}
                </label>
                <input
                  id="promo-start"
                  type="date"
                  value={startsAt}
                  onChange={(e) => setStartsAt(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass} htmlFor="promo-end">
                  {t.promotions.endDateLabel}
                </label>
                <input
                  id="promo-end"
                  type="date"
                  value={endsAt}
                  disabled={!hasEnd}
                  required={hasEnd}
                  onChange={(e) => setEndsAt(e.target.value)}
                  className={`${inputClass} disabled:cursor-not-allowed disabled:bg-muted`}
                />
              </div>
            </div>
            <label className="mt-3 flex cursor-pointer items-center gap-2 text-sm text-foreground">
              <input
                type="checkbox"
                checked={hasEnd}
                onChange={(e) => setHasEnd(e.target.checked)}
                className="size-4 rounded border-border text-violet-600 dark:text-violet-300 focus:ring-violet-500"
              />
              {t.promotions.setEndDateLabel}
            </label>
          </section>
        </div>

        {/* Правая колонка */}
        <aside className="flex flex-col gap-6 lg:sticky lg:top-6 lg:self-start">
          <section className={cardClass}>
            <h2 className={cardTitleClass}>
              <Sparkles className="size-4 text-violet-600 dark:text-violet-300" />
              {t.promotions.previewBuyerTitle}
            </h2>
            <div className="overflow-hidden rounded-xl border border-border shadow-sm">
              <div className="relative bg-gradient-to-br from-violet-600 via-purple-600 to-fuchsia-600 px-4 py-5 text-center">
                <div aria-hidden className="pointer-events-none absolute -right-6 -top-6 size-24 rounded-full bg-white/10 blur-xl" />
                <p className="relative text-3xl font-extrabold tracking-tight text-white">
                  {discountValue && Number(discountValue) > 0
                    ? discountType === 'percentage'
                      ? `−${discountValue}%`
                      : `−${discountValue} ₴`
                    : '− %'}
                </p>
                <p className="relative mt-1 truncate text-xs font-medium text-white/80">
                  {name.trim() || t.promotions.namePlaceholder}
                </p>
              </div>
              <div className="bg-card px-4 py-3 text-center">
                {type === 'promocode' ? (
                  <span className="inline-block rounded-lg border-2 border-dashed border-violet-300 bg-violet-50 dark:bg-violet-500/15 px-4 py-1.5 font-mono text-sm font-bold tracking-widest text-violet-700 dark:text-violet-300">
                    {promoCode.trim() || 'PROMO'}
                  </span>
                ) : (
                  <span className="inline-block rounded-full bg-success/15 px-3 py-1 text-xs font-semibold text-success">
                    {t.promotions.summaryTypeDiscount}
                  </span>
                )}
              </div>
            </div>
            <p className="mt-2 text-center text-xs text-muted-foreground">{t.promotions.previewBuyerHint}</p>
          </section>

          <section className={cardClass}>
            <h2 className={cardTitleClass}>
              <ListChecks className="size-4 text-violet-600 dark:text-violet-300" />
              {t.promotions.sectionSummary}
            </h2>
            <ul className="grid grid-cols-1 gap-2.5">
              {summary.map((row) => (
                <li key={row.label} className="flex items-start gap-2 text-sm">
                  <span
                    className={`mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full ${
                      row.done ? 'bg-violet-600 text-white' : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    {row.done && <Check className="size-3" />}
                  </span>
                  <span className="min-w-0 flex-1 text-muted-foreground">{row.label}</span>
                  <span className="max-w-[55%] truncate text-right font-medium text-foreground">
                    {row.value}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <section className={cardClass}>
            <h2 className={cardTitleClass}>
              <BarChart3 className="size-4 text-violet-600 dark:text-violet-300" />
              {t.promotions.sectionUsageStats}
            </h2>
            <div className="grid grid-cols-1 gap-3">
              <StatBox
                label={t.promotions.statAppliedCount}
                value={String(promotion?.usedCount ?? 0)}
              />
              <StatBox
                label={t.promotions.statOrdersTotal}
                value={`${Number(promotion?.totalOrdersAmount ?? 0).toLocaleString(locale === 'ru' ? 'ru-RU' : 'uk-UA').replace(/\u00a0/g, ' ')} ₴`}
              />
              <StatBox
                label={t.promotions.statDiscountTotal}
                value={`${Number(promotion?.totalDiscountAmount ?? 0).toLocaleString(locale === 'ru' ? 'ru-RU' : 'uk-UA').replace(/\u00a0/g, ' ')} ₴`}
              />
            </div>
            <p className="mt-3 text-xs text-muted-foreground">{t.promotions.statsHint}</p>
          </section>
        </aside>
      </form>
    </div>
  )
}

function TypeCard({
  active,
  icon,
  title,
  desc,
  onClick,
}: {
  active: boolean
  icon: React.ReactNode
  title: string
  desc: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center gap-3 rounded-lg border p-3 text-left transition-colors ${
        active ? 'border-violet-600 bg-violet-50 dark:bg-violet-500/15' : 'border-border bg-card hover:border-border'
      }`}
    >
      <span className={active ? 'text-violet-600 dark:text-violet-300' : 'text-muted-foreground'}>{icon}</span>
      <span>
        <span className="block text-sm font-semibold text-foreground">{title}</span>
        <span className="block text-xs text-muted-foreground">{desc}</span>
      </span>
    </button>
  )
}

function RadioRow({
  active,
  icon,
  title,
  desc,
  onClick,
}: {
  active: boolean
  icon: React.ReactNode
  title: string
  desc: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center gap-3 rounded-lg border p-3 text-left transition-colors ${
        active ? 'border-violet-600 bg-violet-50 dark:bg-violet-500/15' : 'border-border bg-card hover:border-border'
      }`}
    >
      <span
        className={`flex size-5 shrink-0 items-center justify-center rounded-full border-2 ${
          active ? 'border-violet-600' : 'border-border'
        }`}
      >
        {active && <span className="size-2.5 rounded-full bg-violet-600" />}
      </span>
      <span className={active ? 'text-violet-600 dark:text-violet-300' : 'text-muted-foreground'}>{icon}</span>
      <span className="flex-1">
        <span className="block text-sm font-medium text-foreground">{title}</span>
        <span className="block text-xs text-muted-foreground">{desc}</span>
      </span>
    </button>
  )
}

function CheckRow({
  checked,
  onChange,
  title,
  children,
}: {
  checked: boolean
  onChange: (v: boolean) => void
  title: string
  children?: React.ReactNode
}) {
  return (
    <div className="rounded-lg border border-border p-3">
      <label className="flex cursor-pointer items-center gap-3 text-sm text-foreground">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="size-4 rounded border-border text-violet-600 dark:text-violet-300 focus:ring-violet-500"
        />
        {title}
      </label>
      {children}
    </div>
  )
}

/** Chips with a server search: the catalog may be far larger than the first options. */
function ProductPicker({
  initial,
  selected,
  onToggle,
  empty,
}: {
  initial: Option[]
  selected: number[]
  onToggle: (id: number) => void
  empty: string
}) {
  const { dict: t } = useAdminI18n()
  const [query, setQuery] = useState('')
  const [known, setKnown] = useState(initial)
  const [found, setFound] = useState<Option[] | null>(null)

  useEffect(() => {
    const q = query.trim()
    if (!q) return
    let stale = false
    const timer = setTimeout(() => {
      searchTargetProducts(q)
        .then((rows) => {
          if (stale) return
          setFound(rows)
          setKnown((prev) => [...prev, ...rows.filter((r) => !prev.some((p) => p.id === r.id))])
        })
        .catch(() => {})
    }, 300)
    return () => {
      stale = true
      clearTimeout(timer)
    }
  }, [query])

  const chosen = known.filter((o) => selected.includes(o.id))
  const listed = query.trim() && found ? found : initial
  return (
    <>
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={t.common.search}
        aria-label={t.common.search}
        className="mt-3 w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-violet-400"
      />
      <ChipSelect
        options={[...chosen, ...listed.filter((o) => !selected.includes(o.id))]}
        selected={selected}
        onToggle={onToggle}
        empty={empty}
      />
    </>
  )
}

function ChipSelect({
  options,
  selected,
  onToggle,
  empty,
}: {
  options: Option[]
  selected: number[]
  onToggle: (id: number) => void
  empty: string
}) {
  if (!options.length) {
    return <p className="mt-3 text-sm text-muted-foreground">{empty}</p>
  }
  return (
    <div className="mt-3 flex max-h-52 flex-wrap gap-2 overflow-y-auto rounded-lg border border-border bg-muted p-3">
      {options.map((o) => {
        const active = selected.includes(o.id)
        return (
          <button
            key={o.id}
            type="button"
            onClick={() => onToggle(o.id)}
            className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
              active
                ? 'bg-violet-600 text-white'
                : 'bg-card text-muted-foreground ring-1 ring-border hover:ring-violet-300'
            }`}
          >
            {o.name || `#${o.id}`}
          </button>
        )
      })}
    </div>
  )
}

function StatBox({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-muted p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-0.5 text-lg font-semibold text-foreground">{value}</p>
    </div>
  )
}
