/**
 * useRefetchOnFocus.js
 *
 * Calls `fetchFn` whenever the browser tab becomes visible again or the
 * window regains focus, but no more often than once every `debounceMs`
 * milliseconds (default 30 s).
 *
 * Usage:
 *   useRefetchOnFocus(loadData)              // re-fetch on focus, 30 s debounce
 *   useRefetchOnFocus(loadData, 10_000)      // 10 s debounce
 *   useRefetchOnFocus(loadData, 0)           // no debounce — every focus
 *
 * The hook does NOT call fetchFn on mount — the page's own useEffect handles
 * the initial load. This hook only adds the background-refresh behaviour.
 */
import { useEffect, useRef, useCallback } from 'react'

export function useRefetchOnFocus(fetchFn, debounceMs = 30_000) {
  const lastFetchRef = useRef(0)          // timestamp of last fetch
  const fetchRef     = useRef(fetchFn)

  // Keep ref current so the event listener closure is always fresh
  useEffect(() => { fetchRef.current = fetchFn }, [fetchFn])

  const maybeRefetch = useCallback(() => {
    const now = Date.now()
    if (now - lastFetchRef.current < debounceMs) return
    lastFetchRef.current = now
    fetchRef.current?.()
  }, [debounceMs])

  useEffect(() => {
    // visibilitychange fires when the user switches tabs back
    const onVisible = () => { if (document.visibilityState === 'visible') maybeRefetch() }
    // focus fires when the user switches back from another app window
    const onFocus   = () => maybeRefetch()

    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('focus', onFocus)
    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('focus', onFocus)
    }
  }, [maybeRefetch])
}
