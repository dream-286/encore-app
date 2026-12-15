import { describe, expect, it } from 'vitest'
import chords from '@/data/chords/ukulele.json'
import guitar from '@/data/chords/guitar.json'
import piano from '@/data/chords/piano.json'
import type { ChordSet } from '@/data/types'
import { chordMidiNotes } from '@/lib/music/chords'
import { midiToFrequency, pitchClass } from '@/lib/music/notes'
import { chromagram, DrillTally, isNote, LISTEN_WINDOW, matchChord, SteadyMatch } from './listen'
import { detectPitch } from './pitch'

const SR = 44100

/** Strings ringing together, each a fundamental with quieter overtones, plus a little noise. */
function strum(freqs: number[], n = LISTEN_WINDOW, noise = 0.01) {
  const buf = new Float32Array(n)
  let seed = 7
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1
  for (let i = 0; i < n; i++) {
    const t = i / SR
    let v = 0
    for (const f of freqs) v += 0.3 * Math.sin(2 * Math.PI * f * t) + 0.15 * Math.sin(2 * Math.PI * 2 * f * t + 0.3) + 0.08 * Math.sin(2 * Math.PI * 3 * f * t + 0.7)
    buf[i] = v / freqs.length + noise * rand()
  }
  return buf
}

function play(set: ChordSet, name: string) {
  const chord = set.chords.find((c) => c.name === name)!
  return strum(chordMidiNotes(chord, set.tuning).map(midiToFrequency))
}

const pcs = (set: ChordSet, name: string) => set.chords.find((c) => c.name === name)!.notes.map(pitchClass)

describe('chord listening', () => {
  const sets: Array<[string, ChordSet, string[]]> = [
    ['ukulele', chords as ChordSet, ['C', 'Am', 'F', 'G', 'G7', 'Dm', 'Em']],
    ['guitar', guitar as ChordSet, ['C', 'G', 'D', 'Em', 'Am']],
    ['piano', piano as ChordSet, ['C', 'Am', 'F', 'G']],
  ]

  for (const [instrument, set, names] of sets) {
    const present = names.filter((n) => set.chords.some((c) => c.name === n))
    it(`hears each ${instrument} chord as itself`, () => {
      for (const name of present) {
        const chroma = chromagram(play(set, name), SR)!
        expect(matchChord(chroma, pcs(set, name)).heard, name).toBe(true)
      }
    })

    it(`doesn't mistake one ${instrument} chord for a different one`, () => {
      for (const played of present) {
        const chroma = chromagram(play(set, played), SR)!
        for (const wanted of present) {
          const same = new Set(pcs(set, played)).size === new Set(pcs(set, wanted)).size && pcs(set, wanted).every((p) => pcs(set, played).includes(p))
          // A chord that adds a note to the wanted one (G7 for G) may still pass; that's fine.
          if (same || pcs(set, wanted).every((p) => pcs(set, played).includes(p))) continue
          expect(matchChord(chroma, pcs(set, wanted)).heard, `${played} heard as ${wanted}`).toBe(false)
        }
      }
    })
  }

  it('hears nothing in silence', () => {
    expect(chromagram(new Float32Array(LISTEN_WINDOW), SR)).toBeNull()
  })

  it('says which note is missing', () => {
    // C chord with the E string muted.
    const chroma = chromagram(strum([392, 261.63, 523.25]), SR)!
    const m = matchChord(chroma, [0, 4, 7])
    expect(m.heard).toBe(false)
    expect(m.missing).toEqual([4])
  })
})

describe('single notes', () => {
  it('matches a plucked string to its note, not its neighbours', () => {
    const hz = detectPitch(strum([261.63], 4096, 0), SR)
    expect(isNote(hz, 261.63)).toBe(true)
    expect(isNote(hz, 277.18)).toBe(false)
    expect(isNote(null, 261.63)).toBe(false)
  })
})

describe('SteadyMatch', () => {
  it('needs a run of matching frames', () => {
    const s = new SteadyMatch(3)
    expect([true, true, false, true, true, true, true].map((m) => s.push(m))).toEqual([false, false, false, false, false, true, false])
  })
})

describe('DrillTally', () => {
  it('counts chord changes that were heard and names the tricky chords', () => {
    const t = new DrillTally()
    // Slot 0 (C): heard. Slot 1 (F): never. Slot 2 (C): heard. Slot 3 (F): one lucky frame of 8.
    for (let i = 0; i < 8; i++) {
      t.add(0, 'C', i > 2)
      t.add(1, 'F', false)
      t.add(2, 'C', i % 2 === 0)
      t.add(3, 'F', i === 5)
    }
    expect(t.summary()).toEqual({ heard: 2, total: 4, tricky: ['F'] })
  })
})
