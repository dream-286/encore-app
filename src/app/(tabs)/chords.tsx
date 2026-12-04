import { useLocalSearchParams } from 'expo-router'
import { useEffect, useMemo, useState } from 'react'
import { Pressable, Text, useWindowDimensions, View } from 'react-native'
import Animated, { FadeIn } from 'react-native-reanimated'
import { Header } from '@/components/Header'
import { ChordDiagram } from '@/components/music/ChordDiagram'
import { ChordFingers, ChordMoves, ChordVoices } from '@/components/music/ChordDetails'
import { PatternStrip } from '@/components/music/PatternStrip'
import { PlayAlong } from '@/components/music/PlayAlong'
import { Button, Card, Chip, Row, Screen, T } from '@/components/ui'
import { chordSets, getInstrument, isKeyboard, strumPatterns } from '@/data'
import { playChord } from '@/lib/audio'
import { usePracticeLog, useProgress } from '@/lib/progress'
import { color, font, space } from '@/theme'
import { noteHaptic } from '@/lib/haptics'

const DIFFICULTY = ['All', 'Starter', 'Beginner', 'Stretch'] as const
type Tab = 'chords' | 'patterns'

export default function Chords() {
  const { profile } = useProgress()
  const params = useLocalSearchParams<{ chord?: string; tab?: Tab }>()
  const set = chordSets[profile.instrument]
  const instrument = getInstrument(profile.instrument)
  const keyboard = isKeyboard(profile.instrument)
  const { width } = useWindowDimensions()
  const [tab, setTab] = useState<Tab>(params.tab ?? 'chords')
  const [difficulty, setDifficulty] = useState(0)
  const [picked, setPicked] = useState<string>(() => params.chord ?? set?.chords.find((c) => c.name === 'F')?.name ?? set?.chords[0]?.name ?? '')
  const [switchTo, setSwitchTo] = useState<string | null>(null)
  const log = usePracticeLog()

  useEffect(() => {
    if (params.chord) setPicked(params.chord)
  }, [params.chord])

  const shown = useMemo(() => (set ? set.chords.filter((c) => !difficulty || c.difficulty === difficulty) : []), [set, difficulty])
  if (!set) return null
  const chord = set.chords.find((c) => c.name === picked) ?? set.chords[0]!
  const other = set.chords.find((c) => c.name === (switchTo ?? (chord.name === 'C' ? 'Am' : 'C'))) ?? set.chords[0]!
  const cols = keyboard ? 2 : width > 400 ? 4 : 3
  const cellW = (Math.min(width, 700) - space.gutter * 2 - (cols - 1) * 8) / cols

  return (
    <Screen>
      <Header title="Chords" />
      <T v="muted">
        {instrument.tuning ? `Every shape for ${instrument.tuning.name.replace(/^Standard/, "standard")} tuning.` : 'Every chord as your right hand plays it, close to middle C.'} Tap one to see each finger, hear it, and practise switching.
      </T>

      <Row gap={22} style={{ marginTop: 16, borderBottomWidth: 1, borderBottomColor: color.line }}>
        {(
          [
            ['chords', 'Chords'],
            ['patterns', keyboard ? 'Rhythm patterns' : 'Strumming patterns'],
          ] as const
        ).map(([id, label]) => (
          <Pressable key={id} accessibilityRole="tab" accessibilityState={{ selected: tab === id }} onPress={() => setTab(id)} style={{ paddingVertical: 12, borderBottomWidth: 2, borderBottomColor: tab === id ? color.spot : 'transparent', marginBottom: -1 }}>
            <Text style={{ fontFamily: tab === id ? font.semibold : font.medium, fontSize: 16, color: tab === id ? color.ink : color.ink2 }}>{label}</Text>
          </Pressable>
        ))}
      </Row>

      {tab === 'chords' ? (
        <>
          <Card style={{ marginTop: 18, alignItems: 'center' }}>
            <Animated.View key={chord.name} entering={FadeIn.duration(200)} style={{ alignItems: 'center', alignSelf: 'stretch' }}>
              <ChordDiagram chord={chord} instrument={profile.instrument} labels size={keyboard ? 'xl' : 'lg'} />
              <T v="display" style={{ fontSize: 38, lineHeight: 42, marginTop: 4 }}>
                {chord.name}
              </T>
              <T v="small">
                {chord.type} · {chord.notes.join(' ')}
              </T>
              <Row style={{ marginTop: 14 }}>
                <Button small note icon="ear" label="Hear it" onPress={() => void playChord(chord, set.tuning)} />
                <Button small note kind="outline" label={keyboard ? 'Key by key' : 'String by string'} onPress={() => void playChord(chord, set.tuning, { arpeggio: true })} />
              </Row>
              <View style={{ alignSelf: 'stretch', marginTop: 18, gap: 16 }}>
                <ChordFingers chord={chord} instrument={profile.instrument} />
                <ChordVoices chord={chord} instrument={profile.instrument} />
              </View>
            </Animated.View>
          </Card>

          <Row gap={8} style={{ marginTop: 18, flexWrap: 'wrap' }}>
            {DIFFICULTY.map((d, i) => (
              <Chip key={d} label={d} selected={difficulty === i} onPress={() => setDifficulty(i)} />
            ))}
          </Row>
          <View style={{ marginTop: 12, flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {shown.map((c) => (
              <Pressable
                key={c.name}
                accessibilityRole="button"
                accessibilityLabel={`${c.name}, ${c.type}`}
                onPressIn={noteHaptic}
                onPress={() => {
                  setPicked(c.name)
                  void playChord(c, set.tuning)
                }}
                style={{ width: cellW, alignItems: 'center', paddingVertical: 10, borderRadius: 14, borderWidth: 1, borderColor: c.name === chord.name ? color.amber : color.line, backgroundColor: c.name === chord.name ? color.amberTint : 'transparent' }}
              >
                <ChordDiagram chord={c} instrument={profile.instrument} size={keyboard ? 'sm' : 'xs'} />
                <T v="display" style={{ fontSize: 18, lineHeight: 22, marginTop: 2 }}>
                  {c.name}
                </T>
              </Pressable>
            ))}
          </View>

          <View style={{ marginTop: 30 }}>
            <T v="h3">Practise switching</T>
            <T v="small" style={{ marginTop: 4 }}>
              {chord.name} and another chord, back and forth with the metronome.
            </T>
            <Row gap={8} style={{ marginTop: 12, flexWrap: 'wrap' }}>
              {set.chords
                .filter((c) => c.name !== chord.name && c.difficulty === 1)
                .slice(0, 8)
                .map((c) => (
                  <Chip key={c.name} label={c.name} selected={other.name === c.name} onPress={() => setSwitchTo(c.name)} />
                ))}
            </Row>
            <View style={{ marginTop: 16 }}>
              <ChordMoves from={chord} to={other} instrument={profile.instrument} />
            </View>
            <PlayAlong key={`${chord.name}-${other.name}`} instrument={profile.instrument} chords={[chord.name, other.name]} bpm={60} onStop={(s) => log('drill', `${chord.name} – ${other.name} switching`, s)} />
          </View>
        </>
      ) : (
        <View style={{ marginTop: 18, gap: 14 }}>
          {strumPatterns.map((p) => (
            <Card key={p.id}>
              <T v="h3">{p.name}</T>
              <T v="small" style={{ marginTop: 4, marginBottom: 14 }}>
                {p.about}
              </T>
              <PatternStrip pattern={p.pattern} beatsPerBar={p.beatsPerBar} keyboard={keyboard} />
            </Card>
          ))}
          <T v="small">Try any pattern with chords in the Studio.</T>
        </View>
      )}
    </Screen>
  )
}
