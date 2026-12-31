import { after } from 'next/server'

/**
 * Keeps a fire-and-forget promise running past the response. On serverless
 * hosts (Vercel) the process is frozen once the response is sent, so a bare
 * `void send()` could lose an email or a log row. Outside a request scope
 * (scheduler, scripts, tests) the process stays up and nothing is needed.
 */
export function keepAlive<T>(work: Promise<T>): Promise<T> {
  try {
    after(() => work.then(() => undefined, () => undefined))
  } catch {
    // No request scope.
  }
  return work
}
