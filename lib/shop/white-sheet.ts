/** Goods on a white sheet: most of the edge of these RGBA pixels is white. */
export function onWhiteSheet(rgba: Uint8Array | Uint8ClampedArray, width: number, height: number): boolean {
  let edge = 0
  let white = 0
  for (let y = 0; y < height; y++) {
    const step = y === 0 || y === height - 1 ? 1 : Math.max(1, width - 1)
    for (let x = 0; x < width; x += step) {
      const i = (y * width + x) * 4
      edge++
      if (rgba[i + 3] >= 250 && Math.min(rgba[i], rgba[i + 1], rgba[i + 2]) >= 244) white++
    }
  }
  return edge > 0 && white / edge >= 0.7
}
