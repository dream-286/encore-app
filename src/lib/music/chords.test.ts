import { describe, expect, it } from 'vitest'
import guitar from '@/data/chords/guitar.json'
import piano from '@/data/chords/piano.json'
import ukulele from '@/data/chords/ukulele.json'
import type { ChordSet } from '@/data/types'
import { chordFingeringMatchesNotes } from './chords'
import { chordDescription } from './fingering'
import { midi } from './notes'

const set = ukulele as ChordSet

describe('midi', () => {
  it('parses scientific pitch', () => {
    expect(midi('A4')).toBe(69)
    expect(midi('G4')).toBe(67)
    expect(midi('C4')).toBe(60)
    expect(midi('B♭3')).toBe(58)
  })
})

describe.each([
  ['ukulele', set],
  ['guitar', guitar as ChordSet],
])('%s chord library', (_, lib) => {
  it.each(lib.chords.map((c) => [c.name, c] as const))('%s fingering sounds exactly its notes', (_, chord) => {
    expect(chordFingeringMatchesNotes(chord, lib.tuning)).toBe(true)
  })

  it('has one fret and one finger per string, and fingers only on fretted strings', () => {
    for (const c of lib.chords) {
      expect(c.frets).toHaveLength(lib.tuning.length)
      expect(c.fingers).toHaveLength(lib.tuning.length)
      c.frets.forEach((f, i) => {
        if (f === 0 || f === 'x') expect(c.fingers[i], `${c.name} string ${i}`).toBe(0)
        else expect(c.fingers[i], `${c.name} string ${i}`).toBeGreaterThan(0)
      })
    }
  })
})

describe('piano chord library', () => {
  const lib = piano as ChordSet
  it.each(lib.chords.map((c) => [c.name, c] as const))('%s keys play exactly its notes, low to high, with sensible fingers', (_, chord) => {
    expect(chordFingeringMatchesNotes(chord, lib.tuning)).toBe(true)
    const ms = chord.keys!.map(midi)
    expect([...ms].sort((a, b) => a - b)).toEqual(ms)
    expect(chord.fingers).toHaveLength(ms.length)
    // Right hand: fingers rise with the keys, and the hand spans no more than an octave.
    expect([...chord.fingers].sort()).toEqual(chord.fingers)
    expect(new Set(chord.fingers).size).toBe(chord.fingers.length)
    expect(ms.at(-1)! - ms[0]!).toBeLessThanOrEqual(12)
  })
})

describe('chordDescription', () => {
  it('reads a chord diagram aloud', () => {
    const c = (ukulele as ChordSet).chords.find((x) => x.name === 'C')!
    expect(chordDescription(c, ['G', 'C', 'E', 'A'])).toBe('C chord. Ring finger: A string, 3rd fret. Open: G, C, E')
  })
})
