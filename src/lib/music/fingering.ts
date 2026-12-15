import type { Chord } from '@/data/types'
import { midi, pitchClass, pitchClassName } from './notes'

export const FINGER_NAMES = ['', 'Index', 'Middle', 'Ring', 'Little'] as const
/** Piano fingering numbers start at the thumb. */
export const KEY_FINGER_NAMES = ['', 'Thumb', 'Index', 'Middle', 'Ring', 'Little'] as const

/** A finger's name: fretted 1 = index, keyboard 1 = thumb. */
export function fingerName(finger: number, keyboard = false): string {
  return (keyboard ? KEY_FINGER_NAMES : FINGER_NAMES)[finger] ?? ''
}

export const ordinal = (n: number) => {
  const s = ['th', 'st', 'nd', 'rd']
  const v = n % 100
  return n + (s[(v - 20) % 10] ?? s[v] ?? s[0]!)
}

/** Strings each finger presses, keyed by finger (1–4). Several strings = a barre. */
export function fingerGroups(chord: Chord): Map<number, number[]> {
  const groups = new Map<number, number[]>()
  chord.fingers.forEach((f, i) => {
    if (f) groups.set(f, [...(groups.get(f) ?? []), i])
  })
  return groups
}

export interface FingerPlacement {
  finger: number
  text: string
}

/** "Ring finger: A string, 3rd fret", plus open and muted strings. */
export function describeShape(chord: Chord, names: string[]) {
  const fingers: FingerPlacement[] = [...fingerGroups(chord)]
    .sort(([a], [b]) => a - b)
    .map(([finger, strings]) => {
      const fret = chord.frets[strings[0]!] as number
      return {
        finger,
        text:
          strings.length > 1
            ? `flat across the ${strings.map((i) => names[i]).join(', ')} strings, ${ordinal(fret)} fret`
            : `${names[strings[0]!]} string, ${ordinal(fret)} fret`,
      }
    })
  return {
    fingers,
    open: chord.frets.flatMap((f, i) => (f === 0 ? [names[i]!] : [])),
    muted: chord.frets.flatMap((f, i) => (f === 'x' ? [names[i]!] : [])),
  }
}

export interface FingerMove {
  finger: number
  kind: 'stays' | 'lifts' | 'lands' | 'slides' | 'moves'
  text: string
}

/**
 * What each finger does when changing from one chord to another: stays,
 * lifts off, lands, slides along its string, or moves somewhere new.
 */
export function compareShapes(a: Chord, b: Chord, names: string[]): FingerMove[] {
  const ga = fingerGroups(a)
  const gb = fingerGroups(b)
  const where = (c: Chord, strings: number[]) =>
    strings.length > 1 ? `a barre at the ${ordinal(c.frets[strings[0]!] as number)} fret` : `the ${names[strings[0]!]} string, ${ordinal(c.frets[strings[0]!] as number)} fret`
  const key = (c: Chord, strings?: number[]) => (strings ?? []).map((i) => `${i}:${c.frets[i]}`).join()
  const out: FingerMove[] = []
  for (let f = 1; f <= 4; f++) {
    const sa = ga.get(f)
    const sb = gb.get(f)
    if (!sa && !sb) continue
    if (sa && sb && key(a, sa) === key(b, sb)) out.push({ finger: f, kind: 'stays', text: `stays on ${where(a, sa)}.` })
    else if (sa && !sb) out.push({ finger: f, kind: 'lifts', text: `lifts off ${where(a, sa)}.` })
    else if (!sa && sb) out.push({ finger: f, kind: 'lands', text: `lands on ${where(b, sb)}.` })
    else if (sa!.length === 1 && sb!.length === 1 && sa![0] === sb![0])
      out.push({ finger: f, kind: 'slides', text: `slides along the ${names[sa![0]!]} string to the ${ordinal(b.frets[sb![0]!] as number)} fret.` })
    else out.push({ finger: f, kind: 'moves', text: `moves to ${where(b, sb!)}.` })
  }
  return out
}

/** Strings left open in both chords: they ring straight through the change. */
export function sharedOpenStrings(a: Chord, b: Chord, names: string[]): string[] {
  return a.frets.flatMap((f, i) => (f === 0 && b.frets[i] === 0 ? [names[i]!] : []))
}

