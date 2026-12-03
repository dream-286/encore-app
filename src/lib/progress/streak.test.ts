import { describe, expect, it } from 'vitest'
import { emptyInstrumentProgress } from './defaults'
import { applyRestDays, currentStreak, logPractice, longestStreak } from './streak'
import type { InstrumentProgress } from './types'

function withDays(days: string[], extra: Partial<InstrumentProgress> = {}): InstrumentProgress {
  return { ...emptyInstrumentProgress(), practiceLog: Object.fromEntries(days.map((d) => [d, 10])), ...extra }
}

describe('currentStreak', () => {
  it('counts back from today', () => {
    expect(currentStreak(withDays(['2026-11-26', '2026-11-27', '2026-11-28']), '2026-11-28')).toBe(3)
  })
  it('still stands on yesterday before today is practised', () => {
    expect(currentStreak(withDays(['2026-11-26', '2026-11-27']), '2026-11-28')).toBe(2)
  })
  it('breaks on a missed day', () => {
    expect(currentStreak(withDays(['2026-11-25', '2026-11-27']), '2026-11-28')).toBe(1)
  })
  it('bridges rest days without counting them', () => {
    const p = withDays(['2026-11-25', '2026-11-27'], { restDaysUsed: ['2026-11-26'] })
    expect(currentStreak(p, '2026-11-27')).toBe(2)
  })
})

describe('longestStreak', () => {
  it('finds the best run', () => {
    expect(longestStreak(withDays(['2026-11-01', '2026-11-02', '2026-11-03', '2026-11-10']))).toBe(3)
  })
})

describe('rest days', () => {
  it('earns one rest day on every 7th day, holding at most 2', () => {
    let p = emptyInstrumentProgress()
    for (let d = 1; d <= 21; d++) p = logPractice(p, `2026-11-${String(d).padStart(2, '0')}`, 10)
    expect(p.restDaysAvailable).toBe(2)
  })
  it('spends rest days to bridge a short gap', () => {
    const p = withDays(['2026-11-25', '2026-11-26'], { restDaysAvailable: 1 })
    const after = applyRestDays(p, '2026-11-28')
    expect(after.restDaysUsed).toEqual(['2026-11-27'])
    expect(after.restDaysAvailable).toBe(0)
  })
  it('keeps rest days when the gap is too long to bridge', () => {
    const p = withDays(['2026-11-20'], { restDaysAvailable: 2 })
    expect(applyRestDays(p, '2026-11-28')).toBe(p)
  })
})
