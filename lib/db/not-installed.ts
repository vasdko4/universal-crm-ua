/**
 * PostgreSQL answers that mean "nothing is installed here yet": no such
 * database, wrong login or password, no `user` table.
 */
const NOT_INSTALLED = new Set(['3D000', '28P01', '28000', '42P01'])

/**
 * Whether a failed check means a store that was never set up. Anything else
 * (connection refused, a full pool, a restart) is an outage: sending shoppers
 * of a working shop to the setup wizard then is wrong, and a redirect tells
 * search engines that every page has moved there.
 */
export function meansNotInstalled(error: unknown, configured: boolean): boolean {
  if (!configured) return true
  const code = (error as { code?: unknown } | null)?.code
  return typeof code === 'string' && NOT_INSTALLED.has(code)
}
