export type LogoTone = 'dark' | 'light' | null

/** Tone of RGBA pixels. Null for a picture with its own background and for paint that is seen on any colour. */
export function toneOf(rgba: Uint8Array | Uint8ClampedArray): LogoTone {
  let painted = 0
  let dark = 0
  let light = 0
  for (let i = 0; i < rgba.length; i += 4) {
    if (rgba[i + 3] < 128) continue
    painted++
    const grey = 0.299 * rgba[i] + 0.587 * rgba[i + 1] + 0.114 * rgba[i + 2]
    if (grey < 95) dark++
    else if (grey > 205) light++
  }
  if (painted === 0 || painted > (rgba.length / 4) * 0.95) return null
  if (Math.max(dark, light) < painted * 0.3) return null
  return dark >= light ? 'dark' : 'light'
}
