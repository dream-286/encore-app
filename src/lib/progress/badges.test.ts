import { describe, expect, it } from 'vitest'
import { emptyInstrumentProgress } from './defaults'
import { earnedBadges, withEarnedBadges } from './badges'

const levels = [
  { id: 'a', name: 'A', badge: 'level-a', lessons: [{ id: 'x', title: 'X' }, { id: 'y', title: 'Y' }] },
  { id: 'b', name: 'B', badge: 'level-b', lessons: [{ id: 'z', title: 'Z' }] },
]

describe('badges', () => {
  it('earns nothing on day one', () => {
    expect(earnedBadges(emptyInstrumentProgress(), levels, '2026-11-28')).toEqual([])
  })

  it('earns a level badge only when every lesson in it is done', () => {
    const p = { ...emptyInstrumentProgress(), completedLessons: ['x'] }
    expect(earnedBadges(p, levels, '2026-11-28')).toEqual(['first-note'])
    expect(earnedBadges({ ...p, completedLessons: ['x', 'y'] }, levels, '2026-11-28')).toContain('level-a')
  })

  it('counts streaks, minutes and rest days', () => {
    const practiceLog = { '2026-11-25': 20, '2026-11-26': 20, '2026-11-27': 25 }
    const got = earnedBadges({ ...emptyInstrumentProgress(), practiceLog, restDaysUsed: ['2026-11-20'] }, levels, '2026-11-28')
    expect(got).toEqual(['streak-3', 'minutes-60', 'rest-day-used'])
  })

  it('keeps the same object when nothing new is earned', () => {
    const p = emptyInstrumentProgress()
    expect(withEarnedBadges(p, levels, '2026-11-28')).toBe(p)
  })
})
