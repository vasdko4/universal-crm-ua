import type { CSSProperties } from 'react'
import sanitizeHtml from 'sanitize-html'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { ArticleCard } from '@/components/shop/article-card'
import { Countdown } from '@/components/shop/blocks/countdown'
import { BlockButton, RichText, Section, type BlockProps } from '@/components/shop/blocks/parts'
import { localizedPath, type Locale } from '@/lib/i18n/config'
import { getPublishedArticles } from '@/lib/shop/articles'
import { RICH_TEXT_SANITIZE_OPTIONS } from '@/lib/shop/sanitize'
import { kyivDayBoundary } from '@/lib/shop/promo-dates'

const columns = (v: BlockProps['v']) => ({ '--blk-cols': v.num('columns') }) as CSSProperties

export function TextBlock({ v, locale }: BlockProps) {
  const title = v.text('title')
  const text = v.text('text')
  if (!title && !text) return null
  return (
    <Section title={title}>
      <RichText text={text} className="blk-long" />
      <div className="blk-actions mt-5 empty:hidden"><BlockButton v={v} locale={locale} /></div>
    </Section>
  )
}

/** Markup of the owner; scripts, styles and frames never get through. */
export function HtmlBlock({ v }: BlockProps) {
  const html = sanitizeHtml(v.text('html'), HTML_OPTIONS)
  if (!html.trim()) return null
  return (
    <Section title={v.text('title')}>
      <div className="blk-html" dangerouslySetInnerHTML={{ __html: html }} />
    </Section>
  )
}
const HTML_OPTIONS: sanitizeHtml.IOptions = {
  ...RICH_TEXT_SANITIZE_OPTIONS,
  allowedTags: [...(RICH_TEXT_SANITIZE_OPTIONS.allowedTags || []), 'details', 'summary'],
  allowedAttributes: { ...RICH_TEXT_SANITIZE_OPTIONS.allowedAttributes, img: ['src', 'alt', 'width', 'height', 'loading'], td: ['colspan', 'rowspan'], th: ['colspan', 'rowspan', 'scope'], details: ['open'], '*': ['class', 'title'] },
}

export function StepsBlock({ v, items }: BlockProps) {
  const shown = items.filter((i) => i.text('title') || i.text('text'))
  if (shown.length === 0) return null
  return (
    <Section title={v.text('title')}>
      <ol className="blk-grid" style={columns(v)}>
        {shown.map((item, i) => (
          <li key={i} className="flex flex-col gap-2">
            <span className="blk-step" aria-hidden="true">{i + 1}</span>
            <h3 className="text-base font-bold text-foreground">{item.text('title')}</h3>
            <p className="text-sm leading-relaxed text-muted-foreground">{item.text('text')}</p>
          </li>
        ))}
      </ol>
    </Section>
  )
}

export function TickerBlock({ v, items }: BlockProps) {
  const phrases = items.map((i) => i.text('title')).filter(Boolean)
  if (phrases.length === 0) return null
  // Enough copies for a wide screen, then the same again for the seamless loop.
  const line = Array.from({ length: Math.ceil(12 / phrases.length) }, () => phrases).flat()
  return (
    <div className="blk-ticker" data-big={v.on('big') || undefined} style={{ '--blk-speed': `${v.str('speed')}s` } as CSSProperties}>
      <p className="sr-only">{phrases.join('. ')}</p>
      {[0, 1].map((copy) => (
        <div key={copy} className="blk-ticker-track" aria-hidden="true">
          {line.map((text, i) => <span key={i}>{text}</span>)}
        </div>
      ))}
    </div>
  )
}

export function CountdownBlock({ v, locale }: BlockProps) {
  const day = v.str('until')
  const end = day ? kyivDayBoundary(day, true) : null
  if (!end || end <= new Date()) return null
  return (
    <Countdown until={end.toISOString()} locale={locale}>
      <div className="flex flex-col gap-2">
        {v.text('title') && <h2 className="blk-title">{v.text('title')}</h2>}
        {v.text('text') && <p className="text-base text-muted-foreground">{v.text('text')}</p>}
      </div>
      <BlockButton v={v} locale={locale} />
    </Countdown>
  )
}

export function CtaBlock({ v, locale }: BlockProps) {
  if (!v.text('title') && !v.text('text')) return null
  return (
    <Section linkLabel={v.text('title')}>
      <div className="blk-cta">
        <div className="flex max-w-2xl flex-col gap-2">
          {v.text('title') && <h2 className="blk-title">{v.text('title')}</h2>}
          {v.text('text') && <p className="text-base text-muted-foreground">{v.text('text')}</p>}
        </div>
        <div className="flex flex-wrap gap-3">
          <BlockButton v={v} locale={locale} />
          <BlockButton v={v} locale={locale} quiet text="button2" link="link2" />
        </div>
      </div>
    </Section>
  )
}

export function SpacerBlock({ v }: BlockProps) {
  return (
    <div className="mx-auto flex max-w-7xl items-center px-3 sm:px-4 lg:px-8" style={{ height: v.num('size') }}>
      {v.on('line') && <hr className="w-full border-border" />}
    </div>
  )
}

const ARTICLES: Record<Locale, { title: string; all: string; minutes: string }> = {
  uk: { title: 'Корисні статті', all: 'Усі статті', minutes: 'хв' },
  ru: { title: 'Полезные статьи', all: 'Все статьи', minutes: 'мин' },
}

export async function ArticlesBlock({ v, locale }: BlockProps) {
  const articles = (await getPublishedArticles({ locale })).slice(0, v.num('count'))
  if (articles.length === 0) return null
  const t = ARTICLES[locale]
  return (
    <Section
      title={v.text('title') || t.title}
      link={
        <Link href={localizedPath('/articles', locale)} className="tpl-head-link flex items-center gap-1 text-sm font-medium text-primary hover:underline">
          {t.all} <ArrowRight className="size-4" />
        </Link>
      }
    >
      <div className="blk-grid" style={{ '--blk-cols': 3 } as CSSProperties}>
        {articles.map((a) => <ArticleCard key={a.id} article={a} minutesLabel={t.minutes} locale={locale} />)}
      </div>
    </Section>
  )
}
