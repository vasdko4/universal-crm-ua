/** A page of the previous version is open: getting a current copy of it. */
const RELOADED = 'stale-version-reloaded'
export const FRESH = '_fresh'

/**
 * A plain reload is not enough behind Cloudflare with a "cache everything"
 * rule: it returns the same old page. An address it has not seen does not.
 */
export function openFreshCopy() {
  const url = new URL(window.location.href)
  url.searchParams.set(FRESH, Date.now().toString(36))
  window.location.replace(url)
}

/** True once per ten minutes, so that a page which stays broken does not reload forever. */
export function mayReload(): boolean {
  try {
    if (Date.now() - Number(sessionStorage.getItem(RELOADED) ?? 0) < 600_000) return false
    sessionStorage.setItem(RELOADED, String(Date.now()))
    return true
  } catch {
    return false
  }
}

/** The page asks for a script of a build that is no longer on the server. */
export function isMissingScript(error: Error): boolean {
  return error.name === 'ChunkLoadError' || /Loading (?:CSS )?chunk \S+ failed|Failed to load chunk/.test(error.message)
}

/** For error pages: whatever was on the screen is gone already, so nobody is asked. */
export function recoverFromMissingScript(error: Error) {
  if (isMissingScript(error) && mayReload()) openFreshCopy()
}
