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

/**
 * The beats of a celebration: a soft tap as it opens, a firm thump as the
 * streak number rolls over, and a success buzz to finish. Off with the setting.
 */
export function cheerHaptic(beat: 'open' | 'roll' | 'done') {
  if (!hapticsEnabled()) return
  const run =
    beat === 'open'
      ? Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
      : beat === 'roll'
        ? Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy)
        : Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
  void run.catch(() => {})
}
