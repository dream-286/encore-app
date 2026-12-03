import type { Badge, ChordSet, Curriculum, Instrument, InstrumentId, Lesson, Song } from './types'
import badgesJson from './badges.json'
import instrumentsJson from './instruments.json'
import guitarChords from './chords/guitar.json'
import pianoChords from './chords/piano.json'
import ukuleleChords from './chords/ukulele.json'
import guitarCurriculum from './curriculum/guitar.json'
import pianoCurriculum from './curriculum/piano.json'
import ukuleleCurriculum from './curriculum/ukulele.json'
import patternsJson from './patterns.json'
import songsJson from './songs.json'
import theoryJson from './theory.json'
import { lessonList } from './lessons.generated'

export * from './types'

export const instruments = instrumentsJson as Instrument[]

export const chordSets: Partial<Record<InstrumentId, ChordSet>> = {
  ukulele: ukuleleChords as ChordSet,
  guitar: guitarChords as ChordSet,
  piano: pianoChords as ChordSet,
}

export const curricula: Partial<Record<InstrumentId, Curriculum>> = {
  ukulele: ukuleleCurriculum as Curriculum,
  guitar: guitarCurriculum as Curriculum,
  piano: pianoCurriculum as Curriculum,
}

/**
 * Every lesson file in ./lessons (ukulele) and its instrument folders
 * (./lessons/guitar, ./lessons/piano), keyed by id. After adding a file,
 * run `npm run gen:lessons` to register it.
 */
export const lessons: Record<string, Lesson> = Object.fromEntries(lessonList.map((l) => [l.id, l]))

export const badges = badgesJson as Badge[]
export const songs = songsJson as Song[]

export interface StrumPattern {
  id: string
  name: string
  pattern: string
  beatsPerBar: number
  about: string
}
export const strumPatterns = patternsJson as StrumPattern[]

export function getInstrument(id: InstrumentId): Instrument {
  const found = instruments.find((i) => i.id === id)
  if (!found) throw new Error(`Unknown instrument: ${id}`)
  return found
}

export function getChord(instrument: InstrumentId, name: string) {
  return chordSets[instrument]?.chords.find((c) => c.name === name)
}

/** True for piano and keyboard, where chords are keys rather than frets. */
export function isKeyboard(instrument: InstrumentId): boolean {
  return getInstrument(instrument).family === 'keyboard'
}

/**
 * Open-string names without octaves, for diagram labels ("G", "C", "E", "A").
 * Guitar's two E strings are told apart the usual way: E for the low one, e for the high one.
 * Empty for keyboards.
 */
export function stringNames(instrument: InstrumentId): string[] {
  const names = chordSets[instrument]?.tuning.map((s) => s.replace(/-?\d+$/, '')) ?? []
  if (names.length > 4 && names[0] === names.at(-1)) names[names.length - 1] = names.at(-1)!.toLowerCase()
  return names
}

/** String names for sentences: "low E" and "high E" on guitar, otherwise the same as stringNames. */
export function stringLabels(instrument: InstrumentId): string[] {
  const names = stringNames(instrument)
  if (names.length > 4 && names[0]!.toLowerCase() === names.at(-1)!.toLowerCase()) {
    return names.map((n, i) => (i === 0 ? `low ${n}` : i === names.length - 1 ? `high ${n.toUpperCase()}` : n))
  }
  return names
}

export interface TheoryTopic {
  id: string
  title: string
  summary: string
  body: string[]
  /** Interactive panel shown with the topic. */
  tool: 'notemap' | 'intervals' | 'scales' | 'chords' | 'keys' | 'rhythm'
  /** Path lesson that teaches this on each instrument, for "Learn it in a lesson". */
  lessons: Partial<Record<InstrumentId, string>>
}
export const theoryTopics = theoryJson as TheoryTopic[]
