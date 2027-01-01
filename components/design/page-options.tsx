export type PageChoice = { key: string; label: string; href: string; group: string }

/** Options of a page select, grouped: a shop may have a hundred categories. */
export function PageOptions({ pages }: { pages: PageChoice[] }) {
  return [...new Set(pages.map((p) => p.group))].map((group) => (
    <optgroup key={group} label={group}>
      {pages.filter((p) => p.group === group).map((p) => <option key={p.key} value={p.key}>{p.label}</option>)}
    </optgroup>
  ))
}
