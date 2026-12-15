/**
 * What happened in each practice session: lessons finished, drills played,
 * tuner and metronome use, plus the learner's own journal notes and the
 * songs they've marked as learned.
 *
 * This stays on the device. Minutes, lessons, streaks and badges are what
 * sync to the account (see ProgressProvider); this log adds detail for the
 * Journal, Today's plan and daily quests.
 */
import { useSyncExternalStore } from 'react'
import type { InstrumentId } from '@/data/types'
import { dayKey } from './days'
import { addMiss, answerReview, type ReviewItem, type ReviewTarget } from './review'
import { safeLocalStorage } from './store'
import type { DayKey } from './types'

export type ActivityKind = 'lesson' | 'drill' | 'tuner' | 'metronome' | 'ear' | 'song' | 'playground' | 'review'

export interface ActivityEntry {
  id: string
  at: string
  day: DayKey
  instrument: InstrumentId
  kind: ActivityKind
  title: string
  minutes?: number
  /** Lesson or song id. */
  ref?: string
  score?: { right: number; total: number }
}

export interface JournalNote {
  id: string
  at: string
  day: DayKey
  instrument: InstrumentId
  text: string
}

export interface ActivityState {
  version: 1
  entries: ActivityEntry[]
  notes: JournalNote[]
  songsLearned: Partial<Record<InstrumentId, string[]>>
  /** Missed questions and chords waiting to come back (see review.ts). */
  review: ReviewItem[]
}

let state: ActivityState | null = null
const listeners = new Set<() => void>()

export const ACTIVITY_KEY = 'encore.activity.v1'
/** Each signed-in learner gets their own log on a shared device. */
let key = ACTIVITY_KEY

/** Switch to the log of whoever is signed in (null = not signed in). */
export function setActivityOwner(userId: string | null) {
  const next = userId ? `${ACTIVITY_KEY}.user.${userId}` : ACTIVITY_KEY
  if (next === key) return
  key = next
  state = null
  // No need to notify: the app remounts progress screens when the learner changes.
}
const MAX_ENTRIES = 1500

const empty = (): ActivityState => ({ version: 1, entries: [], notes: [], songsLearned: {}, review: [] })

function load(): ActivityState {
  try {
    const raw = safeLocalStorage()?.getItem(key)
    if (!raw) return empty()
    const parsed = JSON.parse(raw) as ActivityState
    return parsed.version === 1 ? { ...empty(), ...parsed } : empty()
  } catch {
    return empty()
  }
}


function current(): ActivityState {
  return (state ??= load())
}

function commit(next: ActivityState) {
  state = next
  try {
    safeLocalStorage()?.setItem(key, JSON.stringify(next))
  } catch {
    /* storage full or private mode: keep it for this visit */
  }
  listeners.forEach((l) => l())
}

const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`

export function recordActivity(entry: Omit<ActivityEntry, 'id' | 'at' | 'day'>, now = new Date()) {
  const s = current()
  const full: ActivityEntry = { ...entry, id: uid(), at: now.toISOString(), day: dayKey(now) }
  commit({ ...s, entries: [...s.entries, full].slice(-MAX_ENTRIES) })
}

export function addNote(instrument: InstrumentId, text: string, now = new Date()) {
  const s = current()
  const note: JournalNote = { id: uid(), at: now.toISOString(), day: dayKey(now), instrument, text: text.trim().slice(0, 2000) }
  if (!note.text) return
  commit({ ...s, notes: [...s.notes, note] })
}

export function deleteNote(id: string) {
  const s = current()
  commit({ ...s, notes: s.notes.filter((n) => n.id !== id) })
}

export function toggleSongLearned(instrument: InstrumentId, songId: string) {
  const s = current()
  const list = s.songsLearned[instrument] ?? []
  const next = list.includes(songId) ? list.filter((x) => x !== songId) : [...list, songId]
  commit({ ...s, songsLearned: { ...s.songsLearned, [instrument]: next } })
}

/** A question was answered wrongly, or a chord didn't come out: bring it back later. */
export function recordMiss(target: ReviewTarget, now = new Date()) {
  const s = current()
  commit({ ...s, review: addMiss(s.review, target, dayKey(now)) })
}

/** The learner answered a review card. */
export function recordReviewAnswer(id: string, right: boolean, now = new Date()) {
  const s = current()
  commit({ ...s, review: answerReview(s.review, id, right, dayKey(now)) })
}

/** Forget everything (used when progress is reset or the account is deleted). */
export function clearActivity() {
  try {
    safeLocalStorage()?.removeItem(key)
  } catch {
    /* ignore */
  }
  commit(empty())
}

function subscribe(l: () => void) {
  listeners.add(l)
  return () => listeners.delete(l)
}

export function useActivity(): ActivityState {
  return useSyncExternalStore(subscribe, current, current)
}

/** Entries for one instrument on one day. */
export function entriesOn(s: ActivityState, instrument: InstrumentId, day: DayKey) {
  return s.entries.filter((e) => e.instrument === instrument && e.day === day)
}
