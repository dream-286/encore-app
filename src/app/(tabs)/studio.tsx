import { useKeepAwake } from 'expo-keep-awake'
import { useLocalSearchParams } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'
import { Header } from '@/components/Header'
import { Icon, type IconName } from '@/components/Icon'
import { PatternStrip } from '@/components/music/PatternStrip'
import { PlayAlong, TempoControl } from '@/components/music/PlayAlong'
import { EarTrainer } from '@/components/studio/EarTrainer'
import { Tuner } from '@/components/studio/Tuner'
import { Button, Card, Chip, Row, Screen, T } from '@/components/ui'
import { chordSets, getChord, getInstrument, isKeyboard, strumPatterns, type InstrumentId } from '@/data'
import { createPulse, type PulseTick } from '@/lib/audio'
import { recordActivity, usePracticeLog, useProgress } from '@/lib/progress'
import { color, font } from '@/theme'

type Tool = 'tuner' | 'metronome' | 'strum' | 'ear'

function KeepAwake() {
  useKeepAwake()
  return null
}

export default function Studio() {
  const { profile } = useProgress()
  const params = useLocalSearchParams<{ tool?: Tool }>()
  const instrument = getInstrument(profile.instrument)
  const hasTuner = instrument.tools?.includes('tuner') ?? false
  const tools: Array<{ id: Tool; label: string; icon: IconName }> = [
    ...(hasTuner ? [{ id: 'tuner' as const, label: 'Tuner', icon: 'tuner' as const }] : []),
    { id: 'metronome', label: 'Metronome', icon: 'metronome' },
    { id: 'strum', label: isKeyboard(profile.instrument) ? 'Chord rhythms' : 'Strum trainer', icon: 'play' },
    { id: 'ear', label: 'Ear training', icon: 'ear' },
  ]
  const wanted = params.tool && tools.some((t) => t.id === params.tool) ? params.tool : tools[0]!.id
  const [tool, setTool] = useState<Tool>(wanted)
  useEffect(() => setTool(wanted), [wanted])

  return (
    <Screen>
      <Header title="Studio" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -18 }} contentContainerStyle={{ paddingHorizontal: 18, gap: 8 }}>
        {tools.map((t) => (
          <Chip key={t.id} icon={t.icon} label={t.label} selected={tool === t.id} onPress={() => setTool(t.id)} />
        ))}
      </ScrollView>
      <View style={{ marginTop: 20 }}>
        {tool === 'tuner' && <Tuner instrument={profile.instrument} />}
        {tool === 'metronome' && <Metronome instrument={profile.instrument} />}
        {tool === 'strum' && <Progressions instrument={profile.instrument} />}
        {tool === 'ear' && <EarTrainer instrument={profile.instrument} />}
      </View>
    </Screen>
  )
}

function Metronome({ instrument }: { instrument: InstrumentId }) {
  const pulse = useRef(createPulse())
  const [bpm, setBpm] = useState(80)
  const [beats, setBeats] = useState(4)
  const [tick, setTick] = useState<PulseTick | null>(null)
  const [running, setRunning] = useState(false)
  const startedAt = useRef(0)
  const taps = useRef<number[]>([])

  useEffect(() => {
    const p = pulse.current
    return () => p.stop()
  }, [])

  const stop = () => {
    pulse.current.stop()
    setRunning(false)
    setTick(null)
    const seconds = (Date.now() - startedAt.current) / 1000
    if (seconds >= 20) recordActivity({ instrument, kind: 'metronome', title: `Metronome at ${bpm} BPM`, minutes: Math.max(1, Math.round(seconds / 60)) })
  }
  const start = (b = beats) => {
    startedAt.current = Date.now()
    setRunning(true)
    void pulse.current.start({ bpm, beatsPerBar: b, onTick: (t) => !t.and && setTick(t) })
  }
  const tap = () => {
    const now = Date.now()
    taps.current = [...taps.current.filter((t) => now - t < 3000), now].slice(-6)
    if (taps.current.length >= 3) {
      const gaps = taps.current.slice(1).map((t, i) => t - taps.current[i]!)
      const v = Math.round(60000 / (gaps.reduce((a, b) => a + b, 0) / gaps.length))
      const clamped = Math.min(200, Math.max(40, v))
      setBpm(clamped)
      pulse.current.setBpm(clamped)
    }
  }

  return (
    <View style={{ gap: 20 }}>
      {running && <KeepAwake />}
      <Card style={{ alignItems: 'center', paddingVertical: 28, gap: 18 }}>
        <Row gap={14}>
          {Array.from({ length: beats }, (_, i) => (
            <View key={i} style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: tick && tick.beat === i ? (i === 0 ? color.spot : color.ink) : color.line }} />
          ))}
        </Row>
        <T v="display" style={{ fontSize: 72, lineHeight: 78 }}>
          {bpm}
        </T>
        <T v="small" style={{ marginTop: -14 }}>
          beats per minute
        </T>
      </Card>
      <TempoControl
        bpm={bpm}
        onChange={(v) => {
          setBpm(v)
          pulse.current.setBpm(v)
        }}
      />
      <Row gap={8}>
        {[2, 3, 4, 6].map((b) => (
          <Chip
            key={b}
            label={`${b}/4`}
            selected={beats === b}
            onPress={() => {
              setBeats(b)
              if (running) start(b)
            }}
          />
        ))}
        <View style={{ flex: 1 }} />
        <Pressable onPress={tap} accessibilityRole="button" accessibilityLabel="Tap tempo" style={({ pressed }) => ({ minHeight: 42, paddingHorizontal: 16, borderRadius: 999, borderWidth: 1, borderColor: color.line, justifyContent: 'center', backgroundColor: pressed ? color.spotTint : color.raised })}>
          <Text style={{ fontFamily: font.medium, color: color.ink }}>Tap tempo</Text>
        </Pressable>
      </Row>
      {running ? <Button kind="outline" icon="stop" label="Stop" onPress={stop} /> : <Button kind="glow" icon="play" label="Start" onPress={() => start()} />}
    </View>
  )
}

