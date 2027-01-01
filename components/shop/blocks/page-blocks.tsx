import type { ReactNode } from 'react'
import { DesignBlock } from '@/components/shop/blocks'
import { BlockFrame } from '@/components/shop/blocks/frame'
import { isShown } from '@/lib/design/blocks'
import { getDesign } from '@/lib/design/current'
import type { PageKey } from '@/lib/design/pages'
import type { Locale } from '@/lib/i18n/config'

/** Blocks of the constructor around a page; a page nobody changed is printed as it is. */
export async function PageBlocks({ page, locale, children }: { page: PageKey; locale: Locale; children: ReactNode }) {
  const { pages, preview } = await getDesign()
  const blocks = pages[page]
  if (!blocks) return children
  const now = new Date()
  return blocks
    .filter((b) => (preview ? !b.hidden : isShown(b, now)))
    .map((b) => (
      <BlockFrame key={b.id} block={b} preview={preview} locale={locale}>
        {b.type === 'content' ? children : <DesignBlock block={b} locale={locale} />}
      </BlockFrame>
    ))
}
