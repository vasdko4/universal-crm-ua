/** The last checkout try of this tab, so a repeat finds its order again. */
const LAST_SUBMIT_KEY = 'checkout-last-submit'
export type LastSubmit = { key: string; fingerprint: string }

export function readLastSubmit(): LastSubmit | null {
  try {
    return JSON.parse(sessionStorage.getItem(LAST_SUBMIT_KEY) ?? 'null') as LastSubmit | null
  } catch {
    return null
  }
}

export function saveLastSubmit(value: LastSubmit | null) {
  try {
    if (value) sessionStorage.setItem(LAST_SUBMIT_KEY, JSON.stringify(value))
    else sessionStorage.removeItem(LAST_SUBMIT_KEY)
  } catch {
    // Private mode: a repeat makes a new order, and the unpaid one expires by itself.
  }
}
