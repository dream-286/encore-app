import type { Chord } from '@/data/types'
import { midi, pitchClass } from './notes'

/**
 * MIDI notes a chord sounds: for fretted chords, on the given tuning in string
 * order with muted strings skipped; for keyboard chords, the keys pressed.
 */
export function chordMidiNotes(chord: Chord, tuning: string[]): number[] {
  if (chord.keys) return chord.keys.map(midi)
  return chord.frets.flatMap((fret, i) => (fret === 'x' ? [] : [midi(tuning[i]!) + fret]))
}

/** True when every sounding string plays one of the chord's listed notes, and every listed note sounds. */
export function chordFingeringMatchesNotes(chord: Chord, tuning: string[]): boolean {
  const wanted = new Set(chord.notes.map(pitchClass))
  const played = new Set(chordMidiNotes(chord, tuning).map((m) => m % 12))
  return [...played].every((pc) => wanted.has(pc)) && [...wanted].every((pc) => played.has(pc))
}
