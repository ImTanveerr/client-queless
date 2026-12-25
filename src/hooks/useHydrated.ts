import { useSyncExternalStore } from "react"

const subscribeNoop = () => () => {}

/**
 * False during the server render and hydration, true afterwards.
 * Use it to keep client-only state (like a query's loading flag) out of the first render, so the
 * browser's first render matches the server HTML and React doesn't report a hydration mismatch.
 */
export const useHydrated = () => useSyncExternalStore(subscribeNoop, () => true, () => false)
