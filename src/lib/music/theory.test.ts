import { describe, expect, it } from 'vitest'
import ukulele from '@/data/chords/ukulele.json'
import type { ChordSet } from '@/data/types'
import { compareShapes, describeShape, noteOnString } from './fingering'
import { SCALE_FORMULAS, diatonicChords, fretboardPositions, scaleNotes, transpose } from './theory'

const set = ukulele as ChordSet
const chord = (n: string) => set.chords.find((c) => c.name === n)!
const names = ['G', 'C', 'E', 'A']

describe('scales and keys', () => {
  it('spells common scales', () => {
    expect(scaleNotes('C', SCALE_FORMULAS.major)).toEqual(['C', 'D', 'E', 'F', 'G', 'A', 'B'])
    expect(scaleNotes('G', SCALE_FORMULAS.major)).toEqual(['G', 'A', 'B', 'C', 'D', 'E', 'F♯'])
    expect(scaleNotes('F', SCALE_FORMULAS.major)).toEqual(['F', 'G', 'A', 'B♭', 'C', 'D', 'E'])
    expect(scaleNotes('A', SCALE_FORMULAS.minorPentatonic)).toEqual(['A', 'C', 'D', 'E', 'G'])
    expect(scaleNotes('A', SCALE_FORMULAS.blues)).toEqual(['A', 'C', 'D', 'E♭', 'E', 'G'])
  })

  it('builds the chords of a key', () => {
    expect(diatonicChords('C').map((c) => c.name)).toEqual(['C', 'Dm', 'Em', 'F', 'G', 'Am', 'Bdim'])
    expect(diatonicChords('G').map((c) => c.numeral)).toEqual(['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°'])
  })

  it('transposes pitches', () => {
    expect(transpose('C4', 7)).toBe('G4')
    expect(transpose('A4', 3)).toBe('C5')
  })

  it('finds every C on the first 12 frets of a ukulele', () => {
    const cs = fretboardPositions(set.tuning, ['C'])
    expect(cs).toEqual(expect.arrayContaining([{ string: 0, fret: 5, pc: 0 }, { string: 1, fret: 0, pc: 0 }, { string: 3, fret: 3, pc: 0 }]))
  })
})

describe('fingering', () => {
  it('explains C to Am finger by finger', () => {
    const moves = compareShapes(chord('C'), chord('Am'), names)
    expect(moves).toEqual([
      { finger: 2, kind: 'lands', text: 'lands on the G string, 2nd fret.' },
      { finger: 3, kind: 'lifts', text: 'lifts off the A string, 3rd fret.' },
    ])
  })

  it('describes a barre', () => {
    const d = describeShape(chord('D7'), names)
    expect(d.fingers[0]).toEqual({ finger: 1, text: 'flat across the G, C, E strings, 2nd fret' })
  })

  it('names the note each string plays', () => {
    expect(noteOnString(chord('C'), set.tuning, 3)).toBe('C')
    expect(noteOnString(chord('A'), set.tuning, 1)).toBe('C♯')
  })
})
