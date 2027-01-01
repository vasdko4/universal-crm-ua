/**
 * Sizes of furniture, read from the characteristics of a product. Shops and
 * suppliers write them in many ways: "Ширина, мм: 1200", "Габарити (ШхВхГ):
 * 120х75х60 см". The parcel sizes of the product form are not used: a flat-pack
 * box says nothing about the wardrobe.
 */
export type Side = 'width' | 'height' | 'depth' | 'length'
/** Centimetres. */
export type Dimensions = Partial<Record<Side, number>>

const SIDES: readonly { id: Side; label: readonly [uk: string, ru: string]; letter: string }[] = [
  { id: 'width', label: ['Ширина', 'Ширина'], letter: 'ш' },
  { id: 'height', label: ['Висота', 'Высота'], letter: 'в' },
  { id: 'depth', label: ['Глибина', 'Глубина'], letter: 'г' },
  { id: 'length', label: ['Довжина', 'Длина'], letter: 'д' },
]
export const SIZE_SIDES: readonly Side[] = SIDES.map((s) => s.id)
export const sideLabel = (side: Side, locale: 'uk' | 'ru') => SIDES.find((s) => s.id === side)!.label[locale === 'ru' ? 1 : 0]

/** The facet and its side: the filter is always called by the Ukrainian name. */
export const sideOfFacet = (name: string): Side | undefined => SIDES.find((s) => s.label[0].toLowerCase() === name.trim().toLowerCase())?.id

/** What may follow the name of a side and still mean the whole piece, not the bed or the seat. */
const WHOLE = /^(загальна|общая|габаритна|габаритная|виробу|изделия|товару|товара|меблів|мебели)$/
const ALL_SIDES = /^(габаритні |габаритные |загальні |общие )?(розміри?|размеры?|габарити|габариты)( виробу| изделия| товару| товара)?$/
const NUMBER = /\d+(?:[.,]\d+)?/g
const MAX_CM = 2000

function toCm(value: number, unit: string | undefined): number | undefined {
  // Nobody sells a chair 750 cm wide: a large number without a unit is in millimetres.
  const factor = unit ? { мм: 0.1, mm: 0.1, см: 1, cm: 1, м: 100, m: 100 }[unit]! : value > 400 ? 0.1 : 1
  const cm = Math.round(value * factor * 10) / 10
  return cm > 0 && cm <= MAX_CM ? cm : undefined
}

const unitOf = (text: string) => /(?:^|[\s\d,.(])(мм|mm|см|cm|м|m)(?=$|[\s,.)хx×*])/.exec(text)?.[1]
const numbers = (text: string) => (text.match(NUMBER) ?? []).map((n) => Number(n.replace(',', '.')))

export function productDimensions(characteristics: readonly { name: string; value: string }[]): Dimensions {
  const own: Dimensions = {}
  const joint: Dimensions = {}
  for (const c of characteristics) {
    const name = c.name.trim().toLowerCase()
    const value = c.value.trim().toLowerCase()
    const unit = unitOf(value) ?? unitOf(name)
    const base = name.replace(/\(.*?\)/g, ' ').split(',')[0].replace(/\s+/g, ' ').trim()

    const words = base.split(' ')
    const side = SIDES.find((s) => s.label.some((l) => words.includes(l.toLowerCase())))
    if (side && words.every((w) => WHOLE.test(w) || side.label.some((l) => l.toLowerCase() === w))) {
      const cm = toCm(numbers(value)[0] ?? 0, unit)
      if (cm) own[side.id] ??= cm
      continue
    }
    if (!ALL_SIDES.test(base)) continue
    // "ШхВхГ" in the name or beside the numbers tells which number is which; without it they stay unread.
    const order = /([швгд])\s*[хx×*]\s*([швгд])(?:\s*[хx×*]\s*([швгд]))?/.exec(`${name} ${value}`)
    const given = numbers(value)
    if (!order || given.length < 2) continue
    order.slice(1).forEach((letter, i) => {
      const id = SIDES.find((s) => s.letter === letter)?.id
      const cm = given[i] === undefined ? undefined : toCm(given[i], unit ?? (Math.max(...given) > 400 ? 'мм' : 'см'))
      if (id && cm) joint[id] ??= cm
    })
  }
  return { ...joint, ...own }
}

const EDGES = [40, 60, 80, 100, 120, 160, 200, 250]
/** Ranges of the filter, smallest first; the text is also the value in the address. */
export const SIZE_RANGES: readonly string[] = [
  `до ${EDGES[0]} см`, ...EDGES.slice(1).map((to, i) => `${EDGES[i]}–${to} см`), `> ${EDGES[EDGES.length - 1]} см`,
]
/** A wardrobe of exactly 80 cm fits where 80 cm is free: it belongs to "60–80". */
export const sizeRange = (cm: number): string => {
  const at = EDGES.findIndex((edge) => cm <= edge)
  return SIZE_RANGES[at < 0 ? EDGES.length : at]
}

/** Free space against the piece; only the sides known on both ends are compared. */
export function fits(piece: Dimensions, space: Dimensions): { compared: number; tight: Side[] } {
  const known = SIZE_SIDES.filter((id) => piece[id] && space[id])
  return { compared: known.length, tight: known.filter((id) => piece[id]! > space[id]!) }
}
