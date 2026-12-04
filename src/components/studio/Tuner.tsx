import { requestRecordingPermissionsAsync, setAudioModeAsync, useAudioStream } from 'expo-audio'
import { useKeepAwake } from 'expo-keep-awake'
import { useEffect, useRef, useState } from 'react'
import { Linking, Pressable, Text, View } from 'react-native'
import Animated, { useAnimatedStyle, withSpring } from 'react-native-reanimated'
import { Icon } from '@/components/Icon'
import { Button, Card, Row, T } from '@/components/ui'
import { getInstrument, stringNames, type InstrumentId } from '@/data'
import { centsOff, detectPitch, playNote } from '@/lib/audio'
import { midi, midiToFrequency, pitchClassName } from '@/lib/music/notes'
import { recordActivity } from '@/lib/progress'
import { color, font } from '@/theme'
import { noteHaptic } from '@/lib/haptics'

type Reading = { hz: number; string: number; cents: number }

function KeepAwake() {
  useKeepAwake()
  return null
}

/**
 * Microphone tuner: listens for the note you pluck, finds the nearest open
 * string and shows how far off it is. Audio stays on the phone, nothing is recorded.
 */
export function Tuner({ instrument }: { instrument: InstrumentId }) {
  const strings = getInstrument(instrument).tuning?.strings ?? []
  const names = stringNames(instrument)
  const [listening, setListening] = useState(false)
  const [denied, setDenied] = useState(false)
  const [failed, setFailed] = useState(false)
  const [reading, setReading] = useState<Reading | null>(null)
  const [tuned, setTuned] = useState<Set<number>>(new Set())
  const history = useRef<number[]>([])
  const inTuneSince = useRef<{ string: number; at: number } | null>(null)
  const startedAt = useRef(0)
  // Collect about 4096 samples before each pitch check.
  const buffer = useRef<Float32Array>(new Float32Array(0))

  const onSamples = (samples: Float32Array, sampleRate: number) => {
    const joined = new Float32Array(buffer.current.length + samples.length)
    joined.set(buffer.current)
    joined.set(samples, buffer.current.length)
    if (joined.length < 4096) {
      buffer.current = joined
      return
    }
    buffer.current = new Float32Array(0)
    const hz = detectPitch(joined.subarray(joined.length - 4096), sampleRate)
    if (hz === null) return
    history.current = [...history.current.slice(-4), hz]
    const sorted = [...history.current].sort((a, b) => a - b)
    const smooth = sorted[Math.floor(sorted.length / 2)]!
    let best = 0
    let bestCents = Infinity
    strings.forEach((s, i) => {
      const c = centsOff(smooth, midiToFrequency(midi(s)))
      if (Math.abs(c) < Math.abs(bestCents)) {
        best = i
        bestCents = c
      }
    })
    setReading({ hz: smooth, string: best, cents: bestCents })
    if (Math.abs(bestCents) <= 5) {
      const now = Date.now()
      if (inTuneSince.current?.string !== best) inTuneSince.current = { string: best, at: now }
      else if (now - inTuneSince.current.at > 700) setTuned((t) => (t.has(best) ? t : new Set(t).add(best)))
    } else inTuneSince.current = null
  }
  const onSamplesRef = useRef(onSamples)
  onSamplesRef.current = onSamples

  const { stream } = useAudioStream({
    sampleRate: 44100,
    channels: 1,
    encoding: 'float32',
    onBuffer: (b) => onSamplesRef.current(new Float32Array(b.data), b.sampleRate),
  })

  const stop = () => {
    try {
      stream.stop()
    } catch {
      /* already stopped */
    }
    setListening(false)
    setReading(null)
    if (startedAt.current && Date.now() - startedAt.current > 5000) recordActivity({ instrument, kind: 'tuner', title: 'Tuned up' })
    startedAt.current = 0
  }

  useEffect(
    () => () => {
      try {
        stream.stop()
      } catch {
        /* ignore */
      }
    },
    [stream],
  )

  const start = async () => {
    setFailed(false)
    const perm = await requestRecordingPermissionsAsync()
    if (!perm.granted) {
      setDenied(true)
      return
    }
    setDenied(false)
    try {
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true })
      await stream.start()
      startedAt.current = Date.now()
      setListening(true)
    } catch {
      setFailed(true)
    }
  }

  const far = reading && Math.abs(reading.cents) > 50
  const inTune = reading && Math.abs(reading.cents) <= 5
  const status = !reading
    ? listening
      ? 'Pluck one open string and let it ring.'
      : 'Press start, then pluck a string.'
    : far
      ? `That's nearest ${names[reading.string]}, but a long way off. ${reading.cents < 0 ? 'Tighten' : 'Loosen'} it a few turns.`
      : inTune
        ? 'In tune'
        : reading.cents < 0
          ? 'A little low: tighten slowly'
          : 'A little high: loosen slowly'
  const needle = reading ? Math.max(-50, Math.min(50, reading.cents)) : 0
  const noteName = reading ? pitchClassName(Math.round(69 + 12 * Math.log2(reading.hz / 440)) % 12) : '–'
  const needleStyle = useAnimatedStyle(() => ({ transform: [{ rotate: withSpring(`${needle * 0.9}deg`, { damping: 14 }) }] }))

  return (
    <View style={{ gap: 18 }}>
      {listening && <KeepAwake />}
      <Card style={{ alignItems: 'center', paddingVertical: 26 }}>
        <View style={{ width: 240, height: 130, alignItems: 'center', justifyContent: 'flex-end', overflow: 'hidden' }}>
          <View style={{ position: 'absolute', bottom: -110, width: 240, height: 240, borderRadius: 120, borderWidth: 2, borderColor: color.line }} />
          <View style={{ position: 'absolute', top: 6, width: 2, height: 16, backgroundColor: color.amber }} />
          <Animated.View style={[{ position: 'absolute', bottom: 0, width: 4, height: 230, alignItems: 'center' }, needleStyle]}>
            <View style={{ width: 4, height: 115, borderRadius: 2, backgroundColor: inTune ? color.amber : reading ? color.spot : color.ink2 }} />
          </Animated.View>
        </View>
        <T v="display" style={{ fontSize: 64, lineHeight: 70, marginTop: 8, color: inTune ? color.amber : color.ink }}>
          {noteName}
        </T>
        <T v="small">{reading ? `${Math.round(reading.hz)} Hz · ${reading.cents > 0 ? '+' : ''}${Math.round(reading.cents)} cents` : ' '}</T>
        <T style={{ marginTop: 8, textAlign: 'center', color: inTune ? color.amber : color.ink }} accessibilityLiveRegion="polite">
          {status}
        </T>
        <View style={{ marginTop: 18, alignSelf: 'stretch' }}>{listening ? <Button kind="outline" icon="stop" label="Stop listening" onPress={stop} /> : <Button icon="tuner" label="Start tuner" onPress={() => void start()} />}</View>
        {denied && (
          <View style={{ marginTop: 12, alignItems: 'center', gap: 8 }}>
            <T v="small" style={{ textAlign: 'center' }}>
              Microphone access is off for Encore. Turn it on in Settings, or tune by ear with the notes below.
            </T>
            <Button small kind="quiet" label="Open Settings" onPress={() => void Linking.openSettings()} />
          </View>
        )}
        {failed && (
          <T v="small" style={{ marginTop: 12, textAlign: 'center' }}>
            Couldn't start the microphone. The tuner needs a development build (not Expo Go) on some phones. Tune by ear with the notes below.
          </T>
        )}
      </Card>

      <View>
        <T v="h3">Target notes</T>
        <T v="small" style={{ marginTop: 4, marginBottom: 10 }}>
          Tap to hear each string. A tick shows strings the tuner has heard in tune.
        </T>
        <Row gap={8}>
          {strings.map((s, i) => (
            <Pressable
              key={s}
              accessibilityRole="button"
              accessibilityLabel={`Play ${names[i]} string, ${s}${tuned.has(i) ? ', in tune' : ''}`}
              onPressIn={noteHaptic}
              onPress={() => void playNote(s, i)}
              style={({ pressed }) => ({ flex: 1, minHeight: 68, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center', borderColor: reading?.string === i ? color.spot : tuned.has(i) ? color.amber : color.line, backgroundColor: pressed ? 'rgba(255,255,255,0.08)' : color.raised })}
            >
              <Text style={{ fontFamily: font.display, fontSize: 24, color: color.ink }}>{names[i]}</Text>
              <Row gap={3}>
                {tuned.has(i) && <Icon name="check" size={12} color={color.amber} />}
                <Text style={{ fontFamily: font.medium, fontSize: 12, color: color.ink2 }}>{s}</Text>
              </Row>
            </Pressable>
          ))}
        </Row>
      </View>
    </View>
  )
}
