import { describe, expect, it } from 'vitest'
import { DEFAULT_REMINDER, formatReminderTime, sanitizeReminder, shiftReminderTime, upcomingReminders, type ReminderContext } from './plan'

const on = { enabled: true, hour: 19, minute: 30 }
const ctx = (over: Partial<ReminderContext> = {}): ReminderContext => ({
  now: new Date(2026, 11, 15, 9, 0),
  practicedToday: false,
  streak: 0,
  instrumentName: 'Ukulele',
  ...over,
})

describe('upcomingReminders', () => {
  it('schedules nothing when switched off', () => {
    expect(upcomingReminders(DEFAULT_REMINDER, ctx())).toEqual([])
  })

  it('schedules a week starting today at the chosen time', () => {
    const r = upcomingReminders(on, ctx())
    expect(r).toHaveLength(7)
    expect(r[0]!.at).toEqual(new Date(2026, 11, 15, 19, 30))
    expect(r[6]!.at).toEqual(new Date(2026, 11, 21, 19, 30))
  })

  it("skips today's once the learner has practised", () => {
    const r = upcomingReminders(on, ctx({ practicedToday: true }))
    expect(r).toHaveLength(6)
    expect(r[0]!.at).toEqual(new Date(2026, 11, 16, 19, 30))
  })

  it("skips today's once its time has passed", () => {
    const r = upcomingReminders(on, ctx({ now: new Date(2026, 11, 15, 20, 0) }))
    expect(r[0]!.at.getDate()).toBe(16)
  })

  it('mentions the streak that is at stake', () => {
    expect(upcomingReminders(on, ctx({ streak: 5 }))[0]!.title).toBe('Keep your 5-day streak going')
    const done = upcomingReminders(on, ctx({ streak: 6, practicedToday: true }))
    expect(done[0]!.title).toBe('Keep your 6-day streak going')
    expect(done[1]!.title).not.toContain('streak')
  })

  it('uses the name and instrument', () => {
    const r = upcomingReminders(on, ctx({ name: 'Sam', streak: 3 }))
    expect(r[0]!.body).toBe('Sam, a few minutes on your ukulele before midnight keeps it alive.')
    expect(r[1]!.title).toBe('Sam, time to practise')
  })
})

describe('reminder time', () => {
  it('formats for a 12- or 24-hour clock', () => {
    expect(formatReminderTime({ hour: 0, minute: 5 })).toBe('12:05 AM')
    expect(formatReminderTime({ hour: 19, minute: 30 })).toBe('7:30 PM')
    expect(formatReminderTime({ hour: 7, minute: 0 }, false)).toBe('07:00')
  })

  it('wraps round midnight when shifted', () => {
    expect(shiftReminderTime({ ...on, hour: 23, minute: 45 }, 30)).toMatchObject({ hour: 0, minute: 15 })
    expect(shiftReminderTime({ ...on, hour: 0, minute: 0 }, -15)).toMatchObject({ hour: 23, minute: 45 })
  })

  it('falls back to defaults for bad saved values', () => {
    expect(sanitizeReminder(null)).toEqual(DEFAULT_REMINDER)
    expect(sanitizeReminder({ enabled: true, hour: 31, minute: -1 })).toEqual({ ...DEFAULT_REMINDER, enabled: true })
  })
})
