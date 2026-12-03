/** Instrument-free music helpers: note names, MIDI numbers and pitch classes. */

const LETTER: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }

/** Pitch class (0–11) for names like C, C♯, C#, B♭, Bb. */
export function pitchClass(name: string): number {
  const m = name.match(/^([A-G])(♯|#|♭|b)?$/)
  if (!m) throw new Error(`Bad note name: ${name}`)
  const acc = m[2] === '♯' || m[2] === '#' ? 1 : m[2] === '♭' || m[2] === 'b' ? -1 : 0
  return (LETTER[m[1]!]! + acc + 12) % 12
}

/** MIDI number for scientific pitch names like G4 or B♭3. */
export function midi(name: string): number {
  const m = name.match(/^([A-G])(♯|#|♭|b)?(-?\d)$/)
  if (!m) throw new Error(`Bad pitch: ${name}`)
  const acc = m[2] === '♯' || m[2] === '#' ? 1 : m[2] === '♭' || m[2] === 'b' ? -1 : 0
  return 12 * (Number(m[3]) + 1) + LETTER[m[1]!]! + acc
}

export function midiToFrequency(m: number): number {
  return 440 * 2 ** ((m - 69) / 12)
}

const SHARP_NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'B♭', 'B']
export function pitchClassName(pc: number): string {
  return SHARP_NAMES[((pc % 12) + 12) % 12]!
}
