import { Pressable, Text, useWindowDimensions, View } from 'react-native'
import { Button, Card } from '@/components/ui'
import { chordSets, stringNames, type Figure, type InstrumentId } from '@/data'
import { playNote, playNotes } from '@/lib/audio'
import { color, font, space } from '@/theme'
import { ChordCard } from './ChordCard'
import { Fretboard } from './Fretboard'
import { InstrumentParts } from './InstrumentParts'
import { Keyboard } from './Keyboard'
import { NoteStrip } from './NoteStrip'
import { PatternStrip } from './PatternStrip'
import { noteHaptic } from '@/lib/haptics'

/** A row of big tap-to-hear buttons, one per open string. */
export function StringButtons({ instrument }: { instrument: InstrumentId }) {
  const set = chordSets[instrument]
  const names = stringNames(instrument)
  if (!set?.tuning.length) return null
  return (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      {set.tuning.map((s, i) => (
        <Pressable
          key={s}
          accessibilityRole="button"
          accessibilityLabel={`Play the ${names[i]} string, ${s}`}
          onPressIn={noteHaptic}
          onPress={() => void playNote(s, i)}
          style={({ pressed }) => ({ flex: 1, minHeight: 64, borderRadius: 12, borderWidth: 1, borderColor: color.line, backgroundColor: pressed ? 'rgba(255,255,255,0.08)' : color.raised, alignItems: 'center', justifyContent: 'center' })}
        >
          <Text style={{ fontFamily: font.display, fontSize: 24, color: color.ink }}>{names[i]}</Text>
          <Text style={{ fontFamily: font.medium, fontSize: 12, color: color.ink2 }}>{s}</Text>
        </Pressable>
      ))}
    </View>
  )
}

/** Draws a lesson figure for the learner's instrument. */
export function FigureView({ figure, instrument }: { figure: Figure; instrument: InstrumentId }) {
  const set = chordSets[instrument]
  const { width } = useWindowDimensions()
  const full = Math.min(width - space.gutter * 2, 560)
  switch (figure.kind) {
    case 'chords':
      return (
        <View style={{ marginTop: 20, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 4 }}>
          {figure.chords.map((c) => (
            <ChordCard key={c} instrument={instrument} name={c} hear={false} />
          ))}
        </View>
      )
    case 'notes':
      return <NoteStrip sets={figure.sets} />
    case 'fretboard':
      return set ? (
        <View style={{ marginTop: 20 }}>
          <Fretboard tuning={set.tuning} names={stringNames(instrument)} marks={figure.marks} frets={figure.frets ?? 12} />
        </View>
      ) : null
    case 'keyboard':
      return (
        <View style={{ marginTop: 20 }}>
          <Keyboard from={figure.from} to={figure.to} marks={figure.marks} names="white" width={full} />
        </View>
      )
    case 'strings':
      return (
        <View style={{ marginTop: 20 }}>
          <StringButtons instrument={instrument} />
        </View>
      )
    case 'parts':
      return (
        <Card style={{ marginTop: 20, padding: 12 }}>
          <InstrumentParts instrument={instrument} />
        </Card>
      )
    case 'pattern':
      return (
        <View style={{ marginTop: 20 }}>
          <PatternStrip pattern={figure.pattern} keyboard={!set?.tuning.length} />
        </View>
      )
    case 'sounds':
      return (
        <View style={{ marginTop: 20, flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {figure.sounds.map((s) => (
            <Button key={s.label} small kind="outline" icon="play" label={s.label} note onPress={() => void playNotes(s.notes, { melodic: !s.together })} />
          ))}
        </View>
      )
  }
}