/** The note name a string sounds in a chord shape, spelled the way the chord spells it. */
export function noteOnString(chord: Chord, tuning: string[], string: number): string | null {
  const fret = chord.frets[string]
  if (fret === undefined || fret === 'x') return null
  const pc = (midi(tuning[string]!) + fret) % 12
  return chord.notes.find((n) => pitchClass(n) === pc) ?? pitchClassName(pc)
}

/* ---------------------------------------------------------------- keyboard */

/** "C" from "C4"; middle C (C4) is called out because it's the landmark on every piano. */
export function keyName(pitch: string): string {
  const name = pitch.replace(/-?\d+$/, '')
  return pitch === 'C4' ? 'middle C' : name
}

/** The key each finger plays in a keyboard chord, keyed by finger (1 thumb … 5 little). */
function keyByFinger(chord: Chord): Map<number, string> {
  const out = new Map<number, string>()
  chord.keys?.forEach((k, i) => {
    const f = chord.fingers[i]
    if (f) out.set(f, k)
  })
  return out
}

/** "Thumb: middle C", one line per key, for keyboard chords. */
export function describeKeys(chord: Chord): FingerPlacement[] {
  return [...keyByFinger(chord)].sort(([a], [b]) => a - b).map(([finger, key]) => ({ finger, text: keyName(key) }))
}

/**
 * What each finger does between two keyboard chords: stays on its key, lifts,
 * lands, or moves up or down to a new key.
 */
export function compareKeys(a: Chord, b: Chord): FingerMove[] {
  const ka = keyByFinger(a)
  const kb = keyByFinger(b)
  const out: FingerMove[] = []
  for (let f = 1; f <= 5; f++) {
    const x = ka.get(f)
    const y = kb.get(f)
    if (!x && !y) continue
    if (x && y && midi(x) === midi(y)) out.push({ finger: f, kind: 'stays', text: `stays on ${keyName(x)}.` })
    else if (x && !y) out.push({ finger: f, kind: 'lifts', text: `lifts off ${keyName(x)}.` })
    else if (!x && y) out.push({ finger: f, kind: 'lands', text: `lands on ${keyName(y)}.` })
    else out.push({ finger: f, kind: 'moves', text: `moves ${midi(y!) > midi(x!) ? 'up' : 'down'} from ${keyName(x!)} to ${keyName(y!)}.` })
  }
  return out
}

/** Keys pressed in both chords, whichever finger plays them. */
export function sharedKeys(a: Chord, b: Chord): string[] {
  const inB = new Set((b.keys ?? []).map(midi))
  return (a.keys ?? []).filter((k) => inB.has(midi(k))).map(keyName)
}

/* ----------------------------------------------------- any instrument */

/** Fingers, open strings and muted strings for a chord on any instrument. */
export function describeChord(chord: Chord, names: string[]) {
  if (chord.keys) return { fingers: describeKeys(chord), open: [] as string[], muted: [] as string[] }
  return describeShape(chord, names)
}

/** Finger moves between two chords on any instrument. */
export function compareChords(a: Chord, b: Chord, names: string[]): FingerMove[] {
  return a.keys && b.keys ? compareKeys(a, b) : compareShapes(a, b, names)
}

/** What carries through a change: open strings that keep ringing, or keys held down. */
export function sharedThrough(a: Chord, b: Chord, names: string[]): string[] {
  return a.keys && b.keys ? sharedKeys(a, b) : sharedOpenStrings(a, b, names)
}

/** What a screen reader says for a chord diagram: "C chord. Ring finger: A string, 3rd fret. Open: G, C, E." */
export function chordDescription(chord: Chord, names: string[]): string {
  const keyboard = Boolean(chord.keys)
  const shape = describeChord(chord, names)
  const parts = shape.fingers.map((f) => `${fingerName(f.finger, keyboard)}${keyboard ? '' : ' finger'}: ${f.text}`)
  if (shape.open.length) parts.push(`Open: ${shape.open.join(', ')}`)
  if (shape.muted.length) parts.push(`Not played: ${shape.muted.join(', ')}`)
  return [`${chord.name} chord`, ...parts].join('. ')
}
