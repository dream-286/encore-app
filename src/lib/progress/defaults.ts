import { dayKey } from './days'
import type { InstrumentProgress, ProgressState } from './types'

export function emptyInstrumentProgress(): InstrumentProgress {
  return { completedLessons: [], practiceLog: {}, restDaysAvailable: 0, restDaysUsed: [], badges: [] }
}

export function defaultProgress(today = new Date()): ProgressState {
  return {
    version: 1,
    profile: {
      name: '',
      instrument: 'ukulele',
      startingLevel: 'new',
      goals: [],
      dailyMinutes: 15,
      onboarded: false,
      createdAt: dayKey(today),
    },
    byInstrument: { ukulele: emptyInstrumentProgress() },
  }
}
