import type { CSSProperties, ReactNode } from 'react'
import { BLOCK_DEFS, isPlain, type Block } from '@/lib/design/blocks'
import { inkOn } from '@/lib/design/color'
import type { Locale } from '@/lib/i18n/config'

/** Said in the preview in place of a block that has nothing to show yet. */
const emptyNote = (block: Block, locale: Locale) =>
  locale === 'ru' ? `${BLOCK_DEFS[block.type].label[1]}: пока нечего показать` : `${BLOCK_DEFS[block.type].label[0]}: поки немає що показати`

/**
 * Background, spacing, width and audience of a block. A block nobody restyled
 * goes to the page without a wrapper, exactly as the template prints it; the
 * preview always needs one, to know which block was clicked.
 */
export function BlockFrame({ block, preview, locale, children }: { block: Block; preview: boolean; locale: Locale; children: ReactNode }) {
  if (isPlain(block) && !preview) return children
  const { look } = block
  const custom = look.bg === 'custom' && typeof look.bgColor === 'string' && look.bgColor ? look.bgColor : null
  const photo = look.bg === 'photo' && typeof look.bgImage === 'string' ? look.bgImage : ''
  const style = {
    ...(custom && { '--blk-bg': custom, '--blk-fg': inkOn(custom) }),
    ...(photo && { '--blk-photo': `url(${JSON.stringify(photo)})`, '--blk-shade': `${look.bgShade}%` }),
  } as CSSProperties
  const flag = (key: string) => (look[key] ? String(look[key]) : undefined)
  return (
    <div
      id={flag('anchor')}
      className="blk"
      data-block={preview ? block.id : undefined}
      data-empty={preview ? emptyNote(block, locale) : undefined}
      data-bg={(look.bg === 'custom' && !custom) || (look.bg === 'photo' && !photo) ? undefined : flag('bg')}
      data-boxed={flag('boxed')}
      data-pad={flag('pad')}
      data-pad-mobile={flag('padMobile')}
      data-cols-mobile={flag('colsMobile')}
      data-title={flag('titleSize')}
      data-width={flag('width')}
      data-center={flag('center')}
      data-device={flag('device')}
      style={custom || photo ? style : undefined}
    >
      {children}
    </div>
  )
}
