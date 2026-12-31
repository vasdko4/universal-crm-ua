import { redirect } from 'next/navigation'

/**
 * Sends an admin list opened past its end to its last page. After the only row
 * of the last page is deleted, approved or filtered away, the list said
 * "nothing found" and hid the pager together with every other page.
 */
export function redirectPastLastPage(
  path: string,
  params: Record<string, string | undefined>,
  page: number,
  totalPages: number,
): void {
  if (page <= Math.max(1, totalPages)) return
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value && key !== 'page') query.set(key, value)
  }
  if (totalPages > 1) query.set('page', String(totalPages))
  const qs = query.toString()
  redirect(qs ? `${path}?${qs}` : path)
}
