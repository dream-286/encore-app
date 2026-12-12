import { describe, expect, it } from 'vitest'
import { widgetView, type WidgetSnapshot } from './state'

function snap(days: string[], extra: Partial<WidgetSnapshot> = {}): WidgetSnapshot {
  return {
    version: 1,
    name: 'Sam',
    onboarded: true,
    dailyMinutes: 10,
    practiceLog: Object.fromEntries(days.map((d) => [d, 12])),
    restDaysUsed: [],
    restDaysAvailable: 0,
    ...extra,
  }
}

const at = (day: string, hour = 9) => new Date(`${day}T${String(hour).padStart(2, '0')}:00:00`)

describe('widgetView', () => {
  it('asks a new learner to meet Pip', () => {
    expect(widgetView(null).mood).toBe('new')
    expect(widgetView(snap([], { onboarded: false })).mood).toBe('new')
  })
  it('celebrates once today is practised', () => {
    const v = widgetView(snap(['2026-12-08', '2026-12-09', '2026-12-10']), at('2026-12-10'))
    expect(v).toMatchObject({ mood: 'done', streak: 3, lit: true, headline: 'Encore tomorrow!' })
    expect(v.detail).toContain('12 min today')
  })
  it('worries when the streak is waiting on today', () => {
    const v = widgetView(snap(['2026-12-08', '2026-12-09']), at('2026-12-10'))
    expect(v).toMatchObject({ mood: 'atRisk', streak: 2, lit: false })
    expect(v.detail).toBe('Play 10 min to keep it')
  })
  it('gets more urgent in the evening', () => {
    expect(widgetView(snap(['2026-12-09']), at('2026-12-10', 21)).detail).toBe('The lights go down at midnight')
  })
  it('offers a rest day to save a streak after a missed day', () => {
    const v = widgetView(snap(['2026-12-07', '2026-12-08'], { restDaysAvailable: 1 }), at('2026-12-10'))
    expect(v).toMatchObject({ mood: 'rescue', streak: 2 })
  })
  it('starts fresh when the streak has ended', () => {
    expect(widgetView(snap(['2026-12-01']), at('2026-12-10'))).toMatchObject({ mood: 'fresh', streak: 0 })
  })
})
