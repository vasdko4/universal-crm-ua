import type { TemplateId, TemplatePreset } from '@/lib/shop/templates'

/** First screen composition, see components/shop/home-hero.tsx. */
export type HeroLayout =
  | 'split'
  | 'panel'
  | 'bento'
  | 'poster'
  | 'market'
  | 'arches'
  | 'type'
  | 'stage'
  | 'lineup'
  | 'mosaic'
  | 'showcase'
  | 'index'
  | 'finder'
  | 'fan'
  | 'room'

/**
 * Desktop header arrangement, see components/shop/styled-header.tsx:
 *  - center: logo in the middle, centred menu row below
 *  - inline: logo, menu, search and icons in one row
 *  - stack: catalog button and a wide search, category row below
 *  - split: menu on the left, logo in the middle, search and icons on the right
 *  - float: one row inside a rounded card that floats over the page
 *  - band: wide search on top, coloured menu band below
 */
export type HeaderLayout = 'center' | 'inline' | 'stack' | 'split' | 'float' | 'band'

/**
 * Product card, styled in app/(shop)/shop-styles.css:
 *  - base: the card of the art direction
 *  - quick: price and a round cart button in one line
 *  - center: no frame, centred text
 *  - framed: outlined card with a line between photo and text
 *  - tint: tinted card with the photo set into it
 *  - room: no frame, wide photo of an interior, price with a round cart button
 */
export type CardLayout = 'base' | 'quick' | 'center' | 'framed' | 'tint' | 'room'

export type TemplateLayout = { hero: HeroLayout; header: HeaderLayout; card: CardLayout }

/**
 * What makes templates of one art direction different beyond colour. Two
 * templates of the same style never share a first screen, and no two templates
 * share the whole combination (both checked in tests/templates.test.ts).
 */
const LAYOUTS: Record<Exclude<TemplateId, 'classic'>, TemplateLayout> = {
  // editorial
  elegant: { hero: 'split', header: 'split', card: 'base' },
  boutique: { hero: 'stage', header: 'center', card: 'center' },
  cosmetics: { hero: 'mosaic', header: 'center', card: 'tint' },
  fashion: { hero: 'lineup', header: 'split', card: 'base' },
  flowers: { hero: 'showcase', header: 'float', card: 'center' },
  jewelry: { hero: 'index', header: 'center', card: 'framed' },
  // soft
  warm: { hero: 'panel', header: 'inline', card: 'base' },
  berry: { hero: 'fan', header: 'float', card: 'tint' },
  mint: { hero: 'showcase', header: 'float', card: 'quick' },
  toys: { hero: 'lineup', header: 'inline', card: 'tint' },
  pets: { hero: 'mosaic', header: 'band', card: 'quick' },
  gifts: { hero: 'stage', header: 'center', card: 'framed' },
  hobby: { hero: 'index', header: 'inline', card: 'framed' },
  // tech
  'dark-tech': { hero: 'bento', header: 'stack', card: 'base' },
  electronics: { hero: 'lineup', header: 'band', card: 'quick' },
  gaming: { hero: 'showcase', header: 'float', card: 'framed' },
  music: { hero: 'stage', header: 'split', card: 'center' },
  // market
  marketplace: { hero: 'market', header: 'band', card: 'quick' },
  ocean: { hero: 'fan', header: 'stack', card: 'base' },
  autoparts: { hero: 'finder', header: 'band', card: 'framed' },
  food: { hero: 'mosaic', header: 'float', card: 'quick' },
  pharmacy: { hero: 'index', header: 'stack', card: 'quick' },
  plumbing: { hero: 'showcase', header: 'stack', card: 'framed' },
  tools: { hero: 'lineup', header: 'inline', card: 'base' },
  appliances: { hero: 'stage', header: 'band', card: 'base' },
  // natural
  forest: { hero: 'arches', header: 'center', card: 'base' },
  tea: { hero: 'stage', header: 'split', card: 'tint' },
  home: { hero: 'mosaic', header: 'float', card: 'base' },
  furniture: { hero: 'room', header: 'stack', card: 'room' },
  garden: { hero: 'index', header: 'inline', card: 'quick' },
  fishing: { hero: 'fan', header: 'stack', card: 'tint' },
  // bold
  sneakers: { hero: 'poster', header: 'inline', card: 'base' },
  sport: { hero: 'lineup', header: 'split', card: 'quick' },
  autochem: { hero: 'showcase', header: 'stack', card: 'quick' },
  moto: { hero: 'fan', header: 'band', card: 'framed' },
  bikes: { hero: 'mosaic', header: 'float', card: 'tint' },
  // minimal
  nordic: { hero: 'type', header: 'inline', card: 'base' },
  books: { hero: 'fan', header: 'center', card: 'center' },
  stationery: { hero: 'mosaic', header: 'split', card: 'framed' },
  optics: { hero: 'stage', header: 'float', card: 'quick' },
}

/** Null for classic, which has its own header, banner and card. */
export function templateLayout(template: Pick<TemplatePreset, 'id'>): TemplateLayout | null {
  return template.id === 'classic' ? null : LAYOUTS[template.id]
}
