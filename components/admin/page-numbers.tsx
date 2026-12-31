import { Fragment, type ReactNode } from 'react'

/** Pages for a pager: the first, the last and those around the current one. */
export function visiblePages(page: number, total: number): number[] {
  return Array.from({ length: total }, (_, i) => i + 1).filter(
    (n) => n === 1 || n === total || Math.abs(n - page) <= 2,
  )
}

/** Page buttons with "…" in place of the skipped ones. */
export function PageNumbers({
  page,
  total,
  children,
}: {
  page: number
  total: number
  children: (n: number) => ReactNode
}) {
  return visiblePages(page, total).map((n, i, all) => (
    <Fragment key={n}>
      {i > 0 && n - all[i - 1] > 1 && <span className="px-1 text-sm text-muted-foreground">…</span>}
      {children(n)}
    </Fragment>
  ))
}
