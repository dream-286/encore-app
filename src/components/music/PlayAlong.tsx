import { useEffect, useRef, useState } from 'react'
import { Pressable, Switch, Text, View } from 'react-native'
import { useKeepAwake } from 'expo-keep-awake'
import { Button, T } from '@/components/ui'
import { chordSets, getChord, isKeyboard, type InstrumentId } from '@/data'
import { createPulse, type PulseTick } from '@/lib/audio'
import { chromagram, DrillTally, LISTEN_WINDOW, loudness, matchChord, QUIET } from '@/lib/audio/listen'
import { useMicrophone } from '@/lib/audio/useMicrophone'
import { pitchClass } from '@/lib/music/notes'
import { recordMiss } from '@/lib/progress/activity'
import { color, font } from '@/theme'
import { ChordDiagram } from './ChordDiagram'
import { PatternStrip } from './PatternStrip'

export interface PlayAlongProps {
  instrument: InstrumentId
  chords: string[]
  bpm: number
  beatsPerChord?: number
  beatsPerBar?: number
  /** How many times through the chord list. Omit to loop until stopped. */
  rounds?: number
  pattern?: string
  onFinish?: (minutes: number, heard?: ListenResult) => void
  onStop?: (seconds: number, heard?: ListenResult) => void
}

/** What Encore heard during a play-along with listening on. */
export interface ListenResult {
  heard: number
  total: number
  /** Chords heard in fewer than half their turns. They go into the review queue. */
  tricky: string[]
}

function KeepAwake() {
  useKeepAwake()
  return null
}

export function TempoControl({ bpm, onChange }: { bpm: number; onChange: (bpm: number) => void }) {
  const step = (d: number) => onChange(Math.min(200, Math.max(40, bpm + d)))
  const Btn = ({ d, label }: { d: number; label: string }) => (
    <Pressable accessibilityRole="button" accessibilityLabel={`${d > 0 ? 'Faster' : 'Slower'} by ${Math.abs(d)}`} onPress={() => step(d)} style={({ pressed }) => ({ width: 52, height: 48, borderRadius: 12, borderWidth: 1, borderColor: color.line, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? 'rgba(255,255,255,0.08)' : color.raised })}>
      <Text style={{ fontFamily: font.semibold, fontSize: 16, color: color.ink }}>{label}</Text>
    </Pressable>
  )
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <Btn d={-10} label="−10" />
      <Btn d={-2} label="−2" />
      <View style={{ flex: 1, alignItems: 'center' }}>
        <T v="num" style={{ fontSize: 30 }}>
          {bpm}
        </T>
        <T v="small">BPM</T>
      </View>
      <Btn d={2} label="+2" />
      <Btn d={10} label="+10" />
    </View>
  )
}

/**
 * Play along with the metronome: a one-bar count-in, then the chords in time,
 * with the current chord lit and the next one shown. The app can strum with you.
 */
