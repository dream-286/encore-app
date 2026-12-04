import * as Haptics from 'expo-haptics'
import { useSyncExternalStore } from 'react'

/**
 * A light tap of vibration the moment a finger lands on anything that plays
 * a note, so the press is felt before the sound starts. Wire it to
 * `onPressIn`, not `onPress`: press-in fires on touch-down, press waits for
 * the finger to lift.
 *
 * The learner can switch it off in Profile → Settings. The choice is kept on
 * this device (localStorage is backed by SQLite, see lib/storage).
 */

const KEY = 'encore.haptics'
const listeners = new Set<() => void>()

function storage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    return null
  }
}

/** On unless the learner switched it off. */
export function hapticsEnabled(): boolean {
  return storage()?.getItem(KEY) !== 'off'
}

export function setHapticsEnabled(on: boolean) {
  storage()?.setItem(KEY, on ? 'on' : 'off')
  listeners.forEach((l) => l())
}

export function useHapticsEnabled(): boolean {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    hapticsEnabled,
    () => true,
  )
}

/** One light tap for a note press. Never throws, never waits. */
export function noteHaptic() {
  if (!hapticsEnabled()) return
  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {})
}
