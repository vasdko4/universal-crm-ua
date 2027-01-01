import type { CSSProperties } from 'react'
import { MaybeLink } from '@/components/shop/blocks/parts'
import { inkOn } from '@/lib/design/color'
import { isBarShown } from '@/lib/design/config'
import { reader, type Values } from '@/lib/design/fields'
import type { Locale } from '@/lib/i18n/config'

/** Strip above the header, set in the constructor. */
export function AnnouncementBar({ bar, locale }: { bar: Values; locale: Locale }) {
  const v = reader(bar, locale)
  const text = v.text('text')
  if (!text || !isBarShown(bar, new Date())) return null
  const own = v.str('tone') === 'custom' ? v.str('color') : ''
  const moving = v.on('moving')
  return (
    <div className="blk-bar" data-tone={own ? 'custom' : v.str('tone')} data-moving={moving || undefined} style={own ? ({ '--blk-bg': own, '--blk-fg': inkOn(own) } as CSSProperties) : undefined}>
      <MaybeLink href={v.str('link')} locale={locale} className="blk-bar-text">
        <span>{text}</span>
        {moving && [1, 2, 3, 4, 5, 6, 7].map((n) => <span key={n} aria-hidden="true">{text}</span>)}
      </MaybeLink>
    </div>
  )
}
