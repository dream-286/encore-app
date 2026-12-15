import { getChord, lessons, type Chord, type Lesson, type LessonStep } from '@/data'
import type { ReviewItem } from '@/lib/progress'

type Question = Extract<LessonStep, { kind: 'choice' | 'ear' }>

export type ReviewCard = { item: ReviewItem; kind: 'question'; lesson: Lesson; step: Question } | { item: ReviewItem; kind: 'chord'; chord: Chord }

/**
 * What a queued review shows. Null when the lesson or chord has since
 * changed, so stale entries quietly drop out.
 */
export function reviewCard(item: ReviewItem): ReviewCard | null {
  if (item.kind === 'chord') {
    const chord = getChord(item.instrument, item.chord)
    return chord ? { item, kind: 'chord', chord } : null
  }
  const lesson = lessons[item.lessonId]
  const step = lesson?.steps[item.step]
  if (!lesson || !step || (step.kind !== 'choice' && step.kind !== 'ear')) return null
  return { item, kind: 'question', lesson, step }
}

/** A short name for the card, for Today's list and screen readers. */
export function reviewLabel(card: ReviewCard): string {
  return card.kind === 'chord' ? `${card.chord.name} chord` : card.step.kind === 'ear' ? `Ear check from ${card.lesson.title}` : `Question from ${card.lesson.title}`
}