const PRESETS: Array<{ name: string; chords: string[]; about: string }> = [
  { name: 'I – V – vi – IV', chords: ['C', 'G', 'Am', 'F'], about: 'The four chords behind countless pop songs.' },
  { name: 'I – IV – V', chords: ['C', 'F', 'G7', 'C'], about: 'Folk, country and early rock and roll.' },
  { name: '50s doo-wop', chords: ['C', 'Am', 'F', 'G7'], about: 'A sweet, rolling loop from 1950s ballads.' },
  { name: 'Minor turnaround', chords: ['Am', 'Dm', 'E7', 'Am'], about: 'Moody, with E7 pulling back to Am.' },
  { name: 'Key of G', chords: ['G', 'C', 'D7', 'G'], about: 'I, IV and V7 in G.' },
  { name: 'Circle of 7ths', chords: ['A7', 'D7', 'G7', 'C'], about: 'Each 7th chord falls into the next, landing on C.' },
]

function Progressions({ instrument }: { instrument: InstrumentId }) {
  const log = usePracticeLog()
  const set = chordSets[instrument]
  const [preset, setPreset] = useState(0)
  const [patternId, setPatternId] = useState('folk')
  const p = strumPatterns.find((x) => x.id === patternId) ?? strumPatterns[0]!
  const chords = PRESETS[preset]!.chords.filter((c) => getChord(instrument, c))
  if (!set) return null
  return (
    <View style={{ gap: 16 }}>
      <View>
        <T v="label">Progression</T>
        <Row gap={8} style={{ flexWrap: 'wrap', marginTop: 8 }}>
          {PRESETS.map((x, i) => (
            <Chip key={x.name} label={x.name} selected={preset === i} onPress={() => setPreset(i)} />
          ))}
        </Row>
        <T v="small" style={{ marginTop: 8 }}>
          {PRESETS[preset]!.chords.join(' → ')}. {PRESETS[preset]!.about}
        </T>
      </View>
      <View>
        <T v="label">{isKeyboard(instrument) ? 'Rhythm' : 'Strum pattern'}</T>
        <Row gap={8} style={{ flexWrap: 'wrap', marginTop: 8 }}>
          {strumPatterns.map((x) => (
            <Chip key={x.id} label={x.name} selected={patternId === x.id} onPress={() => setPatternId(x.id)} />
          ))}
        </Row>
        <View style={{ marginTop: 12 }}>
          <PatternStrip pattern={p.pattern} beatsPerBar={p.beatsPerBar} keyboard={isKeyboard(instrument)} />
        </View>
      </View>
      <Card>
        <Row gap={8}>
          <Icon name="metronome" size={18} color={color.amber} />
          <T v="label">Play along</T>
        </Row>
        <PlayAlong key={`${preset}-${patternId}`} instrument={instrument} chords={chords} bpm={70} beatsPerBar={p.beatsPerBar} pattern={p.pattern} onStop={(s) => log('playground', `${PRESETS[preset]!.name} with the ${p.name.toLowerCase()}`, s)} />
      </Card>
    </View>
  )
}
