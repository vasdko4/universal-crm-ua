'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { useSession } from '@/lib/auth-client'
import { BROWSER_KEYS } from '@/lib/shop/browser-keys'
import {
  addFavorite,
  removeFavorite,
  mergeFavorites,
  getFavoriteIds,
  getUnavailableFavoriteIds,
} from '@/app/actions/favorites'

type FavoritesContextValue = {
  ids: number[]
  count: number
  isReady: boolean
  isFavorite: (productId: number) => boolean
  toggle: (productId: number) => void
}

const FavoritesContext = createContext<FavoritesContextValue | null>(null)
const STORAGE_KEY = BROWSER_KEYS.favorites
/** What this tab showed last: fills the badge until the account answers. */
const SEEN_KEY = BROWSER_KEYS.favoritesSeen

function readIds(storage: () => Storage, key: string): number[] {
  try {
    const raw = storage().getItem(key)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return Array.from(new Set(parsed.map((n) => Number(n)).filter((n) => Number.isInteger(n) && n > 0)))
  } catch {
    return []
  }
}

const readGuestIds = () => readIds(() => localStorage, STORAGE_KEY)

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const { data: session, isPending } = useSession()
  const isAuthed = !!session?.user
  const [ids, setIds] = useState<number[]>([])
  const [isReady, setIsReady] = useState(false)
  // Kept in the guest list in case the product comes back, but not counted.
  const [unavailable, setUnavailable] = useState<number[]>([])
  // Tracks whether we've already merged the guest list for this login, so we
  // don't repeatedly push localStorage ids to the server on every render.
  const mergedRef = useRef(false)

  // Load the appropriate source once the auth state is known.
  useEffect(() => {
    let cancelled = false

    async function load() {
      if (isPending) {
        setIds(readIds(() => sessionStorage, SEEN_KEY))
        return
      }
      if (isAuthed) {
        // Merge any guest favorites collected before login, then read the
        // authoritative list from the account.
        const guestIds = readGuestIds()
        try {
          const serverIds =
            !mergedRef.current && guestIds.length > 0
              ? await mergeFavorites(guestIds)
              : await getFavoriteIds()
          mergedRef.current = true
          if (guestIds.length > 0) localStorage.removeItem(STORAGE_KEY)
          if (!cancelled) setIds(serverIds)
        } catch {
          if (!cancelled) setIds(guestIds)
        }
      } else {
        mergedRef.current = false
        const guestIds = readGuestIds()
        if (!cancelled) setIds(guestIds)
        if (guestIds.length > 0) {
          getUnavailableFavoriteIds(guestIds)
            .then((gone) => {
              if (!cancelled) setUnavailable(gone)
            })
            .catch(() => {})
        }
      }
      if (!cancelled) setIsReady(true)
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [isAuthed, isPending])

  // Persist guest favorites locally (authed favorites live in the DB).
  useEffect(() => {
    if (!isReady || isAuthed) return
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(ids))
    } catch {
      // ignore
    }
  }, [ids, isReady, isAuthed])

  useEffect(() => {
    if (!isReady) return
    try {
      sessionStorage.setItem(SEEN_KEY, JSON.stringify(ids.filter((id) => !unavailable.includes(id))))
    } catch {
      // ignore
    }
  }, [ids, unavailable, isReady])

  const toggle = useCallback(
    (productId: number) => {
      if (!Number.isInteger(productId) || productId <= 0) return
      setIds((prev) => {
        const has = prev.includes(productId)
        const next = has ? prev.filter((i) => i !== productId) : [productId, ...prev]
        // Optimistic UI; sync to server when logged in.
        if (isAuthed) {
          ;(has ? removeFavorite(productId) : addFavorite(productId)).catch(() => {
            // Roll back on failure.
            setIds((cur) =>
              has ? [productId, ...cur.filter((i) => i !== productId)] : cur.filter((i) => i !== productId),
            )
          })
        }
        return next
      })
    },
    [isAuthed],
  )

  const value = useMemo<FavoritesContextValue>(
    () => ({
      ids,
      count: ids.filter((id) => !unavailable.includes(id)).length,
      isReady,
      isFavorite: (productId: number) => ids.includes(productId),
      toggle,
    }),
    [ids, unavailable, isReady, toggle],
  )

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>
}

export function useFavorites() {
  const ctx = useContext(FavoritesContext)
  if (!ctx) throw new Error('useFavorites must be used within FavoritesProvider')
  return ctx
}
