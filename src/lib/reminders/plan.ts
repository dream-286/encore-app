/**
 * Daily practice reminders: when they fire and what they say. Plain
 * functions with no phone APIs, so they're unit tested and the web app can
 * share them.
 *
 * Reminders are scheduled one day at a time for the week ahead (not as a
 * repeating alarm), so today's can be dropped once the learner has
 * practised. The app reschedules whenever progress changes or it opens.
 */

export interface ReminderSettings {
  enabled: boolean
  /** Local time of day, 24-hour clock. */
  hour: number
  minute: number
}

export const DEFAULT_REMINDER: ReminderSettings = { enabled: false, hour: 19, minute: 0 }

/** How far ahead to schedule. Opening the app tops the week back up. */
export const REMINDER_DAYS = 7

export interface ReminderContext {
  now: Date
  /** True once anything has been logged for today on this instrument. */
  practicedToday: boolean
  /** The current streak, counting today if it's already done. */
  streak: number
  instrumentName: string
  name?: string
}

export interface Reminder {
  at: Date
  title: string
  body: string
}

/** The time of day as the learner reads it: "7:00 PM" or "19:00". */
export function formatReminderTime({ hour, minute }: Pick<ReminderSettings, 'hour' | 'minute'>, hour12 = true): string {
  const mm = String(minute).padStart(2, '0')
  if (!hour12) return `${String(hour).padStart(2, '0')}:${mm}`
  const h = hour % 12 === 0 ? 12 : hour % 12
  return `${h}:${mm} ${hour < 12 ? 'AM' : 'PM'}`
}

/** Move the reminder time by some minutes, wrapping round midnight. */
export function shiftReminderTime(s: ReminderSettings, deltaMinutes: number): ReminderSettings {
  const total = (((s.hour * 60 + s.minute + deltaMinutes) % 1440) + 1440) % 1440
  return { ...s, hour: Math.floor(total / 60), minute: total % 60 }
}

/** Accept only sane saved values; anything else falls back to the default. */
export function sanitizeReminder(raw: unknown): ReminderSettings {
  if (!raw || typeof raw !== 'object') return DEFAULT_REMINDER
  const r = raw as Partial<ReminderSettings>
  const hour = Number.isInteger(r.hour) && r.hour! >= 0 && r.hour! < 24 ? r.hour! : DEFAULT_REMINDER.hour
  const minute = Number.isInteger(r.minute) && r.minute! >= 0 && r.minute! < 60 ? r.minute! : DEFAULT_REMINDER.minute
  return { enabled: r.enabled === true, hour, minute }
}

const GENERIC = [
  (i: string) => `A few minutes on your ${i} today keeps it in your fingers.`,
  (i: string) => `Pip has the metronome ready. Five minutes on your ${i}?`,
  (i: string) => `Short and often beats long and rare. Pick up your ${i} for a bit.`,
  (i: string) => `Today's plan is ready: a warm-up, a lesson and a drill on your ${i}.`,
]

/**
 * The reminders to schedule, soonest first. Today's is skipped once the
 * learner has practised or its time has passed.
 */
export function upcomingReminders(settings: ReminderSettings, ctx: ReminderContext, days = REMINDER_DAYS): Reminder[] {
  if (!settings.enabled) return []
  const instrument = ctx.instrumentName.toLowerCase()
  const hi = ctx.name?.trim() ? `${ctx.name.trim()}, ` : ''
  const out: Reminder[] = []
  for (let i = 0; i < days; i++) {
    const at = new Date(ctx.now.getFullYear(), ctx.now.getMonth(), ctx.now.getDate() + i, settings.hour, settings.minute, 0, 0)
    if (i === 0 && (ctx.practicedToday || at <= ctx.now)) continue
    // The streak still to protect on that day: today's (if not yet done) or
    // tomorrow's (if today is done). Further out we can't know, so keep it general.
    const streakAtStake = i === 0 ? ctx.streak : i === 1 && ctx.practicedToday ? ctx.streak : 0
    if (streakAtStake >= 2) {
      out.push({ at, title: `Keep your ${streakAtStake}-day streak going`, body: `${hi}a few minutes on your ${instrument} before midnight keeps it alive.` })
    } else {
      const day = Math.floor(at.getTime() / 86_400_000)
      out.push({ at, title: `${hi ? `${hi.slice(0, -2)}, time` : 'Time'} to practise`, body: GENERIC[day % GENERIC.length]!(instrument) })
    }
  }
  return out
}
