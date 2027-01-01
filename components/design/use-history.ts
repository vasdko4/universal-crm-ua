import { useCallback, useState } from 'react'

const MAX_STEPS = 60
/** Changes of one field typed without a pause are one step back. */
const SAME_STEP_MS = 800

type History<T> = { past: T[]; now: T; next: T[]; mark: string; at: number }

/** State with undo and redo. `mark` names what is being changed. */
export function useHistory<T>(initial: T) {
  const [h, setH] = useState<History<T>>({ past: [], now: initial, next: [], mark: '', at: 0 })

  const set = useCallback((change: (value: T) => T, mark = '') => {
    const at = Date.now()
    setH((old) => {
      const now = change(old.now)
      const joined = mark !== '' && mark === old.mark && at - old.at < SAME_STEP_MS
      return { past: joined ? old.past : [...old.past, old.now].slice(-MAX_STEPS), now, next: [], mark, at }
    })
  }, [])
  const undo = useCallback(
    () => setH((old) => (old.past.length ? { past: old.past.slice(0, -1), now: old.past.at(-1)!, next: [old.now, ...old.next], mark: '', at: 0 } : old)),
    [],
  )
  const redo = useCallback(
    () => setH((old) => (old.next.length ? { past: [...old.past, old.now], now: old.next[0], next: old.next.slice(1), mark: '', at: 0 } : old)),
    [],
  )
  return { value: h.now, set, undo, redo, canUndo: h.past.length > 0, canRedo: h.next.length > 0 }
}
