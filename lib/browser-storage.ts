/**
 * localStorage that never throws. A browser told to keep no site data throws on the very word
 * `localStorage`, and a page that reads it unguarded falls. Values then live until the page is closed.
 */
const memory = new Map<string, string>()

export function readStored(key: string): string | null {
  try {
    return window.localStorage.getItem(key) ?? memory.get(key) ?? null
  } catch {
    return memory.get(key) ?? null
  }
}

export function writeStored(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value)
  } catch {
    memory.set(key, value)
  }
}
