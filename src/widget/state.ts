/**
 * What the home screen widget shows, worked out from a small snapshot of the
 * learner's progress. Pure and platform-free so it can be unit tested and run
 * in the widget's background task, which wakes up without the app's screens.
 */
import { dayKey } from '@/lib/progress/days'
import { applyRestDays, currentStreak } from '@/lib/progress/streak'
import { emptyInstrumentProgress } from '@/lib/progress/defaults'
import type { InstrumentProgress, ProgressState } from '@/lib/progress/types'

/** The widget's name in app.json's react-native-android-widget plugin. */
export const STREAK_WIDGET = 'Streak'

/** The app writes this whenever progress changes; the widget reads it. */
export const WIDGET_SNAPSHOT_KEY = 'encore.widget.v1'

export interface WidgetSnapshot {
  version: 1
  name: string
  onboarded: boolean
  dailyMinutes: number
  practiceLog: Record<string, number>
  restDaysUsed: string[]
  restDaysAvailable: number
}

export type WidgetMood =
  /** Today's practice is done: Pip glows under the spotlight. */
  | 'done'
  /** A streak stands on yesterday and today isn't played yet. */
  | 'atRisk'
  /** Yesterday was missed, but a rest day can bridge it once they play. */
  | 'rescue'
  /** No streak yet, or it ended. */
  | 'fresh'
  /** The app hasn't been set up on this phone yet. */
  | 'new'

export interface WidgetView {
  mood: WidgetMood
  streak: number
  /** Whether the streak number is lit (practised today) or dimmed. */
  lit: boolean
  headline: string
  detail: string
  /** Read out by screen readers for the whole widget. */
  label: string
}

export function snapshotFrom(state: ProgressState): WidgetSnapshot {
  const p = state.byInstrument[state.profile.instrument] ?? emptyInstrumentProgress()
  return {
    version: 1,
    name: state.profile.name,
    onboarded: state.profile.onboarded,
    dailyMinutes: state.profile.dailyMinutes,
    practiceLog: Object.fromEntries(Object.entries(p.practiceLog).filter(([, m]) => m > 0)),
    restDaysUsed: p.restDaysUsed,
    restDaysAvailable: p.restDaysAvailable,
  }
}

const days = (n: number) => `${n}-day`

export function widgetView(snap: WidgetSnapshot | null, now: Date = new Date()): WidgetView {
  if (!snap || !snap.onboarded) {
    return { mood: 'new', streak: 0, lit: false, headline: 'Meet Pip', detail: 'Tap to play your first lesson', label: 'Encore. Tap to play your first lesson.' }
  }
  const today = dayKey(now)
  const p: InstrumentProgress = {
    ...emptyInstrumentProgress(),
    practiceLog: snap.practiceLog,
    restDaysUsed: snap.restDaysUsed,
    restDaysAvailable: snap.restDaysAvailable,
  }
  const minutesToday = p.practiceLog[today] ?? 0
  const streak = currentStreak(p, today)

  if (minutesToday > 0) {
    const detail = `${minutesToday} min today · ${streak === 1 ? 'day one' : `${days(streak)} streak`}`
    return { mood: 'done', streak, lit: true, headline: 'Encore tomorrow!', detail, label: `${streak} day streak. Today's practice is done. Encore tomorrow!` }
  }

  if (streak > 0) {
    const late = now.getHours() >= 20
    const detail = late ? 'The lights go down at midnight' : `Play ${snap.dailyMinutes} min to keep it`
    return { mood: 'atRisk', streak, lit: false, headline: 'Keep it going?', detail, label: `${streak} day streak. Not played today yet. ${detail}.` }
  }

  // A missed day that rest days can still bridge, once they play today.
  const bridged = applyRestDays(p, today)
  const saved = bridged !== p ? currentStreak(bridged, today) : 0
  if (saved > 0) {
    return {
      mood: 'rescue',
      streak: saved,
      lit: false,
      headline: 'Save your streak?',
      detail: 'A rest day covers yesterday if you play today',
      label: `${saved} day streak can be saved. A rest day covers yesterday if you play today.`,
    }
  }

  return { mood: 'fresh', streak: 0, lit: false, headline: 'Ready when you are', detail: `${snap.dailyMinutes} min starts a streak`, label: `No streak yet. ${snap.dailyMinutes} minutes starts a streak.` }
}
