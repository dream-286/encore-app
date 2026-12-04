import { Pressable, Text, View } from 'react-native'
import { playNote } from '@/lib/audio'
import { pitchClass } from '@/lib/music/notes'
import { NOTE_NAMES } from '@/lib/music/theory'
import { color, font } from '@/theme'
import { noteHaptic } from '@/lib/haptics'

const SET = [
  { bg: color.amberTint, border: color.amber, swatch: color.amber },
  { bg: color.gelTint, border: color.gel, swatch: color.gel },
]

/** The twelve notes in two rows of six, with up to two sets highlighted. Every note is tap-to-hear. */
export function NoteStrip({ sets, octave = 4 }: { sets: Array<{ label: string; notes: string[] }>; octave?: number }) {
  const pcs = sets.map((s) => new Set(s.notes.map(pitchClass)))
  const both = sets.length > 1
  return (
    <View style={{ marginTop: 20 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {NOTE_NAMES.map((n, i) => {
          const inSets = pcs.map((p) => p.has(i))
          const inAll = both && inSets.every(Boolean)
          const first = inSets.findIndex(Boolean)
          const style = first >= 0 && !inAll ? SET[first]! : null
          return (
            <Pressable
              key={n}
              accessibilityRole="button"
              accessibilityLabel={`${n}${inAll ? ', in both' : first >= 0 ? `, in ${sets[first]!.label}` : ''}`}
              onPressIn={noteHaptic}
              onPress={() => void playNote(`${n.replace('♯', '#').replace('♭', 'b')}${octave}`)}
              style={({ pressed }) => ({
                transform: pressed ? [{ scale: 0.95 }] : [],
                width: '15.2%',
                height: 52,
                borderRadius: 10,
                alignItems: 'center',
                justifyContent: 'center',
                borderWidth: inAll ? 1.5 : 1,
                borderColor: inAll ? color.ink : style ? style.border : color.line,
                backgroundColor: inAll ? 'rgba(255,177,61,0.18)' : style ? style.bg : 'rgba(255,255,255,0.02)',
              })}
            >
              <Text style={{ fontFamily: font.semibold, fontSize: 14, color: first >= 0 ? color.ink : color.ink2 }}>{n}</Text>
            </Pressable>
          )
        })}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16, marginTop: 12 }}>
        {sets.map((s, i) => (
          <View key={s.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: SET[i]!.swatch }} />
            <Text style={{ fontFamily: font.regular, fontSize: 14, color: color.ink }}>In {s.label}</Text>
          </View>
        ))}
        {both && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ width: 14, height: 14, borderRadius: 7, borderWidth: 1.5, borderColor: color.ink, backgroundColor: 'rgba(255,177,61,0.4)' }} />
            <Text style={{ fontFamily: font.regular, fontSize: 14, color: color.ink }}>In both</Text>
          </View>
        )}
      </View>
    </View>
  )
}
