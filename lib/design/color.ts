/** Colour maths of the constructor: every colour the owner picks must stay readable. */

type Rgb = [number, number, number]

const clip = (x: number) => Math.min(1, Math.max(0, x))
const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
const toGamma = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055)

/** #rrggbb or oklch(l c h) as sRGB channels 0–1. */
function parse(color: string): Rgb {
  if (color.startsWith('#')) {
    return [1, 3, 5].map((i) => Number.parseInt(color.slice(i, i + 2), 16) / 255) as Rgb
  }
  const [l, c, h] = color.match(/[\d.]+/g)!.map(Number)
  const a = c * Math.cos((h * Math.PI) / 180)
  const b = c * Math.sin((h * Math.PI) / 180)
  const L = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const M = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const S = (l - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [
    4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S,
    -1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S,
    -0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S,
  ].map((x) => toGamma(clip(x))) as Rgb
}

export function toHex(color: string): string {
  return `#${parse(color).map((x) => Math.round(clip(x) * 255).toString(16).padStart(2, '0')).join('')}`
}

export function luminance(color: string): number {
  const [r, g, b] = parse(color).map(toLinear)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

/** `share` of the second colour over the first. */
export function mix(a: string, b: string, share: number): string {
  const [x, y] = [parse(a), parse(b)]
  return `#${x.map((v, i) => Math.round(clip(v + (y[i] - v) * share) * 255).toString(16).padStart(2, '0')).join('')}`
}

export const isDark = (color: string) => luminance(color) < 0.18

/** Text for a surface: a tinted ink or white, whichever reads better. */
export function inkOn(surface: string): string {
  const white = '#ffffff'
  const ink = mix('#101114', surface, 0.04)
  const best = contrast(white, surface) >= contrast(ink, surface) ? white : ink
  // Between the two only pure black is strong enough.
  return contrast(best, surface) >= 4.5 ? best : '#000000'
}

/**
 * The same colour, darkened or lightened just enough to be read on every given
 * surface. Surfaces of one page are close to each other, so one direction fits.
 */
export function readable(color: string, surfaces: string[], min = 4.5): string {
  const worst = (c: string) => Math.min(...surfaces.map((s) => contrast(c, s)))
  const hex = toHex(color)
  if (worst(hex) >= min) return hex
  const target = worst('#000000') >= worst('#ffffff') ? '#000000' : '#ffffff'
  for (let share = 0.04; share < 1; share += 0.04) {
    const next = mix(hex, target, share)
    if (worst(next) >= min) return next
  }
  return target
}
