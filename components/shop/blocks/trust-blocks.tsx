import type { CSSProperties } from 'react'
import Link from 'next/link'
import {
  Award, CheckCircle2, ChevronDown, Clock, CreditCard, Gift, Headphones, Heart, Leaf, Mail, MapPin, Package, Percent,
  Phone, RefreshCw, ShieldCheck, Smile, Star, Truck, Wrench, Zap, type LucideIcon,
} from 'lucide-react'
import { MaybeLink, RichText, Section, SmartLink, type BlockProps } from '@/components/shop/blocks/parts'
import { JsonLd } from '@/components/shop/json-ld'
import { formatWorkingHours } from '@/components/shop/site-footer'
import { getBestReviews } from '@/lib/design/reviews'
import { localizedPath, type Locale } from '@/lib/i18n/config'
import { getStoreSettingsInternal } from '@/lib/store-settings'

const ICONS: Record<string, LucideIcon> = {
  truck: Truck, shield: ShieldCheck, card: CreditCard, headphones: Headphones, gift: Gift, star: Star, heart: Heart, leaf: Leaf,
  clock: Clock, refresh: RefreshCw, percent: Percent, map: MapPin, award: Award, package: Package, wrench: Wrench, zap: Zap,
  smile: Smile, check: CheckCircle2,
}
const columns = (v: BlockProps['v']) => ({ '--blk-cols': v.num('columns') }) as CSSProperties

export function FeaturesBlock({ v, items, locale }: BlockProps) {
  const shown = items.filter((i) => i.text('title') || i.text('text'))
  if (shown.length === 0) return null
  return (
    <Section title={v.text('title')}>
      <div className="blk-grid" style={columns(v)}>
        {shown.map((item, i) => {
          const Icon = ICONS[item.str('icon')] ?? CheckCircle2
          return (
            <MaybeLink key={i} href={item.str('link')} locale={locale} className="blk-card flex flex-col gap-3 p-5">
              <span className="flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary"><Icon className="size-6" aria-hidden="true" /></span>
              <h3 className="text-base font-bold text-foreground">{item.text('title')}</h3>
              {item.text('text') && <p className="text-sm leading-relaxed text-muted-foreground">{item.text('text')}</p>}
            </MaybeLink>
          )
        })}
      </div>
    </Section>
  )
}

export function StatsBlock({ v, items }: BlockProps) {
  const shown = items.filter((i) => i.str('number'))
  if (shown.length === 0) return null
  return (
    <Section title={v.text('title')}>
      <dl className="blk-grid blk-grid-phone2" style={columns(v)}>
        {shown.map((item, i) => (
          <div key={i} className="flex flex-col-reverse justify-end gap-1 text-center">
            <dt className="text-sm text-muted-foreground">{item.text('caption')}</dt>
            <dd className="blk-number">{item.str('number')}</dd>
          </div>
        ))}
      </dl>
    </Section>
  )
}

export function FaqBlock({ v, items }: BlockProps) {
  const shown = items.map((i) => ({ q: i.text('title'), a: i.text('text') })).filter((i) => i.q && i.a)
  if (shown.length === 0) return null
  return (
    <Section title={v.text('title')}>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: shown.map(({ q, a }) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
        }}
      />
      <div className="blk-faq">
        {shown.map(({ q, a }, i) => (
          <details key={i} className="blk-card group px-5">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-semibold text-foreground [&::-webkit-details-marker]:hidden">
              {q}
              <ChevronDown className="size-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden="true" />
            </summary>
            <RichText text={a} className="pb-5 text-sm" />
          </details>
        ))}
      </div>
    </Section>
  )
}

const WORDS: Record<Locale, { reviews: string; about: string; of: string; contacts: string; map: string }> = {
  uk: { reviews: 'Відгуки покупців', about: 'Про товар', of: 'з 5', contacts: 'Контакти', map: 'Показати на карті' },
  ru: { reviews: 'Отзывы покупателей', about: 'О товаре', of: 'из 5', contacts: 'Контакты', map: 'Показать на карте' },
}

export async function ReviewsBlock({ v, locale }: BlockProps) {
  const reviews = await getBestReviews(v.num('count'), v.on('best') ? 4 : 1, locale)
  if (reviews.length === 0) return null
  const t = WORDS[locale]
  return (
    <Section title={v.text('title') || t.reviews}>
      <div className={v.str('view') === 'scroll' ? 'blk-scroll blk-scroll-wide' : 'blk-grid'} style={{ '--blk-cols': 3 } as CSSProperties}>
        {reviews.map((r) => (
          <figure key={r.id} className="blk-card flex flex-col gap-3 p-5">
            <div className="flex gap-0.5 text-warning" role="img" aria-label={`${r.rating} ${t.of}`}>
              {[1, 2, 3, 4, 5].map((n) => <Star key={n} className={n <= r.rating ? 'size-4 fill-current' : 'size-4 text-border'} aria-hidden="true" />)}
            </div>
            <blockquote className="line-clamp-6 flex-1 text-sm leading-relaxed text-foreground">{r.body}</blockquote>
            <figcaption className="text-sm">
              <b className="block text-foreground">{r.author}</b>
              <Link href={localizedPath(`/product/${r.slug}`, locale)} className="line-clamp-1 text-muted-foreground hover:text-primary">{t.about}: {r.product}</Link>
            </figcaption>
          </figure>
        ))}
      </div>
    </Section>
  )
}

export async function ContactsBlock({ v, locale }: BlockProps) {
  const { contact } = await getStoreSettingsInternal()
  const t = WORDS[locale]
  const phones = contact.phones.filter((p) => p.trim())
  const address = contact.address?.trim()
  const email = contact.widget.channels.email.value.trim()
  const hours = contact.workingHours ? formatWorkingHours(contact.workingHours, locale) : []
  const row = 'flex items-start gap-3 text-base text-foreground'
  return (
    <Section title={v.text('title') || t.contacts}>
      <div className="grid gap-8 lg:grid-cols-2">
        <RichText text={v.text('text')} className="empty:hidden" />
        <ul className="flex flex-col gap-4">
          {phones.map((p) => (
            <li key={p} className={row}><Phone className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" /><a href={`tel:${p.replace(/\s/g, '')}`} className="font-semibold hover:underline">{p}</a></li>
          ))}
          {email && <li className={row}><Mail className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" /><a href={`mailto:${email}`} className="hover:underline">{email}</a></li>}
          {address && (
            <li className={row}>
              <MapPin className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
              <span>
                {address}
                {v.str('map') && <SmartLink href={v.str('map')} locale={locale} className="block text-sm font-medium text-primary hover:underline">{t.map}</SmartLink>}
              </span>
            </li>
          )}
          {hours.length > 0 && (
            <li className={row}>
              <Clock className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
              <span>{hours.map((h) => <span key={h.label} className="block">{h.label}: {h.value}</span>)}</span>
            </li>
          )}
        </ul>
      </div>
    </Section>
  )
}
