/**
 * Types for the tables in supabase/migrations. Written by hand to match; once
 * the Supabase project exists you can regenerate them with
 *   npx supabase gen types typescript --project-id <ref> > src/lib/supabase/database.types.ts
 */

type Instrument = 'ukulele' | 'guitar' | 'piano' | 'drums'

type Table<Row, Required extends keyof Row = never> = {
  Row: Row
  Insert: Partial<Row> & Pick<Row, Required>
  Update: Partial<Row>
  Relationships: []
}

export type ProfileRow = {
  id: string
  display_name: string
  instrument: Instrument
  starting_level: 'new' | 'some' | 'songs'
  goals: string[]
  daily_minutes: 5 | 10 | 15 | 20
  onboarded: boolean
  started_on: string
  /** The avatar the learner picked (see src/lib/avatar), or null for their random one. */
  avatar: unknown | null
  created_at: string
  updated_at: string
}

export type InstrumentProgressRow = {
  user_id: string
  instrument: Instrument
  completed_lessons: string[]
  rest_days_available: number
  updated_at: string
}

export type PracticeDayRow = {
  user_id: string
  instrument: Instrument
  day: string
  minutes: number
  rest_day: boolean
  updated_at: string
}

export type BadgeRow = {
  id: string
  name: string
  description: string
  icon: string | null
  instrument: Instrument | null
  sort_order: number
}

export type QuestRow = {
  id: string
  title: string
  description: string
  metric: 'practice_minutes' | 'practice_days' | 'lessons' | 'streak'
  target: number
  cadence: 'daily' | 'weekly' | 'once'
  instrument: Instrument | null
  reward_badge_id: string | null
  active: boolean
  sort_order: number
}

export type UserBadgeRow = {
  user_id: string
  badge_id: string
  instrument: Instrument
  earned_at: string
}

export type UserQuestRow = {
  user_id: string
  quest_id: string
  period_start: string
  progress: number
  completed_at: string | null
  updated_at: string
}

export type LearnerStreakRow = {
  user_id: string
  instrument: Instrument
  current_streak: number
  longest_streak: number
  last_covered_day: string | null
}

export type Database = {
  public: {
    Tables: {
      profiles: Table<ProfileRow>
      instrument_progress: Table<InstrumentProgressRow, 'user_id' | 'instrument'>
      practice_days: Table<PracticeDayRow, 'user_id' | 'instrument' | 'day'>
      badges: Table<BadgeRow, 'id' | 'name' | 'description'>
      quests: Table<QuestRow, 'id' | 'title' | 'description' | 'metric' | 'target'>
      user_badges: Table<UserBadgeRow, 'user_id' | 'badge_id' | 'instrument'>
      user_quests: Table<UserQuestRow, 'user_id' | 'quest_id' | 'period_start'>
    }
    Views: {
      learner_streaks: { Row: LearnerStreakRow; Relationships: [] }
    }
    Functions: {
      delete_my_account: { Args: Record<string, never>; Returns: undefined }
      merge_instrument_progress: {
        Args: {
          p_instrument: string
          p_completed_lessons: string[]
          p_rest_days_available: number
          p_practice: Record<string, number>
          p_rest_days_used: string[]
          p_badges: string[]
          p_edited_at: string
        }
        Returns: undefined
      }
    }
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}
