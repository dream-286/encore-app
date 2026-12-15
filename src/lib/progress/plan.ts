/**
 * Where the learner is on their path, what to do today, and the daily quests.
 * Pure functions over progress, so Today, Path and the lesson player agree.
 */
import type { Curriculum, CurriculumLesson, CurriculumLevel, Lesson } from '@/data/types'
import type { ActivityEntry } from './activity'
import { addDays, parseDay } from './days'
import type { DayKey, InstrumentProgress, StartingLevel } from './types'

/** Level the path starts at, from the onboarding answer. */
export function startLevelIndex(level: StartingLevel): number {
  return level === 'songs' ? 2 : level === 'some' ? 1 : 0
}

export interface PathPosition {
  levelIndex: number
  level: CurriculumLevel
  lessonIndex: number
  lesson: CurriculumLesson
}

/**
 * The next lesson: the first one not done, starting from the learner's
 * starting level. Earlier levels stay open to wander back to. Null once
 * everything is done.
 */
export function nextLesson(curriculum: Curriculum, progress: InstrumentProgress, starting: StartingLevel = 'new'): PathPosition | null {
  const from = Math.min(startLevelIndex(starting), curriculum.levels.length - 1)
  const order = [...curriculum.levels.keys()].filter((i) => i >= from).concat([...curriculum.levels.keys()].filter((i) => i < from))
  for (const levelIndex of order) {
    const level = curriculum.levels[levelIndex]!
    const lessonIndex = level.lessons.findIndex((l) => !progress.completedLessons.includes(l.id))
    if (lessonIndex >= 0) return { levelIndex, level, lessonIndex, lesson: level.lessons[lessonIndex]! }
  }
  return null
}

/** The level the learner is working in (the last one when all is done). */
export function currentLevelIndex(curriculum: Curriculum, progress: InstrumentProgress, starting: StartingLevel = 'new'): number {
  return nextLesson(curriculum, progress, starting)?.levelIndex ?? curriculum.levels.length - 1
}

/** Where a lesson sits: "Level 2, lesson 7". */
export function locateLesson(curriculum: Curriculum, lessonId: string) {
  for (const [levelIndex, level] of curriculum.levels.entries()) {
    const lessonIndex = level.lessons.findIndex((l) => l.id === lessonId)
    if (lessonIndex >= 0) return { levelIndex, level, lessonIndex }
  }
  return null
}

/** The lesson after this one on the path, if any. */
export function lessonAfter(curriculum: Curriculum, lessonId: string): CurriculumLesson | null {
  const flat = curriculum.levels.flatMap((l) => l.lessons)
  const i = flat.findIndex((l) => l.id === lessonId)
  return i >= 0 ? (flat[i + 1] ?? null) : null
}

/** Chords taught by finished lessons, most recent last. */
export function chordsLearned(progress: InstrumentProgress, lessons: Record<string, Pick<Lesson, 'teaches'>>): string[] {
  const out: string[] = []
  for (const id of progress.completedLessons) for (const c of lessons[id]?.teaches ?? []) if (!out.includes(c)) out.push(c)
  return out
}

export interface Quest {
  id: string
  title: string
  done: number
  target: number
}

/** Three small goals that reset at midnight. */
export function dailyQuests(minutesToday: number, dailyGoal: number, today: ActivityEntry[]): Quest[] {
  const drills = today.filter((e) => e.kind === 'drill' || e.kind === 'playground' || e.kind === 'song').length
  const lessons = today.filter((e) => e.kind === 'lesson').length
  return [
    { id: 'minutes', title: `Practise for ${dailyGoal} minutes`, done: Math.min(minutesToday, dailyGoal), target: dailyGoal },
    { id: 'drills', title: 'Play through 3 drills or songs', done: Math.min(drills, 3), target: 3 },
    { id: 'lesson', title: 'Finish 1 lesson', done: Math.min(lessons, 1), target: 1 },
  ]
}

/** Monday-first week containing `today`, with minutes and rest days. */
export function weekStrip(progress: InstrumentProgress, today: DayKey) {
  const d = parseDay(today)
  const monday = addDays(today, -((d.getDay() + 6) % 7))
  return Array.from({ length: 7 }, (_, i) => {
    const day = addDays(monday, i)
    return {
      day,
      label: 'MTWTFSS'[i]!,
      minutes: progress.practiceLog[day] ?? 0,
      rest: progress.restDaysUsed.includes(day),
      isToday: day === today,
      future: day > today,
    }
  })
}
