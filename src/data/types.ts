/**
 * Content types. Lessons, chords and curricula are plain JSON in src/data so
 * they can be edited without touching code, and later moved to Supabase
 * storage without changing these shapes.
 */

export type InstrumentId = 'ukulele' | 'guitar' | 'piano' | 'drums'
export type InstrumentFamily = 'fretted' | 'keyboard' | 'percussion'

export interface Instrument {
  id: InstrumentId
  name: string
  family: InstrumentFamily
  /** Only available instruments can be picked; the rest show "Coming soon". */
  available: boolean
  description: string
  tuning?: { name: string; strings: string[] }
  /** Short line under the name on the instrument picker. */
  blurb?: string
  goals?: string[]
  tools?: Array<'tuner' | 'metronome'>
}

export type Fret = number | 'x'
/** Fretted: 1 index … 4 little. Keyboard: 1 thumb … 5 little. 0 = none. */
export type Finger = 0 | 1 | 2 | 3 | 4 | 5
export type Difficulty = 1 | 2 | 3

export interface Chord {
  name: string
  type: string
  difficulty: Difficulty
  /** Fret per string, in tuning order (ukulele: G C E A). 0 = open, 'x' = muted. Empty for keyboard chords. */
  frets: Fret[]
  /**
   * Fretted: finger per string (1 index … 4 little, 0 none); the same finger on several strings is a barre.
   * Keyboard: finger per key in `keys` (1 thumb … 5 little).
   */
  fingers: Finger[]
  /** Keyboard only: the keys the right hand presses, low to high, as scientific pitch (C4 is middle C). */
  keys?: string[]
  notes: string[]
}

export interface ChordSet {
  instrument: InstrumentId
  tuning: string[]
  chords: Chord[]
}

export interface CurriculumLesson {
  id: string
  title: string
  minutes?: number
}

export interface CurriculumLevel {
  id: string
  name: string
  /** Onboarding goal this level serves, used for "For your goal" tags. */
  goal?: string
  milestone?: string
  /** Badge earned when every lesson in the level is done (see badges.json). */
  badge?: string
  lessons: CurriculumLesson[]
}

export interface Curriculum {
  instrument: InstrumentId
  levels: CurriculumLevel[]
}

/**
 * Something to look at beside a step's text. Every figure reads the
 * instrument from the lesson, so the same kinds work for any fretted tuning.
 */
export type Figure =
  /** Chord diagrams, each tap-to-hear. */
  | { kind: 'chords'; chords: string[] }
  /** The twelve notes, with up to two sets highlighted (for example "In C" and "In Am"). */
  | { kind: 'notes'; sets: Array<{ label: string; notes: string[] }> }
  /** A fretboard map. Each mark is a string index (tuning order) and a fret. */
  | { kind: 'fretboard'; frets?: number; marks: Array<{ string: number; fret: number; label?: string; root?: boolean }> }
  /**
   * A stretch of piano keys with some marked, each tap-to-hear. `from` and `to`
   * are the first and last keys drawn (default C4 to B4). A mark's finger
   * (1 thumb … 5 little) colours it; root marks it pink.
   */
  | { kind: 'keyboard'; from?: string; to?: string; marks: Array<{ key: string; label?: string; finger?: number; root?: boolean }> }
  /** The instrument's open strings, each tap-to-hear. */
  | { kind: 'strings' }
  /** A labelled drawing of the instrument. */
  | { kind: 'parts' }
  /** A strumming pattern, one slot per eighth note: D down, U up, - rest. */
  | { kind: 'pattern'; pattern: string; count?: string[] }
  /** Notes to hear one after another, as tap-to-hear buttons. */
  | { kind: 'sounds'; sounds: Array<{ label: string; notes: string[]; together?: boolean }> }

/** A sound for an ear check: a chord from the chord library, or notes. */
export interface Sound {
  label: string
  chord?: string
  notes?: string[]
  /** Play notes one after another rather than together. */
  melodic?: boolean
}

export type LessonStep =
  | { kind: 'intro'; title: string; goal: string; checklist: Array<{ label: string; minutes: number }>; note?: string }
  /** Explain one idea in a few short paragraphs. */
  | { kind: 'read'; title: string; heading: string; body: string[]; figure?: Figure; tip?: string }
  /** Learn one chord shape: diagram, finger list, hear it. */
  | { kind: 'shape'; title: string; heading?: string; chord: string; body?: string }
  /** Move between two chords: which fingers stay, lift, land or slide. */
  | { kind: 'learn'; title: string; heading?: string; body?: string; from: string; to: string }
  /** The theory behind a change: the notes two chords share. */
  | { kind: 'why'; title: string; heading?: string; body: string; chords: string[]; after?: string }
  | { kind: 'choice'; title: string; question: string; options: string[]; answer: number; explain: string; figure?: Figure }
  /** Hear a mystery sound and name it. */
  | { kind: 'ear'; title: string; question: string; hint?: string; options: Sound[] }
  /**
   * Play along with the metronome. Each chord lasts `beatsPerChord` beats,
   * the whole list repeats `rounds` times, and a pattern (if given) is strummed with you.
   */
  | {
      kind: 'drill'
      title: string
      heading?: string
      body?: string
      chords: string[]
      rounds: number
      bpm: number
      beatsPerChord?: number
      beatsPerBar?: number
      pattern?: string
    }
  /** Practice away from the screen: a short list to tick off. */
  | { kind: 'practice'; title: string; heading: string; body?: string; tasks: string[]; figure?: Figure }
  | { kind: 'complete'; title: string; message?: string }

export interface Lesson {
  id: string
  instrument: InstrumentId
  level: string
  title: string
  minutes: number
  summary: string
  /** Chords this lesson teaches, for "Recently learned" and the Songs filter. */
  teaches?: string[]
  steps: LessonStep[]
}

/**
 * What lists and cards need about a lesson, without its steps. All of these
 * load with the app (lessons.index.json); a lesson's steps load when it opens.
 */
export interface LessonMeta extends Omit<Lesson, 'steps'> {
  /** Where the full lesson lives, relative to src/data. */
  file: string
  /** The chords it works with, for the Up next card. */
  chords: string[]
}

export interface Badge {
  id: string
  name: string
  description: string
  icon: 'note' | 'flame' | 'star' | 'clock' | 'path' | 'moon' | 'song'
}

export interface SongSection {
  name: string
  /** One chord per bar. */
  bars: string[]
}

export interface Song {
  id: string
  title: string
  /** Where the song comes from, for example "Traditional, public domain". */
  source: string
  original?: boolean
  key: string
  beatsPerBar: number
  bpm: number
  difficulty: Difficulty
  pattern: string
  about: string
  sections: SongSection[]
}
