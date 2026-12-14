import { describe, expect, it } from 'vitest'
import type { ProfileRow } from '@/lib/supabase/database.types'
import { profileToRow, rowsToProgress } from './remote'

const profile: ProfileRow = {
  id: 'c1',
  display_name: 'Mia',
  instrument: 'ukulele',
  starting_level: 'some',
  goals: ['songs'],
  daily_minutes: 10,
  onboarded: true,
  started_on: '2026-11-01',
  avatar: { style: 'moods', seed: 'abc', background: '#4cc9f0' },
  created_at: '2026-11-01T00:00:00Z',
  updated_at: '2026-11-20T00:00:00Z',
}

describe('rowsToProgress', () => {
  it('rebuilds profile, practice log, rest days and badges per instrument', () => {
    const s = rowsToProgress(
      profile,
      [{ user_id: 'c1', instrument: 'ukulele', completed_lessons: ['a'], rest_days_available: 1, updated_at: '2026-11-27T00:00:00Z' }],
      [
        { user_id: 'c1', instrument: 'ukulele', day: '2026-11-27', minutes: 12, rest_day: false, updated_at: '' },
        { user_id: 'c1', instrument: 'ukulele', day: '2026-11-26', minutes: 0, rest_day: true, updated_at: '' },
      ],
      [{ user_id: 'c1', badge_id: 'first-note', instrument: 'ukulele', earned_at: '' }],
    )
    expect(s.profile).toMatchObject({ name: 'Mia', startingLevel: 'some', dailyMinutes: 10, createdAt: '2026-11-01', updatedAt: '2026-11-20T00:00:00Z' })
    expect(s.byInstrument.ukulele).toEqual({
      completedLessons: ['a'],
      practiceLog: { '2026-11-27': 12 },
      restDaysAvailable: 1,
      restDaysUsed: ['2026-11-26'],
      badges: ['first-note'],
      updatedAt: '2026-11-27T00:00:00Z',
    })
  })

  it('round-trips the profile columns', () => {
    expect(profileToRow(rowsToProgress(profile, [], [], []))).toEqual({
      display_name: 'Mia',
      instrument: 'ukulele',
      starting_level: 'some',
      goals: ['songs'],
      daily_minutes: 10,
      onboarded: true,
      avatar: { style: 'moods', seed: 'abc', background: '#4cc9f0' },
    })
  })

  it('leaves out an avatar it cannot draw', () => {
    expect(rowsToProgress({ ...profile, avatar: { style: 'dragons', seed: 'x' } }, [], [], []).profile.avatar).toBeUndefined()
    expect(profileToRow(rowsToProgress({ ...profile, avatar: null }, [], [], [])).avatar).toBeNull()
  })
})
