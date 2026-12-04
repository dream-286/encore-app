import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { T } from '@/components/ui'
import { chordSets, stringLabels, stringNames, type Chord, type InstrumentId } from '@/data'
import { playString } from '@/lib/audio'
import { compareChords, describeChord, fingerName, noteOnString, sharedThrough } from '@/lib/music/fingering'
import { color, font } from '@/theme'
import { FingerDot } from './FingerDot'
import { noteHaptic } from '@/lib/haptics'

const capitalise = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const B = ({ children }: { children: string }) => <Text style={{ fontFamily: font.bold }}>{children}</Text>

/** One line per finger ("Ring: A string, 3rd fret"), plus open strings. */
export function ChordFingers({ chord, instrument }: { chord: Chord; instrument: InstrumentId }) {
  const keyboard = Boolean(chord.keys)
  const shape = describeChord(chord, stringLabels(instrument))
  return (
    <View style={{ gap: 12 }}>
      {shape.fingers.map((f) => (
        <View key={f.finger} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <FingerDot finger={f.finger} />
          <T style={{ flex: 1 }}>
            <B>{fingerName(f.finger, keyboard)}</B>: {f.text}
          </T>
        </View>
      ))}
      {shape.open.length > 0 && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <FingerDot finger={0} />
          <T style={{ flex: 1 }}>
            <B>Open</B>: {shape.open.join(', ')}
          </T>
        </View>
      )}
      {shape.fingers.length === 0 && <T v="muted">No fingers at all: every string rings open.</T>}
    </View>
  )
}

/** A button per string (or per key), each playing that one note of the chord. */
export function ChordVoices({ chord, instrument }: { chord: Chord; instrument: InstrumentId }) {
  const [ringing, setRinging] = useState<number | null>(null)
  const set = chordSets[instrument]
  if (!set) return null
  const keyboard = Boolean(chord.keys)
  const names = stringNames(instrument)
  const items = keyboard
    ? chord.keys!.map((k, i) => ({ top: k.replace(/-?\d+$/, ''), bottom: `finger ${chord.fingers[i]}` }))
    : names.map((n, i) => ({ top: n, bottom: noteOnString(chord, set.tuning, i) ?? '×' }))
  return (
    <View style={{ flexDirection: 'row', gap: 6 }}>
      {items.map((it, i) => (
        <Pressable
          key={i}
          accessibilityRole="button"
          accessibilityLabel={`${it.top}, ${it.bottom}`}
          onPressIn={noteHaptic}
          onPress={() => {
            void playString(chord, set.tuning, i)
            setRinging(i)
            setTimeout(() => setRinging(null), 350)
          }}
          style={({ pressed }) => ({ flex: 1, minHeight: 52, borderRadius: 10, borderWidth: 1, borderColor: pressed ? color.amber : color.line, alignItems: 'center', justifyContent: 'center', backgroundColor: ringing === i || pressed ? color.amberTint : color.raised })}
        >
          <Text style={{ fontFamily: font.semibold, color: color.ink, fontSize: 15 }}>{it.top}</Text>
          <Text style={{ fontFamily: font.medium, color: color.ink2, fontSize: 12 }}>{it.bottom}</Text>
        </Pressable>
      ))}
    </View>
  )
}

/** What each finger does from one chord to the next, and what carries through. */
export function ChordMoves({ from, to, instrument }: { from: Chord; to: Chord; instrument: InstrumentId }) {
  const keyboard = Boolean(from.keys)
  const labels = stringLabels(instrument)
  const moves = compareChords(from, to, labels)
  const through = sharedThrough(from, to, labels)
  return (
    <View style={{ gap: 12 }}>
      {moves.map((m) => (
        <View key={m.finger} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
          <FingerDot finger={m.finger} />
          <T style={{ flex: 1 }}>
            <B>{keyboard && m.finger === 1 ? 'Thumb' : `${fingerName(m.finger, keyboard)} finger`}</B> {m.text}
          </T>
        </View>
      ))}
      {through.length > 0 && (
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
          <FingerDot finger={0} />
          <T style={{ flex: 1 }}>
            {keyboard ? (
              <>
                <B>{capitalise(through.join(' and '))}</B> {through.length > 1 ? 'stay' : 'stays'} down in both chords.
              </>
            ) : (
              <>
                The <B>{through.join(' and ')}</B> {through.length > 1 ? 'strings stay' : 'string stays'} open in both shapes.
              </>
            )}
          </T>
        </View>
      )}
    </View>
  )
}
