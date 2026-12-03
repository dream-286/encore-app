import { useCallback } from 'react'
import { recordActivity, type ActivityKind } from './activity'
import { useProgress } from './ProgressProvider'

/**
 * Log practice done outside a lesson (Studio tools, songs, the Reference
 * drill): the minutes count toward today's goal and streak, and the session
 * shows in the Journal. Very short bursts (under 20 seconds) aren't logged.
 */
export function usePracticeLog() {
  const { profile, logPractice } = useProgress()
  return useCallback(
    (kind: ActivityKind, title: string, seconds: number, ref?: string) => {
      if (seconds < 20) return
      const minutes = Math.max(1, Math.round(seconds / 60))
      if (seconds >= 45) logPractice(minutes)
      recordActivity({ instrument: profile.instrument, kind, title, minutes, ...(ref ? { ref } : {}) })
    },
    [profile.instrument, logPractice],
  )
}
