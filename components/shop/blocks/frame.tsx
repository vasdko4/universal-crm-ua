import type { CSSProperties, ReactNode } from 'react'
import { BLOCK_DEFS, isPlain, type Block } from '@/lib/design/blocks'
import { inkOn } from '@/lib/design/color'
import type { Locale } from '@/lib/i18n/config'

/** Said in the preview in place of a block that has nothing to show yet; buyers get no such line. */
function emptyNote(block: Block, locale: Locale) {
  const { label, needs } = BLOCK_DEFS[block.type]
  const lang = locale === 'ru' ? 1 : 0
  const text = lang ? 'пока нечего показать. Покупатели этой строки не видят.' : 'поки немає що показати. Покупці цього рядка не бачать.'
  return `${label[lang]}: ${text}${needs ? ` ${needs[lang]}.` : ''}`
}

/**
 * Background, spacing, width and audience of a block. A block nobody restyled
 * goes to the page without a wrapper, exactly as the template prints it. The
 * preview always needs one, to know which block was clicked, and so does the
 * statistics of a page built in the constructor.
 */
export function BlockFrame({ block, preview, locale, counted = true, children }: {
  block: Block
  preview: boolean
  locale: Locale
  /** False for the page of the template nobody rebuilt: its blocks are not counted and stay without a wrapper. */
  counted?: boolean
  children: ReactNode
}) {
  const own = counted && block.type !== 'content'
  if (isPlain(block) && !preview && !own) return children
  const { look } = block
  const custom = look.bg === 'custom' && typeof look.bgColor === 'string' && look.bgColor ? look.bgColor : null
  const photo = look.bg === 'photo' && typeof look.bgImage === 'string' ? look.bgImage : ''
  const style = {
    ...(custom && { '--blk-bg': custom, '--blk-fg': inkOn(custom) }),
    ...(look.colsTablet && { '--blk-cols-tablet': look.colsTablet }),
    ...(photo && { '--blk-photo': `url(${JSON.stringify(photo)})`, '--blk-shade': `${look.bgShade}%` }),
  } as CSSProperties
  const flag = (key: string) => (look[key] ? String(look[key]) : undefined)
  return (
    <div
      id={flag('anchor')}
      className="blk"
      data-block={preview ? block.id : undefined}
      data-stat={own && !preview ? block.id : undefined}
      data-empty={preview ? emptyNote(block, locale) : undefined}
      data-bg={(look.bg === 'custom' && !custom) || (look.bg === 'photo' && !photo) ? undefined : flag('bg')}
      data-boxed={flag('boxed')}
      data-pad={flag('pad')}
      data-pad-mobile={flag('padMobile')}
      data-cols-mobile={flag('colsMobile')}
      data-cols-tablet={flag('colsTablet')}
      data-title={flag('titleSize')}
      data-width={flag('width')}
      data-center={flag('center')}
      data-device={flag('device')}
      style={Object.keys(style).length > 0 ? style : undefined}
    >
      {children}
    </div>
  )
}
