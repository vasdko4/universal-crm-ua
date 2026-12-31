type Candidate = { id: number; name: string; image: string | null }

/** "Кабель USB-C 1 м" and "Кабель Lightning" look the same on the first screen. */
function kind(name: string): string {
  return (name.toLowerCase().match(/[\p{L}\d]+/u)?.[0] ?? '').slice(0, 5)
}

/**
 * Products for the first screen: never the same photo twice, and different
 * kinds of goods first, so a shop whose best sellers are ten cables still
 * shows its range. Similar products only fill the places that are left.
 */
export function pickHeroProducts<T extends Candidate>(products: T[], count: number): T[] {
  const photos = new Set<string>()
  const unique = products.filter((p) => {
    if (!p.image || photos.has(p.image)) return false
    photos.add(p.image)
    return true
  })
  const kinds = new Set<string>()
  const varied = unique.filter((p) => {
    const k = kind(p.name)
    if (kinds.has(k)) return false
    kinds.add(k)
    return true
  })
  return [...varied, ...unique.filter((p) => !varied.includes(p))].slice(0, count)
}
