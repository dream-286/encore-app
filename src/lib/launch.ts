import { useSyncExternalStore } from 'react'

/**
 * The launch intro stays up until the app underneath has something to show:
 * fonts, the learner's progress and (when accounts are on) Clerk's answer.
 * <AppReady /> renders inside those providers and flips this once.
 */

let ready = false
const listeners = new Set<() => void>()

export function markAppReady() {
  if (ready) return
  ready = true
  listeners.forEach((l) => l())
}

export function useAppReady(): boolean {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => ready,
    () => ready,
  )
}

const SEEN_KEY = 'encore.introSeen'

/** The full intro plays on the first launch; after that a shorter cut. */
export function introSeen(): boolean {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(SEEN_KEY) === '1'
  } catch {
    return false
  }
}

export function markIntroSeen() {
  try {
    localStorage.setItem(SEEN_KEY, '1')
  } catch {
    /* storage blocked: the full intro plays again next time, which is harmless */
  }
}