export function PlayAlong({ instrument, chords, bpm: startBpm, beatsPerChord = 4, beatsPerBar = 4, rounds, pattern, onFinish, onStop }: PlayAlongProps) {
  const set = chordSets[instrument]
  const keyboard = isKeyboard(instrument)
  const pulse = useRef(createPulse())
  const [bpm, setBpm] = useState(startBpm)
  const [strum, setStrum] = useState(true)
  const [tick, setTick] = useState<PulseTick | null>(null)
  const [state, setState] = useState<'idle' | 'playing' | 'done'>('idle')
  const [listen, setListen] = useState(false)
  const [result, setResult] = useState<ListenResult | null>(null)
  const tally = useRef<DrillTally | null>(null)
  // The chord change being played right now (-1 during the count-in), for the listener.
  const slot = useRef(-1)
  const mic = useMicrophone(
    (samples, sampleRate) => {
      const t = tally.current
      const i = slot.current
      if (!t || i < 0) return
      const name = chords[i % chords.length]!
      const chord = getChord(instrument, name)
      if (!chord) return
      const chroma = loudness(samples) < QUIET ? null : chromagram(samples, sampleRate)
      t.add(i, name, chroma !== null && matchChord(chroma, chord.notes.map(pitchClass)).heard)
    },
    { size: LISTEN_WINDOW, hop: 4096 },
  )
  const startedAt = useRef(0)
  const totalBeats = rounds ? chords.length * beatsPerChord * rounds : Infinity
  const countIn = beatsPerBar

  const opts = useRef({ strum, pattern, chords, beatsPerChord })
  opts.current = { strum, pattern, chords, beatsPerChord }

  useEffect(() => {
    const p = pulse.current
    return () => p.stop()
  }, [])

  const chordAt = (beat: number) => chords[Math.floor(beat / beatsPerChord) % chords.length]!

  const stop = (finished: boolean) => {
    pulse.current.stop()
    const seconds = (Date.now() - startedAt.current) / 1000
    setState(finished ? 'done' : 'idle')
    setTick(null)
    slot.current = -1
    let heard: ListenResult | undefined
    if (tally.current) {
      mic.stop()
      const sum = tally.current.summary()
      tally.current = null
      if (sum.total > 0) {
        heard = sum
        setResult(sum)
        // Chords that didn't come through come back in Today's review.
        for (const name of sum.tricky) recordMiss({ kind: 'chord', instrument, chord: name })
      }
    }
    onStop?.(seconds, heard)
    if (finished) onFinish?.(Math.max(1, Math.round(seconds / 60)), heard)
  }
  const stopRef = useRef(stop)
  stopRef.current = stop

  const start = async () => {
    if (!set) return
    setResult(null)
    if (listen) {
      // The app's own strum would be heard as the learner's, so it stays quiet while listening.
      setStrum(false)
      opts.current.strum = false
      if (await mic.start()) tally.current = new DrillTally()
    }
    startedAt.current = Date.now()
    setState('playing')
    void pulse.current.start({
      bpm,
      beatsPerBar,
      sound: (t) => {
        const o = opts.current
        const beat = Math.floor(t.tick / 2) - countIn
        if (beat < 0 || beat >= totalBeats || !o.strum) return
        const chord = getChord(instrument, o.chords[Math.floor(beat / o.beatsPerChord) % o.chords.length]!)
        if (!chord) return
        if (o.pattern) {
          const slot = o.pattern[t.tick % o.pattern.length]
          if (slot === 'D' || slot === 'U') return { chord, tuning: set.tuning, direction: slot === 'D' ? 'down' : 'up' }
        } else if (!t.and && beat % o.beatsPerChord === 0) {
          return { chord, tuning: set.tuning }
        }
      },
      onTick: (t) => {
        const beat = Math.floor(t.tick / 2) - countIn
        if (beat >= totalBeats) {
          stopRef.current(true)
          return
        }
        slot.current = beat >= 0 ? Math.floor(beat / opts.current.beatsPerChord) : -1
        setTick(t)
      },
    })
  }

  const beat = tick ? Math.floor(tick.tick / 2) - countIn : -1
  const counting = tick !== null && beat < 0
  const current = beat >= 0 ? chordAt(beat) : chords[0]!
  const next = beat >= 0 ? chordAt(beat + beatsPerChord - (beat % beatsPerChord)) : chords[1 % chords.length]!
  const round = beat >= 0 ? Math.floor(beat / (chords.length * beatsPerChord)) + 1 : 0
  const currentChord = getChord(instrument, current)
  const nextChord = getChord(instrument, next)
  const heardLine = result ? `Encore heard ${result.heard} of ${result.total} chord changes.${result.tricky.length ? ` ${result.tricky.join(' and ')} ${result.tricky.length > 1 ? 'need' : 'needs'} a little more work, so ${result.tricky.length > 1 ? 'they' : 'it'}'ll come back in your review.` : ' Lovely and clean.'}` : ''
  const status =
    state === 'done'
      ? result
        ? heardLine
        : `${rounds ?? ''} rounds done. Nice, steady changes.`.trim()
      : state === 'idle' && result
        ? heardLine
      : counting
        ? `Count in: ${tick!.beat + 1}`
        : state === 'playing'
          ? `${rounds ? `Round ${round} of ${rounds} · ` : ''}beat ${(beat % beatsPerBar) + 1}`
          : `Get your hand ${keyboard ? 'over the keys for' : 'into the'} ${chords[0]}${keyboard ? '' : ' shape'}, then press start.`

  return (
    <View style={{ marginTop: 20, gap: 18 }}>
      {state === 'playing' && <KeepAwake />}
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 14 }}>
        {currentChord && (
          <View style={{ alignItems: 'center', gap: 4, padding: 12, borderRadius: 16, borderWidth: 1.5, borderColor: state === 'playing' && !counting ? color.amber : color.line, backgroundColor: state === 'playing' && !counting ? color.amberTint : 'transparent' }}>
            <T v="label">Now</T>
            <ChordDiagram chord={currentChord} instrument={instrument} labels size={keyboard ? 'md' : 'lg'} />
            <T v="display" style={{ fontSize: 34, lineHeight: 38 }}>
              {currentChord.name}
            </T>
          </View>
        )}
        {nextChord && chords.length > 1 && (
          <View style={{ alignItems: 'center', gap: 4, padding: 12, opacity: 0.6 }}>
            <T v="label" style={{ color: color.ink2 }}>
              Next
            </T>
            <ChordDiagram chord={nextChord} instrument={instrument} size="sm" />
            <T v="display" style={{ fontSize: 20, lineHeight: 24 }}>
              {nextChord.name}
            </T>
          </View>
        )}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 10 }}>
        {Array.from({ length: beatsPerBar }, (_, i) => (
          <View key={i} style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: tick && !tick.and && tick.beat === i ? (i === 0 ? color.spot : color.ink) : color.line }} />
        ))}
      </View>
      <T v="muted" style={{ textAlign: 'center' }} accessibilityLiveRegion="polite">
        {status}
      </T>
      {pattern && <PatternStrip pattern={pattern} beatsPerBar={beatsPerBar} keyboard={keyboard} active={tick && state === 'playing' ? tick.tick % pattern.length : -1} />}
      <TempoControl
        bpm={bpm}
        onChange={(v) => {
          setBpm(v)
          pulse.current.setBpm(v)
        }}
      />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Switch accessibilityLabel={keyboard ? 'Play along with me' : 'Strum along with me'} value={strum} onValueChange={(on) => { setStrum(on); if (on) setListen(false) }} trackColor={{ true: color.spot, false: color.line }} thumbColor={color.ink} />
        <T style={{ flex: 1 }}>{keyboard ? (pattern ? 'Play the rhythm with me' : 'Play each new chord with me') : pattern ? 'Strum the pattern with me' : 'Strum each new chord with me'}</T>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Switch
          accessibilityLabel="Listen while I play"
          value={listen}
          disabled={state === 'playing'}
          onValueChange={(on) => {
            setListen(on)
            if (on) setStrum(false)
          }}
          trackColor={{ true: color.spot, false: color.line }}
          thumbColor={color.ink}
        />
        <View style={{ flex: 1 }}>
          <T>Listen while I play</T>
          <T v="small">{mic.problem === 'denied' ? 'Microphone access is off for Encore. Turn it on in Settings to use this.' : mic.problem === 'failed' ? "Couldn't start the microphone on this phone." : 'Encore checks each chord change through the microphone.'}</T>
        </View>
      </View>
      {state === 'playing' ? <Button kind="outline" icon="stop" label="Stop" onPress={() => stop(false)} /> : <Button kind="outline" icon="play" label={state === 'done' ? 'Play again' : 'Start metronome'} onPress={() => void start()} />}
    </View>
  )
}
