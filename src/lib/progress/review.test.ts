import { describe, expect, it } from 'vitest'
import { addMiss, answerReview, dueReviews, reviewId, type ReviewItem } from './review'

const q = { kind: 'question', instrument: 'ukulele', lessonId: 'what-is-a-chord', step: 4 } as const
const c = { kind: 'chord', instrument: 'ukulele', chord: 'F' } as const

describe('review queue', () => {
  it('brings a miss back tomorrow', () => {
    const items = addMiss([], q, '2026-12-15')
    expect(items).toEqual([{ ...q, id: 'q:what-is-a-chord:4', box: 0, due: '2026-12-16', misses: 1, missedOn: '2026-12-15' }])
    expect(dueReviews(items, 'ukulele', '2026-12-15')).toEqual([])
    expect(dueReviews(items, 'ukulele', '2026-12-16')).toHaveLength(1)
  })

  it('spaces it out further after each right answer, then retires it', () => {
    let items: ReviewItem[] = addMiss([], c, '2026-12-15')
    const id = reviewId(c)
    items = answerReview(items, id, true, '2026-12-16')
    expect(items[0]!.due).toBe('2026-12-19')
    items = answerReview(items, id, true, '2026-12-19')
    expect(items[0]!.due).toBe('2026-12-26')
    items = answerReview(items, id, true, '2026-12-26')
    expect(items[0]!.due).toBe('2027-01-09')
    items = answerReview(items, id, true, '2027-01-09')
    expect(items).toEqual([])
  })

  it('starts over after a wrong answer', () => {
    let items: ReviewItem[] = addMiss([], c, '2026-12-15')
    items = answerReview(items, reviewId(c), true, '2026-12-16')
    items = answerReview(items, reviewId(c), false, '2026-12-19')
    expect(items[0]).toMatchObject({ box: 0, due: '2026-12-20', misses: 2 })
  })

  it('missing again keeps one entry', () => {
    const items = addMiss(addMiss([], q, '2026-12-10'), q, '2026-12-15')
    expect(items).toHaveLength(1)
    expect(items[0]).toMatchObject({ misses: 2, due: '2026-12-16' })
  })

  it('lists only this instrument, most overdue first, then most missed', () => {
    let items: ReviewItem[] = []
    items = addMiss(items, c, '2026-12-12')
    items = addMiss(items, q, '2026-12-14')
    items = addMiss(items, { ...c, chord: 'G7' }, '2026-12-14')
    items = addMiss(items, { ...c, chord: 'G7' }, '2026-12-14')
    items = addMiss(items, { ...c, instrument: 'guitar' }, '2026-12-10')
    const due = dueReviews(items, 'ukulele', '2026-12-15')
    expect(due.map((i) => i.id)).toEqual(['c:ukulele:F', 'c:ukulele:G7', 'q:what-is-a-chord:4'])
    expect(dueReviews(items, 'ukulele', '2026-12-15', 1)).toHaveLength(1)
  })
})
