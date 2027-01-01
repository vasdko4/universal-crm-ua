/** Why a call of a server function failed, as far as the browser can tell. */
export type ActionFailure = 'stale' | 'silent' | 'refused'

/**
 * `silent`: the server did not answer or a proxy answered in its place (502
 * while the shop restarts), so the same call may work in a minute. Errors the
 * server threw itself carry a digest.
 */
export function actionFailure(error: unknown, stale: boolean): ActionFailure {
  if (stale) return 'stale'
  if (!(error instanceof Error) || 'digest' in error) return 'refused'
  return error instanceof TypeError || /unexpected response|failed to fetch|network|load failed/i.test(error.message) ? 'silent' : 'refused'
}
