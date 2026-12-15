/**
 * Hearing what the learner plays, so drills and chord checks can confirm it
 * instead of the learner ticking a box. Plain maths over sample buffers:
 * the phone and the web app feed it from their own microphone code, and the
 * tests feed it synthetic strings.
 *
 * - Single notes (one plucked string, one key) use `detectPitch` (pitch.ts).
 * - Chords use a chromagram: how much of the sound's energy falls on each of
 *   the 12 pitch classes. A chord is heard when nearly all the energy sits
 *   on its notes and every one of its notes is clearly there.
 */
import { centsOff } from './pitch'

/** Samples per analysis window: about 0.19 s at 44.1 kHz, fine enough to separate low notes. */
export const LISTEN_WINDOW = 8192

function fft(re: Float64Array, im: Float64Array) {
  const n = re.length
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1
    for (; j & bit; bit >>= 1) j ^= bit
    j ^= bit
    if (i < j) {
      ;[re[i], re[j]] = [re[j]!, re[i]!]
      ;[im[i], im[j]] = [im[j]!, im[i]!]
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len
    const wr = Math.cos(ang)
    const wi = Math.sin(ang)
    for (let i = 0; i < n; i += len) {
      let cr = 1
      let ci = 0
      for (let k = 0; k < len / 2; k++) {
        const a = i + k
        const b = a + len / 2
        const tr = re[b]! * cr - im[b]! * ci
        const ti = re[b]! * ci + im[b]! * cr
        re[b] = re[a]! - tr
        im[b] = im[a]! - ti
        re[a] = re[a]! + tr
        im[a] = im[a]! + ti
        const ncr = cr * wr - ci * wi
        ci = cr * wi + ci * wr
        cr = ncr
      }
    }
  }
}

/** Loudness of a buffer (root mean square). */
export function loudness(buf: Float32Array): number {
  let sum = 0
  for (let i = 0; i < buf.length; i++) sum += buf[i]! * buf[i]!
  return Math.sqrt(sum / (buf.length || 1))
}

/** Below this the room is treated as quiet: nothing is being played. */
export const QUIET = 0.01

/**
 * Share of energy on each pitch class (C = 0 … B = 11), summing to 1, or
 * null when it's too quiet. Uses spectral peaks between 100 Hz and 2 kHz,
 * each placed by its interpolated frequency.
 */
export function chromagram(buf: Float32Array, sampleRate: number, { minHz = 100, maxHz = 2000 } = {}): number[] | null {
  if (loudness(buf) < QUIET) return null
  let n = 1
  while (n * 2 <= buf.length) n *= 2
  const re = new Float64Array(n)
  const im = new Float64Array(n)
  const offset = buf.length - n
  for (let i = 0; i < n; i++) re[i] = buf[offset + i]! * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (n - 1)))
  fft(re, im)
  const mag = new Float64Array(n / 2)
  for (let k = 0; k < n / 2; k++) mag[k] = Math.hypot(re[k]!, im[k]!)
  const binHz = sampleRate / n
  const lo = Math.max(2, Math.floor(minHz / binHz))
  const hi = Math.min(n / 2 - 2, Math.ceil(maxHz / binHz))
  let peak = 0
  for (let k = lo; k <= hi; k++) peak = Math.max(peak, mag[k]!)
  const chroma = new Array<number>(12).fill(0)
  for (let k = lo; k <= hi; k++) {
    const m = mag[k]!
    // Only real peaks, ignoring the noise floor and window leakage.
    if (m < peak * 0.05 || m < mag[k - 1]! || m < mag[k + 1]!) continue
    const a = mag[k - 1]!
    const c = mag[k + 1]!
    const shift = (a - c) / (2 * (a - 2 * m + c) || 1)
    const hz = (k + (Number.isFinite(shift) ? Math.max(-0.5, Math.min(0.5, shift)) : 0)) * binHz
    const pc = (((Math.round(69 + 12 * Math.log2(hz / 440)) % 12) + 12) % 12)
    chroma[pc]! += m * m
  }
  const total = chroma.reduce((s, x) => s + x, 0)
  return total > 0 ? chroma.map((x) => x / total) : null
}

export interface ChordMatch {
  /** Share of the energy on the chord's notes (0–1). */
  share: number
  /** Chord notes (pitch classes) that are missing or too faint. */
  missing: number[]
  heard: boolean
}

/** How well a chromagram matches a chord's pitch classes. */
export function matchChord(chroma: number[], pitchClasses: number[], { minShare = 0.7, minEach = 0.2 } = {}): ChordMatch {
  const pcs = [...new Set(pitchClasses.map((p) => ((p % 12) + 12) % 12))]
  const share = pcs.reduce((s, pc) => s + chroma[pc]!, 0)
  const floor = minEach / pcs.length
  const missing = pcs.filter((pc) => chroma[pc]! < floor)
  return { share, missing, heard: share >= minShare && missing.length === 0 }
}

/** True when a detected frequency is the wanted note, within a quarter-tone or so. */
export function isNote(hz: number | null, targetHz: number, toleranceCents = 40): boolean {
  return hz !== null && Math.abs(centsOff(hz, targetHz)) <= toleranceCents
}

/**
 * Turns a stream of yes/no frames into a steady answer: it says "heard"
 * once enough frames in a row agree, so one lucky frame doesn't count.
 */
export class SteadyMatch {
  private run = 0
  constructor(private readonly frames = 3) {}
  /** Feed one frame. Returns true on the frame the match becomes steady. */
  push(match: boolean): boolean {
    this.run = match ? this.run + 1 : 0
    return this.run === this.frames
  }
  reset() {
    this.run = 0
  }
}

/**
 * Tally for a drill: every chord change is a slot, and a slot counts as
 * played when enough of its frames matched its chord.
 */
export class DrillTally {
  private slots = new Map<number, { chord: string; frames: number; matched: number }>()

  add(slot: number, chord: string, matched: boolean) {
    const s = this.slots.get(slot) ?? { chord, frames: 0, matched: 0 }
    s.frames++
    if (matched) s.matched++
    this.slots.set(slot, s)
  }

  /** A slot is played when at least two frames, or a quarter of them, matched. */
  static played(s: { frames: number; matched: number }) {
    return s.matched >= 2 || (s.frames > 0 && s.matched / s.frames >= 0.25)
  }

  summary(): { heard: number; total: number; tricky: string[] } {
    const all = [...this.slots.values()]
    const byChord = new Map<string, { heard: number; total: number }>()
    for (const s of all) {
      const c = byChord.get(s.chord) ?? { heard: 0, total: 0 }
      c.total++
      if (DrillTally.played(s)) c.heard++
      byChord.set(s.chord, c)
    }
    // Chords heard in fewer than half their slots need another look.
    const tricky = [...byChord.entries()].filter(([, c]) => c.heard / c.total < 0.5).map(([name]) => name)
    return { heard: all.filter(DrillTally.played).length, total: all.length, tricky }
  }
}
