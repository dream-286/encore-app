import { Pressable, View } from 'react-native'
import { Button, T } from '@/components/ui'
import { chordSets, getChord, type InstrumentId } from '@/data'
import { playChord } from '@/lib/audio'
import { color } from '@/theme'
import { ChordDiagram } from './ChordDiagram'
import { noteHaptic } from '@/lib/haptics'

/** A chord diagram with its name. Tap the card (or its button) to hear it. */
export function ChordCard({ instrument, name, size = 'md', hear = true, active = false, onPress }: { instrument: InstrumentId; name: string; size?: 'sm' | 'md' | 'lg'; hear?: boolean; active?: boolean; onPress?: () => void }) {
  const chord = getChord(instrument, name)
  const set = chordSets[instrument]
  if (!chord || !set) return null
  const play = () => void playChord(chord, set.tuning)
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Hear ${chord.name}`}
      onPressIn={noteHaptic}
      onPress={onPress ?? play}
      style={({ pressed }) => [{ alignItems: 'center', gap: 8, padding: 10, borderRadius: 16, borderWidth: 1, borderColor: active ? color.amber : 'transparent', backgroundColor: active ? color.amberTint : 'transparent' }, pressed && { opacity: 0.8 }]}
    >
      <ChordDiagram chord={chord} instrument={instrument} labels={size !== 'sm'} size={size === 'lg' ? 'xl' : size} />
      <T v="display" style={{ fontSize: size === 'lg' ? 34 : size === 'sm' ? 18 : 24, lineHeight: size === 'lg' ? 38 : size === 'sm' ? 22 : 28 }}>
        {chord.name}
      </T>
      {hear && (
        <View>
          <Button small kind="outline" icon="ear" label={`Hear ${chord.name}`} note onPress={play} />
        </View>
      )}
    </Pressable>
  )
}
