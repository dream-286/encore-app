/**
 * Which celebration a progress change earns: the streak growing (the first
 * practice of the day) and/or today's goal being reached. Pure, so it can be
 * tested and so the provider only has to compare before and after.
 */
import { currentStreak } from './streak'
import { weekStrip } from './plan'
import type { DayKey, InstrumentProgress } from './types'

export interface Celebration {
  /** Today's practice moved the streak on by a day. */
  streakExtended: boolean
  /** Today's minutes crossed the daily goal. */
  goalReached: boolean
  streak: number
  /** The streak before today counted (what the number rolls up from). */
  previous: number
  minutes: number
  goal: number
  week: { label: string; done: boolean; rest: boolean; isToday: boolean }[]
}

export function celebrationFor(before: InstrumentProgress, after: InstrumentProgress, today: DayKey, goal: number): Celebration | null {
  const was = before.practiceLog[today] ?? 0
  const now = after.practiceLog[today] ?? 0
  const streakExtended = was === 0 && now > 0
  const goalReached = was < goal && now >= goal
  if (!streakExtended && !goalReached) return null
  const streak = currentStreak(after, today)
  return {
    streakExtended,
    goalReached,
    streak,
    previous: streakExtended ? Math.max(0, streak - 1) : streak,
    minutes: now,
    goal,
    week: weekStrip(after, today).map((d) => ({ label: d.label, done: d.minutes > 0, rest: d.rest, isToday: d.isToday })),
  }
}

/** Two celebrations that arrive before the first is shown become one. */
export function mergeCelebrations(a: Celebration, b: Celebration): Celebration {
  return {
    ...b,
    streakExtended: a.streakExtended || b.streakExtended,
    goalReached: a.goalReached || b.goalReached,
    previous: a.streakExtended ? a.previous : b.previous,
  }
}
