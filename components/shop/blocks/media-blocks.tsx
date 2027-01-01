import type { CSSProperties } from 'react'
import { BlockButton, MaybeLink, Photo, RichText, Section, type BlockProps } from '@/components/shop/blocks/parts'
import { VideoPlayer } from '@/components/shop/blocks/video-player'
import { HomeHeroCarousel } from '@/components/shop/home-hero-carousel'
import { youtubeId } from '@/lib/design/video'
import { localizedPath } from '@/lib/i18n/config'
import { cn } from '@/lib/utils'

const shade = (percent: number) => ({ '--blk-shade': `${percent}%` }) as CSSProperties
const grid = (v: BlockProps['v'], ratio?: string) =>
  ({ '--blk-cols': v.num('columns'), ...(ratio ? { '--blk-ratio': ratio } : {}) }) as CSSProperties

export function BannerBlock({ v, locale }: BlockProps) {
  const image = v.str('image')
  const phone = v.str('mobileImage')
  const title = v.text('title')
  return (
    <section className="tpl-section blk-in blk-banner-wrap mx-auto max-w-7xl px-3 py-4 sm:px-4 lg:px-8 lg:py-8">
      <div className="blk-banner" data-height={v.str('height')} data-place={v.str('place')} data-photo={Boolean(image)} style={shade(v.num('shade'))}>
        {image && <Photo src={image} sizes="100vw" className={cn(phone && 'max-sm:hidden')} />}
        {phone && image && <Photo src={phone} sizes="100vw" className="sm:hidden" />}
        <div className="blk-banner-text">
          {v.text('eyebrow') && <p className="text-sm font-semibold opacity-90">{v.text('eyebrow')}</p>}
          {title && <h2 className="blk-title">{title}</h2>}
          {v.text('text') && <RichText text={v.text('text')} className="max-w-xl opacity-95" />}
          <BlockButton v={v} locale={locale} />
        </div>
      </div>
    </section>
  )
}

export function TilesBlock({ v, items, locale }: BlockProps) {
  const shown = items.filter((i) => i.str('image') || i.text('title'))
  if (shown.length === 0) return null
  return (
    <Section title={v.text('title')}>
      <div className="blk-grid" style={{ ...grid(v, v.str('ratio')), ...shade(v.num('shade')) }}>
        {shown.map((item, i) => (
          <MaybeLink key={i} href={item.str('link')} locale={locale} className="blk-tile group" label={item.text('title') || undefined}>
            {item.str('image') && <Photo src={item.str('image')} sizes="(max-width: 640px) 100vw, 33vw" className="transition-transform duration-500 group-hover:scale-[1.04]" />}
            {(item.text('title') || item.text('text')) && (
              <span className="blk-tile-text">
                <span className="block text-lg font-bold leading-tight">{item.text('title')}</span>
                {item.text('text') && <span className="mt-1 block text-sm opacity-90">{item.text('text')}</span>}
              </span>
            )}
          </MaybeLink>
        ))}
      </div>
    </Section>
  )
}

export function SliderBlock({ items, locale }: BlockProps) {
  const tones = ['catalog', 'delivery', 'pay', 'warranty'] as const
  const slides = items
    .filter((i) => i.str('image') || i.text('title'))
    .map((i, n) => ({
      badge: i.text('eyebrow'),
      title: i.text('title'),
      text: i.text('text'),
      cta: i.text('button'),
      href: i.str('link').startsWith('/') ? localizedPath(i.str('link'), locale) : i.str('link') || localizedPath('/catalog', locale),
      tone: tones[n % tones.length],
      image: i.str('image'),
    }))
  return slides.length > 0 && <HomeHeroCarousel slides={slides} />
}

export function MediaBlock({ v, locale }: BlockProps) {
  const image = v.str('image')
  return (
    <Section linkLabel={v.text('title')}>
      <div className="blk-media" data-right={v.on('right') || undefined} data-photo={Boolean(image)}>
        {image && (
          <div className="blk-photo" style={{ '--blk-ratio': v.str('ratio') } as CSSProperties}>
            <Photo src={image} alt={v.text('title')} sizes="(max-width: 1024px) 100vw, 50vw" />
          </div>
        )}
        <div className="flex flex-col items-start gap-4">
          {v.text('eyebrow') && <p className="text-sm font-semibold text-primary">{v.text('eyebrow')}</p>}
          {v.text('title') && <h2 className="blk-title">{v.text('title')}</h2>}
          <RichText text={v.text('text')} />
          <BlockButton v={v} locale={locale} />
        </div>
      </div>
    </Section>
  )
}

export function GalleryBlock({ v, items, locale }: BlockProps) {
  const shown = items.filter((i) => i.str('image'))
  if (shown.length === 0) return null
  const scroll = v.str('view') === 'scroll'
  return (
    <Section title={v.text('title')}>
      <div className={scroll ? 'blk-scroll' : 'blk-grid blk-grid-phone2'} style={grid(v, v.str('ratio'))}>
        {shown.map((item, i) => (
          <MaybeLink key={i} href={item.str('link')} locale={locale} className="group block" label={item.text('caption') || undefined}>
            <span className="blk-photo block">
              <Photo src={item.str('image')} alt={item.text('caption')} sizes="(max-width: 640px) 50vw, 25vw" className="transition-transform duration-500 group-hover:scale-[1.03]" />
            </span>
            {item.text('caption') && <span className="mt-2 block text-sm text-muted-foreground">{item.text('caption')}</span>}
          </MaybeLink>
        ))}
      </div>
    </Section>
  )
}

export function VideoBlock({ v, locale }: BlockProps) {
  const id = youtubeId(v.str('url'))
  if (!id) return null
  const title = v.text('title')
  return (
    <Section title={title} linkLabel="YouTube">
      {v.text('text') && <RichText text={v.text('text')} className="mb-5 max-w-3xl" />}
      <VideoPlayer id={id} title={title || 'YouTube'} cover={v.str('image')} label={locale === 'ru' ? 'Смотреть видео' : 'Дивитися відео'} />
    </Section>
  )
}

export function LogosBlock({ v, items, locale }: BlockProps) {
  const shown = items.filter((i) => i.str('image'))
  if (shown.length === 0) return null
  const logos = (copy: number) =>
    shown.map((item, i) => (
      <MaybeLink key={`${copy}-${i}`} href={copy ? '' : item.str('link')} locale={locale} className="blk-logo" label={item.text('caption') || undefined}>
        <Photo src={item.str('image')} alt={copy ? '' : item.text('caption')} sizes="160px" className="object-contain" />
      </MaybeLink>
    ))
  return (
    <Section title={v.text('title')}>
      <div className="blk-logos" data-moving={v.on('moving') || undefined} data-gray={v.on('gray') || undefined}>
        <div className="blk-logos-track">{logos(0)}</div>
        {v.on('moving') && <div className="blk-logos-track" aria-hidden="true">{logos(1)}</div>}
      </div>
    </Section>
  )
}
