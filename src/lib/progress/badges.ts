import type { CurriculumLevel } from '@/data/types'
import { currentStreak, longestStreak } from './streak'
import type { DayKey, InstrumentProgress } from './types'

/**
 * Badges this progress has earned, worked out from the progress itself so
 * they can never drift out of step. Ids match the badges catalogue in the
 * database (supabase/migrations) and src/data/badges.json.
 */
export function earnedBadges(p: InstrumentProgress, levels: CurriculumLevel[], today: DayKey): string[] {
  const out: string[] = []
  const lessons = p.completedLessons.length
  const minutes = Object.values(p.practiceLog).reduce((a, b) => a + b, 0)
  const streak = Math.max(currentStreak(p, today), longestStreak(p))
  if (lessons >= 1) out.push('first-note')
  if (streak >= 3) out.push('streak-3')
  if (streak >= 7) out.push('streak-7')
  if (streak >= 30) out.push('streak-30')
  if (minutes >= 60) out.push('minutes-60')
  if (lessons >= 10) out.push('lessons-10')
  if (p.restDaysUsed.length > 0) out.push('rest-day-used')
  for (const level of levels) {
    if (level.badge && level.lessons.length > 0 && level.lessons.every((l) => p.completedLessons.includes(l.id))) out.push(level.badge)
  }
  return out
}

/** Add any newly earned badges, keeping the same object when nothing changed. */
export function withEarnedBadges(p: InstrumentProgress, levels: CurriculumLevel[], today: DayKey): InstrumentProgress {
  const fresh = earnedBadges(p, levels, today).filter((b) => !p.badges.includes(b))
  return fresh.length ? { ...p, badges: [...p.badges, ...fresh] } : p
}
