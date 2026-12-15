import type { InstrumentId } from '@/data/types'
import type { AvatarConfig } from '@/lib/avatar/avatar'

/** A calendar day in the learner's local time, as YYYY-MM-DD. */
export type DayKey = string

export type StartingLevel = 'new' | 'some' | 'songs'
export type DailyMinutes = 5 | 10 | 15 | 20

export interface Profile {
  name: string
  instrument: InstrumentId
  startingLevel: StartingLevel
  goals: string[]
  dailyMinutes: DailyMinutes
  onboarded: boolean
  createdAt: DayKey
  /** The avatar the learner picked. Missing means their random one (see useAvatar). */
  avatar?: AvatarConfig
  /** When the profile was last edited (ISO time), so sync can keep the newer copy. */
  updatedAt?: string
}

/** Progress is kept per instrument so a second instrument starts fresh. */
export interface InstrumentProgress {
  completedLessons: string[]
  /** Minutes practised per day. */
  practiceLog: Record<DayKey, number>
  /** Rest days earned and not yet spent (earn 1 per 7-day streak, hold up to 2). */
  restDaysAvailable: number
  /** Days a rest day covered, so the calendar can mark them. */
  restDaysUsed: DayKey[]
  badges: string[]
  /** When this instrument's progress was last edited (ISO time). */
  updatedAt?: string
}

export interface ProgressState {
  version: 1
  profile: Profile
  byInstrument: Partial<Record<InstrumentId, InstrumentProgress>>
}
