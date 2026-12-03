import type { DayKey } from './types'

export function dayKey(d: Date): DayKey {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function parseDay(key: DayKey): Date {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y!, m! - 1, d!)
}

export function addDays(key: DayKey, n: number): DayKey {
  const d = parseDay(key)
  d.setDate(d.getDate() + n)
  return dayKey(d)
}
