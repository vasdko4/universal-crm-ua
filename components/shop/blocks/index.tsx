import type { ReactNode } from 'react'
import { BannerBlock, GalleryBlock, LogosBlock, MediaBlock, SliderBlock, TilesBlock, VideoBlock } from '@/components/shop/blocks/media-blocks'
import type { BlockProps } from '@/components/shop/blocks/parts'
import { ChosenCategoriesBlock, ProductsBlock, RecentBlock } from '@/components/shop/blocks/shop-blocks'
import { ArticlesBlock, CountdownBlock, CtaBlock, HtmlBlock, SpacerBlock, StepsBlock, TextBlock, TickerBlock } from '@/components/shop/blocks/text-blocks'
import { ContactsBlock, FaqBlock, FeaturesBlock, ReviewsBlock, StatsBlock } from '@/components/shop/blocks/trust-blocks'
import type { Block, BlockType, BuiltinType } from '@/lib/design/blocks'
import { reader } from '@/lib/design/fields'
import type { Locale } from '@/lib/i18n/config'

type AddedType = Exclude<BlockType, BuiltinType | 'content'>

const BLOCKS: Record<AddedType, (props: BlockProps) => ReactNode | Promise<ReactNode>> = {
  products: ProductsBlock,
  chosenCategories: ChosenCategoriesBlock,
  recent: RecentBlock,
  banner: BannerBlock,
  tiles: TilesBlock,
  slider: SliderBlock,
  media: MediaBlock,
  gallery: GalleryBlock,
  video: VideoBlock,
  logos: LogosBlock,
  text: TextBlock,
  features: FeaturesBlock,
  steps: StepsBlock,
  stats: StatsBlock,
  ticker: TickerBlock,
  countdown: CountdownBlock,
  cta: CtaBlock,
  spacer: SpacerBlock,
  faq: FaqBlock,
  reviews: ReviewsBlock,
  articles: ArticlesBlock,
  contacts: ContactsBlock,
  html: HtmlBlock,
}

/** A block added in the constructor. One that fails is skipped: the page must open. */
export async function DesignBlock({ block, locale }: { block: Block; locale: Locale }) {
  const Component = BLOCKS[block.type as AddedType]
  try {
    return await Component({ block, locale, v: reader(block.values, locale), items: block.items.map((i) => reader(i, locale)) })
  } catch (e) {
    console.error(`[design] block ${block.type}:`, (e as Error).message)
    return null
  }
}
