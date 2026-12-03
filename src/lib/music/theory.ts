/** Instrument-free theory: scales, intervals, keys and the chords that belong to them. */
import { midi, pitchClass, pitchClassName } from './notes'

export const NOTE_NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'B♭', 'B'] as const

export interface ScaleDef {
  id: string
  name: string
  root: string
  steps: number[]
  about: string
}

/** Semitone steps from the root. */
export const SCALE_FORMULAS = {
  major: [0, 2, 4, 5, 7, 9, 11],
  naturalMinor: [0, 2, 3, 5, 7, 8, 10],
  majorPentatonic: [0, 2, 4, 7, 9],
  minorPentatonic: [0, 3, 5, 7, 10],
  blues: [0, 3, 5, 6, 7, 10],
} as const

export const SCALES: ScaleDef[] = [
  { id: 'c-major', name: 'C major', root: 'C', steps: [...SCALE_FORMULAS.major], about: 'The white keys of a piano: no sharps or flats. Most first songs live here.' },
  { id: 'a-minor', name: 'A natural minor', root: 'A', steps: [...SCALE_FORMULAS.naturalMinor], about: 'The same seven notes as C major, starting from A. That makes it C major’s relative minor.' },
  { id: 'g-major', name: 'G major', root: 'G', steps: [...SCALE_FORMULAS.major], about: 'One sharp, F♯. Songs with G, C and D7 are usually in G.' },
  { id: 'f-major', name: 'F major', root: 'F', steps: [...SCALE_FORMULAS.major], about: 'One flat, B♭. Comfortable for singing in a lower range.' },
  { id: 'c-major-pent', name: 'C major pentatonic', root: 'C', steps: [...SCALE_FORMULAS.majorPentatonic], about: 'Five notes with no clashes. Anything you play from it over C, F or G sounds sweet.' },
  { id: 'a-minor-pent', name: 'A minor pentatonic', root: 'A', steps: [...SCALE_FORMULAS.minorPentatonic], about: 'The go-to scale for improvising over Am, Dm and E7, and over blues in A.' },
  { id: 'a-blues', name: 'A blues', root: 'A', steps: [...SCALE_FORMULAS.blues], about: 'Minor pentatonic plus one “blue” note, E♭, for a bit of grit.' },
]

const FLAT_KEYS = new Set([5, 10, 3, 8, 1]) // F, B♭, E♭, A♭, D♭ spell with flats

/** Pitch-class names of a scale, spelled with flats for flat keys. */
export function scaleNotes(root: string, steps: readonly number[]): string[] {
  const r = pitchClass(root)
  const flats = FLAT_KEYS.has(r)
  const sharpNames = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']
  const flatNames = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B']
  return steps.map((s) => {
    const pc = (r + s) % 12
    // Sharp keys keep E♭ and B♭ for the minor-ish notes used in blues and minor scales.
    if (!flats && (pc === 3 || pc === 10) && !steps.includes(1)) return flatNames[pc]!
    return (flats ? flatNames : sharpNames)[pc]!
  })
}

/** Fret positions (string index, fret) for a set of pitch classes, frets 0..maxFret. */
export function fretboardPositions(tuning: string[], notes: string[], maxFret = 12) {
  const pcs = new Set(notes.map(pitchClass))
  const out: Array<{ string: number; fret: number; pc: number }> = []
  tuning.forEach((open, s) => {
    for (let f = 0; f <= maxFret; f++) {
      const pc = (midi(open) + f) % 12
      if (pcs.has(pc)) out.push({ string: s, fret: f, pc })
    }
  })
  return out
}

export const INTERVALS = [
  { semitones: 0, name: 'Unison', short: 'P1', feel: 'The same note twice.' },
  { semitones: 1, name: 'Minor 2nd', short: 'm2', feel: 'Tense, like the shark music.' },
  { semitones: 2, name: 'Major 2nd', short: 'M2', feel: 'A step up a scale: “Do, re”.' },
  { semitones: 3, name: 'Minor 3rd', short: 'm3', feel: 'Gentle and a bit sad; the sound of a minor chord.' },
  { semitones: 4, name: 'Major 3rd', short: 'M3', feel: 'Bright; the sound of a major chord.' },
  { semitones: 5, name: 'Perfect 4th', short: 'P4', feel: 'Open, like the start of a wedding march.' },
  { semitones: 6, name: 'Tritone', short: 'TT', feel: 'Restless; wants to move.' },
  { semitones: 7, name: 'Perfect 5th', short: 'P5', feel: 'Strong and hollow, like a power chord.' },
  { semitones: 8, name: 'Minor 6th', short: 'm6', feel: 'Bittersweet.' },
  { semitones: 9, name: 'Major 6th', short: 'M6', feel: 'Warm and leaping.' },
  { semitones: 10, name: 'Minor 7th', short: 'm7', feel: 'Bluesy; the extra note in a 7th chord.' },
  { semitones: 11, name: 'Major 7th', short: 'M7', feel: 'Dreamy, just short of home.' },
  { semitones: 12, name: 'Octave', short: 'P8', feel: 'The same note, higher.' },
] as const

/** The note `semitones` above a pitch, as scientific pitch (C4 + 7 = G4). */
export function transpose(pitch: string, semitones: number): string {
  const m = midi(pitch) + semitones
  const name = pitchClassName(m % 12).replace('♯', '#')
  return `${name.replace('#', '♯')}${Math.floor(m / 12) - 1}`
}

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII']

/** The seven chords built on a major scale: I ii iii IV V vi vii°. */
export function diatonicChords(root: string): Array<{ numeral: string; name: string; quality: 'major' | 'minor' | 'diminished' }> {
  const notes = scaleNotes(root, SCALE_FORMULAS.major)
  const quality = ['major', 'minor', 'minor', 'major', 'major', 'minor', 'diminished'] as const
  return notes.map((n, i) => {
    const q = quality[i]!
    return {
      numeral: q === 'major' ? ROMAN[i]! : q === 'minor' ? ROMAN[i]!.toLowerCase() : `${ROMAN[i]!.toLowerCase()}°`,
      name: q === 'major' ? n : q === 'minor' ? `${n}m` : `${n}dim`,
      quality: q,
    }
  })
}
