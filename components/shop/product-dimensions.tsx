'use client'

import { useState } from 'react'
import { CircleAlert, CircleCheck } from 'lucide-react'
import { useI18n } from '@/lib/i18n/client'
import { fits, sideLabel, SIZE_SIDES, type Dimensions, type Side } from '@/lib/shop/dimensions'

/** A piece of furniture as a box with its sizes, and whether it fits the free place of the customer. */
export function ProductDimensions({ sizes }: { sizes: Dimensions }) {
  const { dict, locale } = useI18n()
  const t = dict.product
  const lang = locale === 'ru' ? 'ru' : 'uk'
  const sides = SIZE_SIDES.filter((s) => sizes[s])
  const [space, setSpace] = useState<Partial<Record<Side, string>>>({})
  const result = fits(sizes, Object.fromEntries(sides.map((s) => [s, Number((space[s] ?? '').replace(',', '.')) || 0])))
  const number = new Intl.NumberFormat(lang === 'ru' ? 'ru-RU' : 'uk-UA')
  const cm = (side: Side) => `${number.format(sizes[side]!)} ${t.cm}`

  return (
    <section className="tpl-sizes mt-6 grid gap-6 rounded-2xl border border-border bg-card p-4 sm:p-6 md:grid-cols-2 lg:mt-12">
      <div>
        <h2 className="text-lg font-bold tracking-tight text-foreground lg:text-2xl">{t.sizesTitle}</h2>
        <Box sizes={sizes} label={cm} />
        <dl className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-sm">
          {sides.map((s) => (
            <div key={s} className="flex gap-1.5">
              <dt className="text-muted-foreground">{sideLabel(s, lang)}:</dt>
              <dd className="font-semibold tabular-nums text-foreground">{cm(s)}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="flex flex-col gap-4 md:border-l md:border-border md:pl-6">
        <div>
          <h3 className="text-base font-semibold text-foreground lg:text-lg">{t.fitTitle}</h3>
          <p className="mt-1 text-sm text-muted-foreground">{t.fitHint}</p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {sides.map((s) => (
            <label key={s} className="flex flex-col gap-1 text-sm text-muted-foreground">
              {sideLabel(s, lang)}, {t.cm}
              <input
                type="text" inputMode="decimal" maxLength={6} value={space[s] ?? ''}
                onChange={(e) => setSpace((now) => ({ ...now, [s]: e.target.value.replace(/[^\d.,]/g, '') }))}
                className="h-11 rounded-lg border border-input bg-background px-3 text-base text-foreground focus-visible:outline-2 focus-visible:outline-ring"
              />
            </label>
          ))}
        </div>
        <p role="status" className="min-h-12 text-sm text-foreground">
          {result.compared > 0 && (
            <span className="flex items-start gap-2 rounded-lg bg-muted/60 px-3 py-2.5">
              {result.tight.length > 0
                ? <><CircleAlert className="size-5 shrink-0 text-destructive" aria-hidden="true" /> {t.fitNo} {result.tight.map((s) => sideLabel(s, lang).toLowerCase()).join(', ')}</>
                : <><CircleCheck className="size-5 shrink-0 text-primary" aria-hidden="true" /> {result.compared === sides.length ? t.fitYes : t.fitPart}</>}
            </span>
          )}
        </p>
      </div>
    </section>
  )
}

/** Proportions follow the real piece; very flat or long ones are kept readable. */
function Box({ sizes, label }: { sizes: Dimensions; label: (side: Side) => string }) {
  const across: Side = sizes.width || !sizes.length ? 'width' : 'length'
  const back: Side = sizes.depth || across === 'length' || !sizes.length ? 'depth' : 'length'
  const real = [sizes[across] ?? 100, sizes.height ?? 60, sizes[back] ?? 50]
  const top = Math.max(...real)
  const [w, h, d] = real.map((v) => Math.max(0.16, v / top))
  const scale = Math.min(190 / (w + d * 0.45), 130 / (h + d * 0.3))
  const [W, H, DX, DY] = [w * scale, h * scale, d * 0.45 * scale, d * 0.3 * scale]
  const x = (300 - W - DX) / 2
  const y = 24 + DY
  const line = 'fill-none stroke-muted-foreground'
  return (
    <svg viewBox="0 0 300 200" className="mx-auto mt-3 w-full max-w-sm" aria-hidden="true">
      <g className="stroke-primary" strokeWidth="1.5" strokeLinejoin="round">
        <path d={`M${x} ${y}h${W}v${H}h${-W}z`} className="fill-primary/10" />
        <path d={`M${x} ${y}l${DX} ${-DY}h${W}l${-DX} ${DY}z`} className="fill-primary/5" />
        <path d={`M${x + W} ${y}l${DX} ${-DY}v${H}l${-DX} ${DY}z`} className="fill-primary/20" />
      </g>
      <g className={line} strokeWidth="1">
        {sizes[across] && <path d={`M${x} ${y + H + 6}v8m0 -4h${W}m0 -4v8`} />}
        {sizes.height && <path d={`M${x - 6} ${y}h-8m4 0v${H}m-4 0h8`} />}
        {sizes[back] && <path d={`M${x + W + 7} ${y + H + 2}l${DX} ${-DY}`} />}
      </g>
      <g className="fill-foreground text-[12px] font-semibold">
        {sizes[across] && <text x={x + W / 2} y={y + H + 29} textAnchor="middle">{label(across)}</text>}
        {sizes.height && <text x={x - 16} y={y + H / 2 + 4} textAnchor="end">{label('height')}</text>}
        {sizes[back] && <text x={x + W + DX / 2 + 13} y={y + H - DY / 2 + 12}>{label(back)}</text>}
      </g>
    </svg>
  )
}
