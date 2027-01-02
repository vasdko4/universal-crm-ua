type Node = { id: number; name: string; slug: string; parentId: number | null }

/** The way to a category from the top, itself included; empty for one the shop does not show. */
export function categoryTrail<T extends Node>(all: readonly T[], id: number | null | undefined): T[] {
  const byId = new Map(all.map((c) => [c.id, c]))
  const trail: T[] = []
  for (let c = id == null ? undefined : byId.get(id); c && !trail.includes(c); c = c.parentId == null ? undefined : byId.get(c.parentId)) {
    trail.unshift(c)
  }
  return trail
}

/** A product often lies in a category and in its parent: the longest way says the most. */
export function productTrail<T extends Node>(all: readonly T[], ids: readonly number[]): T[] {
  return ids.map((id) => categoryTrail(all, id)).reduce((best, t) => (t.length > best.length ? t : best), [])
}
