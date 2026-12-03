import { emptyInstrumentProgress } from './defaults'
import type { InstrumentProgress, ProgressState } from './types'

/** Later ISO time wins; a missing time counts as oldest. */
function newer(a?: string, b?: string): boolean {
  return (a ?? '') >= (b ?? '')
}

function union(a: string[], b: string[]): string[] {
  const seen = new Set(a)
  return [...a, ...b.filter((x) => !seen.has(x) && seen.add(x))]
}

export function mergeInstrument(a: InstrumentProgress, b: InstrumentProgress): InstrumentProgress {
  const practiceLog: Record<string, number> = { ...a.practiceLog }
  for (const [day, minutes] of Object.entries(b.practiceLog)) {
    practiceLog[day] = Math.max(practiceLog[day] ?? 0, minutes)
  }
  const aNewer = newer(a.updatedAt, b.updatedAt)
  const updatedAt = aNewer ? a.updatedAt : b.updatedAt
  return {
    completedLessons: union(a.completedLessons, b.completedLessons),
    practiceLog,
    restDaysAvailable: aNewer ? a.restDaysAvailable : b.restDaysAvailable,
    restDaysUsed: union(a.restDaysUsed, b.restDaysUsed).sort(),
    badges: union(a.badges, b.badges),
    ...(updatedAt ? { updatedAt } : {}),
  }
}

/**
 * Combine this device's progress with the copy from the server so neither
 * side loses work: practice minutes per day keep the larger value, lessons,
 * rest days used and badges are unions, and the profile and rest days still
 * available follow whichever side was edited last. The database applies the
 * same rules (merge_instrument_progress), so the order of syncs doesn't matter.
 */
export function mergeProgress(local: ProgressState, remote: ProgressState): ProgressState {
  const ids = new Set([...Object.keys(local.byInstrument), ...Object.keys(remote.byInstrument)]) as Set<keyof ProgressState['byInstrument']>
  const byInstrument: ProgressState['byInstrument'] = {}
  for (const id of ids) {
    const l = local.byInstrument[id]
    const r = remote.byInstrument[id]
    byInstrument[id] = l && r ? mergeInstrument(l, r) : (l ?? r ?? emptyInstrumentProgress())
  }
  const profile = newer(local.profile.updatedAt, remote.profile.updatedAt) ? local.profile : remote.profile
  const createdAt = [local.profile.createdAt, remote.profile.createdAt].sort()[0]!
  return { version: 1, profile: { ...profile, createdAt }, byInstrument }
}

/** Key-order-independent JSON, for checking whether two states hold the same data. */
export function canonical(value: unknown): string {
  return JSON.stringify(value, (_key, v: unknown) =>
    v && typeof v === 'object' && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v as Record<string, unknown>).sort(([x], [y]) => (x < y ? -1 : x > y ? 1 : 0)))
      : v,
  )
}

export function sameProgress(a: ProgressState, b: ProgressState): boolean {
  return canonical(a) === canonical(b)
}
