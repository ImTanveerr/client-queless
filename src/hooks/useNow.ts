"use client"

import { useSyncExternalStore } from "react"

// A shared, cached clock. useSyncExternalStore needs a stable snapshot, so we can't return
// Date.now() directly; instead the value is refreshed once a minute for all subscribers.
let cachedNow = Date.now()
const listeners = new Set<() => void>()
let timer: ReturnType<typeof setInterval> | null = null

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  cachedNow = Date.now()
  timer ??= setInterval(() => {
    cachedNow = Date.now()
    listeners.forEach((notify) => notify())
  }, 60_000)

  return () => {
    listeners.delete(listener)
    if (listeners.size === 0 && timer) {
      clearInterval(timer)
      timer = null
    }
  }
}

/**
 * Current time in ms, updated every minute. Returns 0 during server rendering and hydration,
 * so time-dependent UI renders identically on both sides and settles right after hydration.
 */
export const useNow = () =>
  useSyncExternalStore(subscribe, () => cachedNow, () => 0)
