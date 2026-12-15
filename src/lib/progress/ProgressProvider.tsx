import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { curricula, getInstrument } from '@/data'
import { setVoice } from '@/lib/audio'
import { celebrate } from '@/lib/celebrations'
import { refreshReminders } from '@/lib/reminders'
import { updateWidget } from '@/widget'
import { clearActivity } from './activity'
import { withEarnedBadges } from './badges'
import { celebrationFor } from './celebrate'
import { dayKey } from './days'
import { defaultProgress, emptyInstrumentProgress } from './defaults'
import { LocalProgressStore, type ProgressStore } from './store'
import { currentStreak, logPractice as logPracticeDay, longestStreak } from './streak'
import type { InstrumentProgress, Profile, ProgressState } from './types'

interface ProgressContextValue {
  state: ProgressState
  profile: Profile
  progress: InstrumentProgress
  streak: number
  longest: number
  minutesToday: number
  updateProfile(patch: Partial<Profile>): void
  logPractice(minutes: number): void
  completeLesson(lessonId: string): void
  /** Mark a lesson done and log the minutes it took, in one save. */
  finishLesson(lessonId: string, minutes: number): void
  reset(): void
}

const ProgressContext = createContext<ProgressContextValue | null>(null)

export function ProgressProvider({ children, store }: { children: ReactNode; store?: ProgressStore }) {
  const storeRef = useRef<ProgressStore>(store ?? new LocalProgressStore())
  const [state, setState] = useState<ProgressState | null>(null)
  // Practice logged here (not synced in from another device) can earn a
  // celebration: the streak moving on, or today's goal being reached.
  const localChange = useRef(false)
  const previous = useRef<ProgressState | null>(null)

  useEffect(() => {
    let alive = true
    const store = storeRef.current
    store.load().then((loaded) => alive && setState(loaded ?? defaultProgress()))
    // A syncing store may bring in newer progress from another device.
    const unsubscribe = store.subscribe?.((next) => {
      if (!alive) return
      localChange.current = false
      setState(next)
    })
    return () => {
      alive = false
      unsubscribe?.()
    }
  }, [])

  useEffect(() => {
    const before = previous.current
    previous.current = state
    if (!state || !before || !localChange.current) return
    localChange.current = false
    const id = state.profile.instrument
    if (before.profile.instrument !== id) return
    const c = celebrationFor(before.byInstrument[id] ?? emptyInstrumentProgress(), state.byInstrument[id] ?? emptyInstrumentProgress(), dayKey(new Date()), state.profile.dailyMinutes)
    if (c) celebrate(c)
  }, [state])

  useEffect(() => {
    if (!state) return
    void storeRef.current.save(state)
    // Android home screen widget: streak and today's status (no-op elsewhere).
    updateWidget(state)
    // Daily reminders: today's is dropped once there's practice logged.
    void refreshReminders(state)
  }, [state])

  // Single notes sound like the learner's instrument: plucked strings, or piano keys.
  const instrumentId = state?.profile.instrument
  useEffect(() => {
    if (instrumentId) setVoice(getInstrument(instrumentId).family === 'keyboard' ? 'keys' : 'pluck')
  }, [instrumentId])

  const withInstrument = useCallback((fn: (p: InstrumentProgress) => InstrumentProgress) => {
    localChange.current = true
    setState((s) => {
      if (!s) return s
      const id = s.profile.instrument
      const before = s.byInstrument[id] ?? emptyInstrumentProgress()
      const changed = fn(before)
      // Badges follow from progress, so check them on every change.
      const after = withEarnedBadges(changed, curricula[id]?.levels ?? [], dayKey(new Date()))
      if (after === before) return s
      return { ...s, byInstrument: { ...s.byInstrument, [id]: { ...after, updatedAt: new Date().toISOString() } } }
    })
  }, [])

  const value = useMemo<ProgressContextValue | null>(() => {
    if (!state) return null
    const progress = state.byInstrument[state.profile.instrument] ?? emptyInstrumentProgress()
    const today = dayKey(new Date())
    return {
      state,
      profile: state.profile,
      progress,
      streak: currentStreak(progress, today),
      longest: longestStreak(progress),
      minutesToday: progress.practiceLog[today] ?? 0,
      updateProfile: (patch) =>
        setState((s) => (s ? { ...s, profile: { ...s.profile, ...patch, updatedAt: new Date().toISOString() } } : s)),
      logPractice: (minutes) => withInstrument((p) => logPracticeDay(p, dayKey(new Date()), minutes)),
      completeLesson: (id) =>
        withInstrument((p) => (p.completedLessons.includes(id) ? p : { ...p, completedLessons: [...p.completedLessons, id] })),
      finishLesson: (id, minutes) =>
        withInstrument((p) => {
          const logged = minutes > 0 ? logPracticeDay(p, dayKey(new Date()), minutes) : p
          return logged.completedLessons.includes(id) ? logged : { ...logged, completedLessons: [...logged.completedLessons, id] }
        }),
      reset: () => {
        void storeRef.current.clear()
        clearActivity()
        setState(defaultProgress())
      },
    }
  }, [state, withInstrument])

  // Storage reads are near-instant on device; render nothing for that frame.
  if (!value) return null
  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>
}

export function useProgress(): ProgressContextValue {
  const ctx = useContext(ProgressContext)
  if (!ctx) throw new Error('useProgress must be used inside <ProgressProvider>')
  return ctx
}
