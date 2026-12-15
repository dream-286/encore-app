/**
 * The review queue: questions the learner got wrong and chords that didn't
 * come out cleanly, brought back on Today after a gap that grows each time
 * they get it right (1, 3, 7 then 14 days). Getting one wrong again starts
 * it over. After four right in a row it's retired.
 *
 * Pure functions over a list of items. The list lives with the activity log
 * on this device (see activity.ts).
 */
import type { InstrumentId } from '@/data/types'
import { addDays } from './days'
import type { DayKey } from './types'

interface ReviewBase {
  id: string
  instrument: InstrumentId
  /** 0 after a miss; one more for each right answer since. */
  box: number
  due: DayKey
  misses: number
  /** When it was last missed. */
  missedOn: DayKey
}

/** A choice or ear question from a lesson, by its step number. */
export interface QuestionReview extends ReviewBase {
  kind: 'question'
  lessonId: string
  step: number
}

/** A chord that wasn't heard cleanly in a drill or shape check. */
export interface ChordReview extends ReviewBase {
  kind: 'chord'
  chord: string
}

export type ReviewItem = QuestionReview | ChordReview

export type ReviewTarget = { kind: 'question'; instrument: InstrumentId; lessonId: string; step: number } | { kind: 'chord'; instrument: InstrumentId; chord: string }

/** Days to wait after each right answer, by box. Past the end it's retired. */
export const REVIEW_GAPS = [1, 3, 7, 14] as const
/** Keep the queue small enough to stay a quick warm-up. */
export const MAX_REVIEW_ITEMS = 200
/** How many come back on a single day. */
export const REVIEW_SESSION_SIZE = 5

export function reviewId(t: ReviewTarget): string {
  return t.kind === 'question' ? `q:${t.lessonId}:${t.step}` : `c:${t.instrument}:${t.chord}`
}

/** Something was missed: queue it for tomorrow, or start it over if already queued. */
export function addMiss(items: ReviewItem[], target: ReviewTarget, today: DayKey): ReviewItem[] {
  const id = reviewId(target)
  const existing = items.find((i) => i.id === id)
  const base = { id, box: 0, due: addDays(today, 1), misses: (existing?.misses ?? 0) + 1, missedOn: today }
  const item: ReviewItem = { ...target, ...base }
  const rest = items.filter((i) => i.id !== id)
  return [...rest, item].slice(-MAX_REVIEW_ITEMS)
}

/** Answer a review: right moves it along (or retires it), wrong starts it over. */
export function answerReview(items: ReviewItem[], id: string, right: boolean, today: DayKey): ReviewItem[] {
  const item = items.find((i) => i.id === id)
  if (!item) return items
  if (!right) return items.map((i) => (i.id === id ? { ...i, box: 0, due: addDays(today, 1), misses: i.misses + 1, missedOn: today } : i))
  const box = item.box + 1
  if (box >= REVIEW_GAPS.length) return items.filter((i) => i.id !== id)
  return items.map((i) => (i.id === id ? { ...i, box, due: addDays(today, REVIEW_GAPS[box]!) } : i))
}

/** What's due today for this instrument: most overdue first, then most missed. */
export function dueReviews(items: ReviewItem[], instrument: InstrumentId, today: DayKey, limit = REVIEW_SESSION_SIZE): ReviewItem[] {
  return items
    .filter((i) => i.instrument === instrument && i.due <= today)
    .sort((a, b) => (a.due === b.due ? b.misses - a.misses : a.due < b.due ? -1 : 1))
    .slice(0, limit)
}
