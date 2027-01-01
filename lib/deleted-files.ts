/**
 * Files of `public/` deleted while the server runs. Next lists that folder once
 * at start, so until the next start it would answer 500 for them; proxy.ts
 * answers 404. Proxy and server code are separate bundles, hence `globalThis`.
 */
const shared = globalThis as typeof globalThis & { __deletedFiles?: Set<string> }

export function markFileDeleted(path: string): void {
  ;(shared.__deletedFiles ??= new Set()).add(path)
}

export function isFileDeleted(path: string): boolean {
  return shared.__deletedFiles?.has(path) ?? false
}
