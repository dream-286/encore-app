/**
 * Sound for Encore on phones. The web app synthesises its voices with Tone.js;
 * here the same voices are pre-rendered samples (scripts/gen-sounds.mjs),
 * played with expo-audio. The API matches the web app's so screens port over.
 */
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio'
import type { Chord } from '@/data/types'
import { midi } from '@/lib/music/notes'
import { clickSamples, HIGHEST, keysSamples, LOWEST, pluckSamples } from './samples.generated'

export type VoiceKind = 'pluck' | 'keys'
let voiceKind: VoiceKind = 'pluck'
export function setVoice(kind: VoiceKind) {
  voiceKind = kind
}

let modeSet = false
function ensureMode() {
  if (modeSet) return
  modeSet = true
  // Play even with the ringer switch off, and mix with the learner's own music.
  void setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'mixWithOthers' }).catch(() => {})
}

/** A few players per sample so a note can ring over itself (fast strums, repeated keys). */
const PER_NOTE = 3
const pools = new Map<string, { players: AudioPlayer[]; next: number }>()

function poolFor(key: string, source: number) {
  let pool = pools.get(key)
  if (!pool) {
    pool = { players: [], next: 0 }
    pools.set(key, pool)
  }
  if (pool.players.length < PER_NOTE) {
    const p = createAudioPlayer(source)
    pool.players.push(p)
    return p
  }
  const p = pool.players[pool.next]!
  pool.next = (pool.next + 1) % pool.players.length
  return p
}

function clampMidi(m: number) {
  let n = m
  while (n < LOWEST) n += 12
  while (n > HIGHEST) n -= 12
  return n
}

function fire(kind: VoiceKind, m: number, volume = 1) {
  ensureMode()
  const n = clampMidi(m)
  const source = (kind === 'keys' ? keysSamples : pluckSamples)[n]
  if (source === undefined) return
  const player = poolFor(`${kind}-${n}`, source)
  player.volume = volume
  void player.seekTo(0).finally(() => player.play())
}

function later(ms: number, fn: () => void) {
  if (ms <= 0) fn()
  else setTimeout(fn, ms)
}

/** Strike several notes, spread by `gapMs`. */
function strike(kind: VoiceKind, notes: number[], gapMs: number, volume = 1) {
  notes.forEach((m, i) => later(i * gapMs, () => fire(kind, m, volume)))
}

/** Play one note, for example a target note in the tuner ("G4"). */
export async function playNote(pitch: string | number, _voice = 0) {
  fire(voiceKind, typeof pitch === 'number' ? pitch : midi(pitch))
}

/** Play several notes, together (a chord) or one after another (a melody or interval). */
export async function playNotes(pitches: string[], { melodic = false, gap = 0.55 } = {}) {
  strike(voiceKind, pitches.map(midi), melodic ? gap * 1000 : voiceKind === 'keys' ? 10 : 30)
}

export type StrumDirection = 'down' | 'up'

function chordNotes(chord: Chord, tuning: string[], direction: StrumDirection): number[] {
  const out: number[] = []
  chord.frets.forEach((fret, i) => {
    if (fret === 'x' || fret === undefined) return
    out.push(midi(tuning[i]!) + fret)
  })
  return direction === 'up' ? out.reverse() : out
}

/** Strum a chord low to high, or pick it string by string with `arpeggio`. Keyboard chords play on the piano. */
export async function playChord(chord: Chord, tuning: string[], { arpeggio = false, direction = 'down' as StrumDirection } = {}) {
  if (chord.keys) {
    strike('keys', chord.keys.map(midi), arpeggio ? 360 : 12)
    return
  }
  strike('pluck', chordNotes(chord, tuning, direction), arpeggio ? 360 : 35)
}

/** Pluck one string of a chord shape (or, for a keyboard chord, one of its keys). */
export async function playString(chord: Chord, tuning: string[], string: number) {
  if (chord.keys) {
    const key = chord.keys[string]
    if (key) fire('keys', midi(key))
    return
  }
  const fret = chord.frets[string]
  if (fret === undefined || fret === 'x') return
  fire('pluck', midi(tuning[string]!) + fret)
}

export interface PulseTick {
  /** Eighth notes since start. */
  tick: number
  /** Beat in the bar, from 0. */
  beat: number
  /** True on the "&" between beats. */
  and: boolean
  /** Bars since start, from 0. */
  bar: number
}

export interface PulseOptions {
  bpm: number
  beatsPerBar?: number
  click?: boolean
  /** Return a chord to strum on this eighth note, or nothing. */
  sound?: (t: PulseTick) => { chord: Chord; tuning: string[]; direction?: StrumDirection } | void
  onTick: (t: PulseTick) => void
}

export interface Pulse {
  start(options: PulseOptions): Promise<void>
  setBpm(bpm: number): void
  stop(): void
  readonly running: boolean
}

let activePulse: Pulse | null = null

let clickPlayers: { accent: AudioPlayer; beat: AudioPlayer } | null = null
function clicks() {
  ensureMode()
  clickPlayers ??= { accent: createAudioPlayer(clickSamples.accent), beat: createAudioPlayer(clickSamples.beat) }
  return clickPlayers
}

/**
 * A metronome that ticks every eighth note: a click on each beat, an optional
 * strum, and a callback for visuals. Timing is drift-corrected against the
 * clock, so tempo holds steady even if a frame runs late.
 */
export function createPulse(): Pulse {
  let timer: ReturnType<typeof setTimeout> | null = null
  let running = false
  let interval = 0
  let nextAt = 0
  let tick = 0
  let opts: PulseOptions | null = null

  const step = () => {
    if (!running || !opts) return
    const o = opts
    const beatsPerBar = o.beatsPerBar ?? 4
    const n = tick++
    const t: PulseTick = { tick: n, beat: Math.floor(n / 2) % beatsPerBar, and: n % 2 === 1, bar: Math.floor(n / 2 / beatsPerBar) }
    if (o.click !== false && !t.and) {
      const c = clicks()
      const p = t.beat === 0 ? c.accent : c.beat
      p.volume = t.beat === 0 ? 0.9 : 0.6
      void p.seekTo(0).finally(() => p.play())
    }
    const s = o.sound?.(t)
    if (s?.chord.keys) strike('keys', s.chord.keys.map(midi), 8, s.direction === 'up' ? 0.6 : 1)
    else if (s) strike('pluck', chordNotes(s.chord, s.tuning, s.direction ?? 'down'), s.direction === 'up' ? 22 : 28, s.direction === 'up' ? 0.7 : 1)
    o.onTick(t)
    nextAt += interval
    timer = setTimeout(step, Math.max(0, nextAt - Date.now()))
  }

  const pulse: Pulse = {
    get running() {
      return running
    },
    async start(options) {
      if (activePulse && activePulse !== pulse) activePulse.stop()
      activePulse = pulse
      if (timer) clearTimeout(timer)
      opts = options
      interval = 60000 / options.bpm / 2
      tick = 0
      running = true
      clicks()
      nextAt = Date.now() + 80
      timer = setTimeout(step, 80)
    },
    setBpm(bpm) {
      interval = 60000 / bpm / 2
    },
    stop() {
      running = false
      if (timer) clearTimeout(timer)
      timer = null
      if (activePulse === pulse) activePulse = null
    },
  }
  return pulse
}

export function stopAllPulses() {
  activePulse?.stop()
}
