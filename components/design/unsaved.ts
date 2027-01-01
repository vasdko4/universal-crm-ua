import { normalizeDesign, type DesignConfig } from '@/lib/design/config'

/** Changes the server did not take, kept in the browser until it does. */
const KEY = 'design-unsaved'

export type Unsaved = { config: DesignConfig; stamp: string | null }

export function keepUnsaved(value: Unsaved | null) {
  try {
    if (value) localStorage.setItem(KEY, JSON.stringify(value))
    else localStorage.removeItem(KEY)
  } catch {
    // Private mode or a full storage: the page itself still has the changes.
  }
}

export function readUnsaved(): Unsaved | null {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null') as { config?: unknown; stamp?: unknown } | null
    return raw?.config ? { config: normalizeDesign(raw.config), stamp: typeof raw.stamp === 'string' ? raw.stamp : null } : null
  } catch {
    return null
  }
}
