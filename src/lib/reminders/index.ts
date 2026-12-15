/**
 * Daily practice reminders on the phone. The learner turns them on and picks
 * a time in Profile (or while setting up). Settings stay on this device.
 *
 * Whenever progress changes, `refreshReminders` lays out the next week of
 * notifications again, so today's disappears as soon as they've practised.
 */
import { useSyncExternalStore } from 'react'
import { Platform } from 'react-native'
import { getInstrument } from '@/data'
import { dayKey } from '@/lib/progress/days'
import { emptyInstrumentProgress } from '@/lib/progress/defaults'
import { currentStreak } from '@/lib/progress/streak'
import type { ProgressState } from '@/lib/progress/types'
import { DEFAULT_REMINDER, sanitizeReminder, upcomingReminders, type ReminderSettings } from './plan'

export * from './plan'

const KEY = 'encore.reminders.v1'
const CHANNEL = 'practice'
const listeners = new Set<() => void>()
let settings: ReminderSettings | null = null
let lastState: ProgressState | null = null
let lastPlan = ''

type NotificationsLib = typeof import('expo-notifications')
let lib: NotificationsLib | null | undefined

function notifications(): NotificationsLib | null {
  if (lib !== undefined) return lib
  lib = null
  if (Platform.OS === 'web') return lib
  try {
    lib = require('expo-notifications') as NotificationsLib
    // Reminders are for when the app is closed. If one lands while Encore is
    // open, keep it quiet in the shade rather than over the lesson.
    lib.setNotificationHandler({
      handleNotification: async () => ({ shouldShowBanner: false, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
    })
  } catch {
    lib = null
  }
  return lib
}

function storage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    return null
  }
}

export function reminderSettings(): ReminderSettings {
  if (settings) return settings
  try {
    const raw = storage()?.getItem(KEY)
    settings = raw ? sanitizeReminder(JSON.parse(raw)) : DEFAULT_REMINDER
  } catch {
    settings = DEFAULT_REMINDER
  }
  return settings
}

export function useReminderSettings(): ReminderSettings {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    reminderSettings,
    reminderSettings,
  )
}

export type PermissionResult = 'granted' | 'denied' | 'unavailable'

/** Ask Android (13+) for permission to post notifications. */
export async function requestReminderPermission(): Promise<PermissionResult> {
  const n = notifications()
  if (!n) return 'unavailable'
  try {
    const current = await n.getPermissionsAsync()
    if (current.granted) return 'granted'
    if (!current.canAskAgain) return 'denied'
    const asked = await n.requestPermissionsAsync()
    return asked.granted ? 'granted' : 'denied'
  } catch {
    return 'unavailable'
  }
}

/**
 * Save new settings and reschedule. Turning reminders on asks for
 * permission first; if it's refused they stay off and this says why.
 */
export async function setReminderSettings(next: ReminderSettings): Promise<PermissionResult | 'ok'> {
  if (next.enabled && !reminderSettings().enabled) {
    const perm = await requestReminderPermission()
    if (perm !== 'granted') return perm
  }
  settings = sanitizeReminder(next)
  try {
    storage()?.setItem(KEY, JSON.stringify(settings))
  } catch {
    /* storage full: keep it for this session */
  }
  listeners.forEach((l) => l())
  if (lastState) await refreshReminders(lastState)
  else if (!settings.enabled) await cancelReminders()
  return 'ok'
}

async function cancelReminders() {
  const n = notifications()
  if (!n) return
  const all = await n.getAllScheduledNotificationsAsync()
  await Promise.all(all.filter((x) => x.content.data?.kind === 'practice-reminder').map((x) => n.cancelScheduledNotificationAsync(x.identifier)))
}

let queue: Promise<void> = Promise.resolve()

/** Lay out the next week of reminders for this progress. Cheap to call often. */
export function refreshReminders(state: ProgressState): Promise<void> {
  lastState = state
  const s = reminderSettings()
  const id = state.profile.instrument
  const progress = state.byInstrument[id] ?? emptyInstrumentProgress()
  const now = new Date()
  const today = dayKey(now)
  const plan = upcomingReminders(s, {
    now,
    practicedToday: (progress.practiceLog[today] ?? 0) > 0,
    streak: currentStreak(progress, today),
    instrumentName: getInstrument(id).name,
    name: state.profile.name,
  })
  // Progress saves often; only touch the system when the plan changes.
  const signature = JSON.stringify(plan)
  if (signature === lastPlan) return queue
  lastPlan = signature
  queue = queue.then(async () => {
    const n = notifications()
    if (!n) return
    try {
      await cancelReminders()
      if (!plan.length) return
      if (Platform.OS === 'android') await n.setNotificationChannelAsync(CHANNEL, { name: 'Practice reminders', importance: n.AndroidImportance.DEFAULT })
      for (const r of plan) {
        await n.scheduleNotificationAsync({
          content: { title: r.title, body: r.body, data: { kind: 'practice-reminder', url: '/today' } },
          trigger: { type: n.SchedulableTriggerInputTypes.DATE, date: r.at, channelId: CHANNEL },
        })
      }
    } catch {
      // Permission withdrawn in Settings, or no notification support (Expo Go
      // on some phones): try again on the next change.
      lastPlan = ''
    }
  })
  return queue
}

/** Tapping a reminder opens Today. Returns an unsubscribe function. */
export function onReminderTap(open: (url: string) => void): () => void {
  const n = notifications()
  if (!n) return () => {}
  const sub = n.addNotificationResponseReceivedListener((r) => {
    const url = r.notification.request.content.data?.url
    if (typeof url === 'string') open(url)
  })
  return () => sub.remove()
}
