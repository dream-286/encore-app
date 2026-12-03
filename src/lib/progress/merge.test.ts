import { describe, expect, it } from 'vitest'
import { defaultProgress, emptyInstrumentProgress } from './defaults'
import { mergeProgress, sameProgress } from './merge'
import type { InstrumentProgress, ProgressState } from './types'

const today = new Date(2026, 10, 28)

function state(uke: Partial<InstrumentProgress>, profile: Partial<ProgressState['profile']> = {}): ProgressState {
  const s = defaultProgress(today)
  return { ...s, profile: { ...s.profile, ...profile }, byInstrument: { ukulele: { ...emptyInstrumentProgress(), ...uke } } }
}

describe('mergeProgress', () => {
  it('keeps the larger minutes for each day and adds missing days', () => {
    const a = state({ practiceLog: { '2026-11-27': 5, '2026-11-28': 12 } })
    const b = state({ practiceLog: { '2026-11-26': 10, '2026-11-28': 8 } })
    expect(mergeProgress(a, b).byInstrument.ukulele!.practiceLog).toEqual({ '2026-11-26': 10, '2026-11-27': 5, '2026-11-28': 12 })
  })

  it('unions lessons, rest days used and badges', () => {
    const a = state({ completedLessons: ['a', 'b'], restDaysUsed: ['2026-11-20'], badges: ['first-note'] })
    const b = state({ completedLessons: ['b', 'c'], restDaysUsed: ['2026-11-10'], badges: ['streak-3'] })
    const m = mergeProgress(a, b).byInstrument.ukulele!
    expect(m.completedLessons).toEqual(['a', 'b', 'c'])
    expect(m.restDaysUsed).toEqual(['2026-11-10', '2026-11-20'])
    expect(m.badges).toEqual(['first-note', 'streak-3'])
  })

  it('takes rest days available and the profile from the newer edit', () => {
    const a = state({ restDaysAvailable: 2, updatedAt: '2026-11-27T10:00:00Z' }, { name: 'Mia', updatedAt: '2026-11-28T09:00:00Z' })
    const b = state({ restDaysAvailable: 0, updatedAt: '2026-11-28T10:00:00Z' }, { name: 'Mimi', updatedAt: '2026-11-27T09:00:00Z' })
    const m = mergeProgress(a, b)
    expect(m.byInstrument.ukulele!.restDaysAvailable).toBe(0)
    expect(m.profile.name).toBe('Mia')
  })

  it('prefers the server profile when this device never edited it', () => {
    const fresh = defaultProgress(today)
    const server = state({}, { name: 'Mia', onboarded: true, updatedAt: '2026-11-01T00:00:00Z', createdAt: '2026-11-01' })
    const m = mergeProgress(fresh, server)
    expect(m.profile.name).toBe('Mia')
    expect(m.profile.onboarded).toBe(true)
    expect(m.profile.createdAt).toBe('2026-11-01')
  })

  it('keeps instruments that only one side has', () => {
    const a = state({ completedLessons: ['x'] })
    const b = { ...state({}), byInstrument: { guitar: { ...emptyInstrumentProgress(), completedLessons: ['g'] } } }
    expect(Object.keys(mergeProgress(a, b).byInstrument).sort()).toEqual(['guitar', 'ukulele'])
  })

  it('is stable: merging the result again changes nothing', () => {
    const a = state({ practiceLog: { '2026-11-27': 5 }, completedLessons: ['a'], updatedAt: '2026-11-27T00:00:00Z' })
    const b = state({ practiceLog: { '2026-11-28': 9 }, completedLessons: ['b'], updatedAt: '2026-11-28T00:00:00Z' })
    const m = mergeProgress(a, b)
    expect(sameProgress(mergeProgress(m, b), m)).toBe(true)
    expect(sameProgress(mergeProgress(m, a), m)).toBe(true)
  })
})

describe('sameProgress', () => {
  it('ignores key order', () => {
    const a = state({ practiceLog: { '2026-11-27': 5, '2026-11-28': 1 } })
    const b = state({ practiceLog: { '2026-11-28': 1, '2026-11-27': 5 } })
    expect(sameProgress(a, b)).toBe(true)
  })
})
