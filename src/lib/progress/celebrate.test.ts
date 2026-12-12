import { describe, expect, it } from 'vitest'
import { emptyInstrumentProgress } from './defaults'
import { celebrationFor, mergeCelebrations } from './celebrate'
import { logPractice } from './streak'
import type { InstrumentProgress } from './types'

const today = '2026-12-12'
function withDays(log: Record<string, number>): InstrumentProgress {
  return { ...emptyInstrumentProgress(), practiceLog: log }
}

describe('celebrationFor', () => {
  it('celebrates the first practice of the day as a longer streak', () => {
    const before = withDays({ '2026-12-10': 10, '2026-12-11': 10 })
    const c = celebrationFor(before, logPractice(before, today, 3), today, 10)
    expect(c).toMatchObject({ streakExtended: true, goalReached: false, streak: 3, previous: 2, minutes: 3 })
    expect(c!.week.find((d) => d.isToday)).toMatchObject({ done: true })
  })
  it('celebrates reaching the goal later in the day', () => {
    const before = withDays({ [today]: 6 })
    expect(celebrationFor(before, logPractice(before, today, 5), today, 10)).toMatchObject({ streakExtended: false, goalReached: true, streak: 1, previous: 1 })
  })
  it('celebrates both at once when one session does it all', () => {
    const before = withDays({ '2026-12-11': 10 })
    expect(celebrationFor(before, logPractice(before, today, 12), today, 10)).toMatchObject({ streakExtended: true, goalReached: true, streak: 2, previous: 1 })
  })
  it('stays quiet once both have happened', () => {
    const before = withDays({ [today]: 12 })
    expect(celebrationFor(before, logPractice(before, today, 5), today, 10)).toBeNull()
  })
  it('counts day one from zero', () => {
    const before = withDays({})
    expect(celebrationFor(before, logPractice(before, today, 2), today, 10)).toMatchObject({ streak: 1, previous: 0 })
  })
  it('merges a streak and a goal into one moment', () => {
    const before = withDays({ '2026-12-11': 10 })
    const a = celebrationFor(before, logPractice(before, today, 4), today, 10)!
    const mid = logPractice(before, today, 4)
    const b = celebrationFor(mid, logPractice(mid, today, 8), today, 10)!
    expect(mergeCelebrations(a, b)).toMatchObject({ streakExtended: true, goalReached: true, previous: 1, streak: 2, minutes: 12 })
  })
})
