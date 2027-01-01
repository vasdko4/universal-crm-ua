/**
 * "Show more" lists survive opening a product and going back. Kept in the tab's
 * memory and used only after Back or Forward: any other visit starts afresh.
 */
const KEEP_MS = 30 * 60_000
const MAX_LISTS = 10

const lists = new Map<string, { value: unknown; at: number }>()
let returnedTo: string | null = null

const here = () => window.location.pathname + window.location.search

if (typeof window !== 'undefined') {
  window.addEventListener('popstate', () => {
    returnedTo = here()
  })
}

export function rememberList(key: string, value: unknown) {
  const id = `${here()}|${key}`
  lists.delete(id)
  lists.set(id, { value, at: Date.now() })
  if (lists.size > MAX_LISTS) lists.delete(lists.keys().next().value!)
}

/** What the list held when the visitor left it; undefined on a fresh visit. */
export function recallList<T>(key: string): T | undefined {
  if (typeof window === 'undefined' || returnedTo !== here()) return undefined
  const saved = lists.get(`${returnedTo}|${key}`)
  return saved && Date.now() - saved.at < KEEP_MS ? (saved.value as T) : undefined
}

/** The page is on the screen: the next visit to the same address is a new one. */
export function listShown() {
  returnedTo = null
}
