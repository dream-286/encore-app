import { addDays } from './days'
import type { DayKey, InstrumentProgress } from './types'

export const REST_DAY_EVERY = 7
export const REST_DAY_MAX = 2

const covered = (p: InstrumentProgress, day: DayKey) => (p.practiceLog[day] ?? 0) > 0 || p.restDaysUsed.includes(day)

/**
 * Current streak in days. Today counts once practised; until then the streak
 * still stands on yesterday, so a learner is never told "0" in the morning.
 * Rest days keep the chain unbroken but don't add to the count.
 */
export function currentStreak(p: InstrumentProgress, today: DayKey): number {
  let day = (p.practiceLog[today] ?? 0) > 0 ? today : addDays(today, -1)
  let count = 0
  while (covered(p, day)) {
    if ((p.practiceLog[day] ?? 0) > 0) count++
    day = addDays(day, -1)
  }
  return count
}

export function longestStreak(p: InstrumentProgress): number {
  const days = Object.keys(p.practiceLog).filter((d) => p.practiceLog[d]! > 0).sort()
  let best = 0
  for (const start of days) {
    if (covered(p, addDays(start, -1))) continue // not the start of a run
    let run = 0
    let day = start
    while (covered(p, day)) {
      if ((p.practiceLog[day] ?? 0) > 0) run++
      day = addDays(day, 1)
    }
    best = Math.max(best, run)
  }
  return best
}

/**
 * Spend rest days on the days missed since the last practice, if there are
 * enough to bridge the whole gap. Call before logging today's practice.
 */
export function applyRestDays(p: InstrumentProgress, today: DayKey): InstrumentProgress {
  const missed: DayKey[] = []
  let day = addDays(today, -1)
  while (!covered(p, day) && missed.length <= REST_DAY_MAX) {
    missed.unshift(day)
    day = addDays(day, -1)
  }
  const hadStreak = covered(p, day)
  if (!hadStreak || missed.length === 0 || missed.length > p.restDaysAvailable) return p
  return {
    ...p,
    restDaysAvailable: p.restDaysAvailable - missed.length,
    restDaysUsed: [...p.restDaysUsed, ...missed],
  }
}

/** Add practice minutes for a day, spending rest days and earning new ones as needed. */
export function logPractice(p: InstrumentProgress, today: DayKey, minutes: number): InstrumentProgress {
  const before = applyRestDays(p, today)
  const wasPractised = (before.practiceLog[today] ?? 0) > 0
  const next: InstrumentProgress = {
    ...before,
    practiceLog: { ...before.practiceLog, [today]: (before.practiceLog[today] ?? 0) + minutes },
  }
  if (!wasPractised && minutes > 0) {
    const streak = currentStreak(next, today)
    if (streak > 0 && streak % REST_DAY_EVERY === 0) {
      next.restDaysAvailable = Math.min(REST_DAY_MAX, next.restDaysAvailable + 1)
    }
  }
  return next
}
