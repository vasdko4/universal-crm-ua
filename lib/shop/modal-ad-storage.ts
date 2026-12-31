import { emptyCapState, type ModalCapState } from '@/lib/shop/modal-ad-rules'

/** Popup limits of this visitor, shared by the campaigns and the discount wheel. */

const LS_KEY = 'modal-ad-cap'
const SS_KEY = 'modal-ad-session'
const LEGACY_LS = 'modal-ad-seen'

function readJson(raw: string | null): Record<string, unknown> {
  try {
    const v = JSON.parse(raw ?? '')
    return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {}
  } catch {
    return {}
  }
}

function numberMap(value: unknown): Record<string, number> {
  if (!value || typeof value !== 'object') return {}
  const out: Record<string, number> = {}
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    const n = typeof v === 'number' ? v : Number(v)
    if (Number.isFinite(n)) out[k] = n
  }
  return out
}

export function loadCapState(): ModalCapState {
  const state = emptyCapState()
  if (typeof window === 'undefined') return state
  try {
    const persisted = readJson(localStorage.getItem(LS_KEY))
    state.lastAnyAt = typeof persisted.lastAnyAt === 'number' ? persisted.lastAnyAt : null
    state.shownAt = numberMap(persisted.shownAt)
    state.dismissedAt = numberMap(persisted.dismissedAt)

    // Older builds stored last-view timestamps as { [id]: epoch }.
    const legacy = numberMap(readJson(localStorage.getItem(LEGACY_LS)))
    for (const [id, at] of Object.entries(legacy)) {
      if (state.shownAt[id] == null) state.shownAt[id] = at
      if (state.lastAnyAt == null || at > state.lastAnyAt) state.lastAnyAt = at
    }

    const session = readJson(sessionStorage.getItem(SS_KEY))
    state.anyThisSession = session.any === true
    const ids = session.ids
    if (ids && typeof ids === 'object') {
      for (const id of Object.keys(ids as Record<string, unknown>)) {
        state.sessionShown[id] = true
        state.anyThisSession = true
      }
    }
  } catch {
    return emptyCapState()
  }
  return state
}

export function persistCapState(state: ModalCapState) {
  try {
    localStorage.setItem(
      LS_KEY,
      JSON.stringify({
        lastAnyAt: state.lastAnyAt,
        shownAt: state.shownAt,
        dismissedAt: state.dismissedAt,
      }),
    )
    sessionStorage.setItem(
      SS_KEY,
      JSON.stringify({ any: state.anyThisSession, ids: state.sessionShown }),
    )
  } catch {
    // Safari private mode / quota — fail open, do not crash the storefront.
  }
}
