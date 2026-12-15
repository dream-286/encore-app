import * as Haptics from 'expo-haptics'
import { useKeepAwake } from 'expo-keep-awake'
import { useRef, useState } from 'react'
import { Linking, Text, View } from 'react-native'
import Animated, { ZoomIn } from 'react-native-reanimated'
import { Icon } from '@/components/Icon'
import { Button, Row, T } from '@/components/ui'
import { chordSets, stringLabels, stringNames, type Chord, type InstrumentId } from '@/data'
import { detectPitch } from '@/lib/audio'
import { chromagram, isNote, LISTEN_WINDOW, loudness, matchChord, QUIET, SteadyMatch } from '@/lib/audio/listen'
import { useMicrophone } from '@/lib/audio/useMicrophone'
import { midi, midiToFrequency, pitchClass, pitchClassName } from '@/lib/music/notes'
import { color, font } from '@/theme'

function KeepAwake() {
  useKeepAwake()
  return null
}

/** Frames of sound (about 0.1 s each) before a hint about what's missing. */
const HINT_AFTER = 25

/**
 * "Listen to me play": Encore hears the chord through the microphone and
 * confirms it, instead of the learner judging for themselves. On strings it
 * also lights up each string as it's plucked on its own.
 */
export function ChordListen({ chord, instrument, onHeard }: { chord: Chord; instrument: InstrumentId; onHeard?: () => void }) {
  const set = chordSets[instrument]
  const keyboard = Boolean(chord.keys)
  const pcs = chord.notes.map(pitchClass)
  const tuning = set?.tuning ?? []
  const names = stringNames(instrument)
  const labels = stringLabels(instrument)
  // What each string (or key) should sound, for single-note checks.
  const voices = keyboard
    ? (chord.keys ?? []).map((k) => ({ label: k.replace(/-?\d+$/, ''), hz: midiToFrequency(midi(k)) }))
    : chord.frets.flatMap((f, i) => (f === 'x' ? [] : [{ label: names[i]!, string: i, hz: midiToFrequency(midi(tuning[i]!) + f) }]))
  const [heard, setHeard] = useState(false)
  const [voicesHeard, setVoicesHeard] = useState<Set<number>>(new Set())
  const [hint, setHint] = useState<string | null>(null)
  const steady = useRef(new SteadyMatch(3))
  const sounding = useRef(0)
  const missCounts = useRef(new Map<number, number>())
  const voiceRun = useRef<{ i: number; n: number } | null>(null)

  const mic = useMicrophone(
    (samples, sampleRate) => {
      if (loudness(samples) < QUIET) {
        steady.current.reset()
        return
      }
      const chroma = chromagram(samples, sampleRate)
      if (!chroma) return
      const m = matchChord(chroma, pcs)
      if (steady.current.push(m.heard)) {
        setHeard(true)
        setHint(null)
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {})
        mic.stop()
        onHeard?.()
        return
      }
      // A single string or key on its own: light it up once it's steady.
      const hz = detectPitch(samples.subarray(samples.length - 4096), sampleRate)
      const v = voices.findIndex((x) => isNote(hz, x.hz))
      if (v >= 0) {
        voiceRun.current = voiceRun.current?.i === v ? { i: v, n: voiceRun.current.n + 1 } : { i: v, n: 1 }
        if (voiceRun.current.n === 2) setVoicesHeard((s) => (s.has(v) ? s : new Set(s).add(v)))
        return
      }
      voiceRun.current = null
      // A strum that isn't quite there: after a while, say which note is missing.
      sounding.current++
      for (const pc of m.missing) missCounts.current.set(pc, (missCounts.current.get(pc) ?? 0) + 1)
      if (sounding.current >= HINT_AFTER) {
        sounding.current = 0
        const worst = [...missCounts.current.entries()].sort((a, b) => b[1] - a[1])[0]
        missCounts.current.clear()
        setHint(worst ? missingHint(worst[0]) : `Nearly. Let every ${keyboard ? 'key' : 'string'} ring together.`)
      }
    },
    { size: LISTEN_WINDOW, hop: 4096 },
  )

  function missingHint(pc: number): string {
    const note = pitchClassName(pc)
    if (keyboard) return `I can't hear the ${note}. Press that key firmly with the others.`
    const strings = chord.frets.flatMap((f, i) => (f !== 'x' && tuning[i] && (midi(tuning[i]) + f) % 12 === pc ? [labels[i]!] : []))
    return strings.length ? `The ${note} isn't ringing. Check the ${strings.join(' and ')} string${strings.length > 1 ? 's' : ''}: press just behind the fret and keep other fingers off it.` : `I can't hear the ${note} yet.`
  }

  const start = () => {
    setHeard(false)
    setHint(null)
    steady.current.reset()
    sounding.current = 0
    missCounts.current.clear()
    void mic.start()
  }

  const status = heard
    ? `Heard ${chord.name}. ${keyboard ? 'Every key' : 'Every string'} came through.`
    : mic.listening
      ? (hint ?? `Listening. ${keyboard ? 'Play' : 'Strum'} ${chord.name} and let it ring${keyboard ? '' : ', or pluck one string at a time'}.`)
      : `Play ${chord.name} and Encore will listen to check it.`

  return (
    <View style={{ gap: 12, padding: 16, borderRadius: 16, borderWidth: 1, borderColor: heard ? 'rgba(255,177,61,0.5)' : color.line, backgroundColor: heard ? color.amberTint : color.raised }}>
      {mic.listening && <KeepAwake />}
      <Row gap={10} style={{ alignItems: 'flex-start' }}>
        {heard ? (
          <Animated.View entering={ZoomIn}>
            <Icon name="check" color={color.amber} />
          </Animated.View>
        ) : (
          <Icon name="mic" color={mic.listening ? color.spot : color.ink2} />
        )}
        <T style={{ flex: 1, color: heard ? color.amber : color.ink }} accessibilityLiveRegion="polite">
          {status}
        </T>
      </Row>
      {voices.length > 0 && (
        <View accessible accessibilityLabel={`${keyboard ? 'Keys' : 'Strings'} heard: ${heard ? voices.length : voicesHeard.size} of ${voices.length}`} style={{ flexDirection: 'row', gap: 6 }}>
          {voices.map((v, i) => {
            const on = heard || voicesHeard.has(i)
            return (
              <View key={i} style={{ flex: 1, minHeight: 36, borderRadius: 8, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: on ? color.amber : color.line, backgroundColor: on ? color.amberTint : 'transparent' }}>
                <Text style={{ fontFamily: font.semibold, fontSize: 14, color: on ? color.amber : color.ink2 }}>{v.label}</Text>
              </View>
            )
          })}
        </View>
      )}
      {mic.listening ? <Button small kind="quiet" icon="stop" label="Stop listening" onPress={mic.stop} /> : <Button small kind={heard ? 'quiet' : 'outline'} icon="mic" label={heard ? 'Listen again' : 'Listen to me play'} onPress={start} />}
      {mic.problem === 'denied' && (
        <View style={{ gap: 6 }}>
          <T v="small">Microphone access is off for Encore. Turn it on in Settings, or judge it by ear.</T>
          <Button small kind="quiet" label="Open Settings" onPress={() => void Linking.openSettings()} style={{ alignSelf: 'flex-start' }} />
        </View>
      )}
      {mic.problem === 'failed' && <T v="small">Couldn't start the microphone. Listening needs the installed app (not Expo Go) on some phones.</T>}
    </View>
  )
}
