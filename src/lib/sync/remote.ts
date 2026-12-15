import type { InstrumentId } from '@/data/types'
import { sanitizeAvatar } from '@/lib/avatar/avatar'
import { emptyInstrumentProgress } from '@/lib/progress/defaults'
import { canonical } from '@/lib/progress/merge'
import type { DailyMinutes, InstrumentProgress, ProgressState, StartingLevel } from '@/lib/progress/types'
import type { EncoreClient } from '@/lib/supabase/client'
import type { InstrumentProgressRow, PracticeDayRow, ProfileRow, UserBadgeRow } from '@/lib/supabase/database.types'

/** Turn a learner's rows from the database into the app's progress shape. */
export function rowsToProgress(
  profile: ProfileRow,
  progress: InstrumentProgressRow[],
  days: PracticeDayRow[],
  badges: UserBadgeRow[],
): ProgressState {
  const byInstrument: ProgressState['byInstrument'] = {}
  const get = (id: InstrumentId): InstrumentProgress => (byInstrument[id] ??= emptyInstrumentProgress())
  for (const row of progress) {
    const p = get(row.instrument)
    p.completedLessons = [...row.completed_lessons]
    p.restDaysAvailable = row.rest_days_available
    p.updatedAt = row.updated_at
  }
  for (const row of [...days].sort((a, b) => (a.day < b.day ? -1 : 1))) {
    const p = get(row.instrument)
    if (row.minutes > 0) p.practiceLog[row.day] = row.minutes
    if (row.rest_day) p.restDaysUsed.push(row.day)
  }
  for (const row of badges) {
    const p = get(row.instrument)
    if (!p.badges.includes(row.badge_id)) p.badges.push(row.badge_id)
  }
  const avatar = sanitizeAvatar(profile.avatar)
  return {
    version: 1,
    profile: {
      name: profile.display_name,
      instrument: profile.instrument,
      startingLevel: profile.starting_level as StartingLevel,
      goals: [...profile.goals],
      dailyMinutes: profile.daily_minutes as DailyMinutes,
      onboarded: profile.onboarded,
      createdAt: profile.started_on,
      ...(avatar ? { avatar } : {}),
      updatedAt: profile.updated_at,
    },
    byInstrument,
  }
}

/** The profile columns the app writes. */
export function profileToRow(state: ProgressState) {
  const p = state.profile
  return {
    display_name: p.name.trim().slice(0, 40),
    instrument: p.instrument,
    starting_level: p.startingLevel,
    goals: p.goals.slice(0, 10),
    daily_minutes: p.dailyMinutes,
    onboarded: p.onboarded,
    avatar: sanitizeAvatar(p.avatar) ?? null,
  }
}

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message)
  return res.data
}

/**
 * Fetch the signed-in learner's progress, creating their profile on first
 * sign-in. Row-level security limits every query to their own rows.
 */
export async function pullLearner(client: EncoreClient, userId: string): Promise<ProgressState | null> {
  const [profile, progress, days, badges] = await Promise.all([
    client.from('profiles').select('*').eq('id', userId).maybeSingle(),
    client.from('instrument_progress').select('*').eq('user_id', userId),
    client.from('practice_days').select('*').eq('user_id', userId),
    client.from('user_badges').select('*').eq('user_id', userId),
  ])
  let row = check(profile)
  if (!row) {
    // First sign-in: Clerk made the account, so make the profile row here.
    // Row-level security only lets a learner create their own.
    row = check(await client.from('profiles').upsert({ id: userId }, { onConflict: 'id', ignoreDuplicates: true }).select('*').maybeSingle())
    row ??= check(await client.from('profiles').select('*').eq('id', userId).maybeSingle())
  }
  if (!row) return null
  return rowsToProgress(row, check(progress) ?? [], check(days) ?? [], check(badges) ?? [])
}

/**
 * Send this device's progress up. The database merges it with what's there
 * (see merge_instrument_progress), so pushing never erases another device's work.
 * The profile is only written when this device's copy is the newer one.
 */
export async function pushLearner(
  client: EncoreClient,
  userId: string,
  state: ProgressState,
  remote: ProgressState | null,
): Promise<void> {
  const profileChanged = !remote || JSON.stringify(profileToRow(state)) !== JSON.stringify(profileToRow(remote))
  if (profileChanged && (state.profile.updatedAt ?? '') >= (remote?.profile.updatedAt ?? '')) {
    check(await client.from('profiles').update(profileToRow(state)).eq('id', userId))
  }
  for (const [instrument, p] of Object.entries(state.byInstrument) as [InstrumentId, InstrumentProgress][]) {
    const there = remote?.byInstrument[instrument]
    if (there && canonical(there) === canonical(p)) continue
    check(
      await client.rpc('merge_instrument_progress', {
        p_instrument: instrument,
        p_completed_lessons: p.completedLessons,
        p_rest_days_available: p.restDaysAvailable,
        p_practice: p.practiceLog,
        p_rest_days_used: p.restDaysUsed,
        p_badges: p.badges,
        p_edited_at: p.updatedAt ?? new Date(0).toISOString(),
      }),
    )
  }
}
