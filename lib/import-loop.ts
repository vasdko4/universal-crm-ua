type Step = { success: true; done: boolean; processed: number; total: number } | { success: false; error?: string }

/** Pauses before asking a silent server again; one answer starts the count anew. */
const PAUSES = [2_000, 5_000, 15_000, 30_000]
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

/**
 * Runs an import batch by batch until it is done. A lost connection, a restart or an update of
 * the server does not end it: the server keeps the unfinished batch, so asking again is safe.
 */
export async function runImportLoop(
  step: () => Promise<Step>,
  { onProgress, stopped, pause = wait }: { onProgress: (p: { processed: number; total: number }) => void; stopped: () => boolean; pause?: typeof wait },
): Promise<{ result: 'done' | 'stopped' | 'failed'; error?: string }> {
  let silent = 0
  while (!stopped()) {
    let res: Step
    try {
      res = await step()
    } catch {
      if (silent === PAUSES.length) return { result: 'failed' }
      await pause(PAUSES[silent++])
      continue
    }
    silent = 0
    if (!res.success) return { result: 'failed', error: res.error }
    onProgress({ processed: res.processed, total: res.total })
    if (res.done) return { result: stopped() ? 'stopped' : 'done' }
  }
  return { result: 'stopped' }
}
