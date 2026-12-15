import { View } from 'react-native'
import { ChordListen } from '@/components/listen/ChordListen'
import { ChordDiagram } from '@/components/music/ChordDiagram'
import { ChordFingers } from '@/components/music/ChordDetails'
import { Button, Row, T } from '@/components/ui'
import { chordSets, type Chord, type InstrumentId } from '@/data'
import { playChord } from '@/lib/audio'

/** A chord to play again: the shape, how it sounds, and how it went. */
export function ChordReviewCard({ chord, instrument, answered, onResult }: { chord: Chord; instrument: InstrumentId; answered: boolean; onResult: (ok: boolean) => void }) {
  const set = chordSets[instrument]
  const keyboard = Boolean(chord.keys)
  return (
    <>
      <T v="label">Play it again</T>
      <T v="h2" style={{ marginTop: 8 }}>
        {chord.name}
      </T>
      <T v="muted" style={{ marginTop: 8 }}>
        {keyboard ? 'This one needed another go. Play it a few times, listening for every key sounding evenly.' : 'This one needed another go. Strum it a few times, listening for every string ringing clearly.'}
      </T>
      <View style={{ alignItems: 'center', marginTop: 20 }}>
        <ChordDiagram chord={chord} instrument={instrument} labels size="xl" />
      </View>
      <View style={{ marginTop: 18 }}>
        <ChordFingers chord={chord} instrument={instrument} />
      </View>
      {set && (
        <Row style={{ marginTop: 18, flexWrap: 'wrap' }}>
          <Button note icon="ear" label="Hear it" onPress={() => void playChord(chord, set.tuning)} />
        </Row>
      )}
      {!answered && (
        <View style={{ marginTop: 20 }}>
          <ChordListen chord={chord} instrument={instrument} onHeard={() => onResult(true)} />
        </View>
      )}
      {!answered && (
        <View style={{ marginTop: 20, gap: 10 }}>
          <T v="label">Or judge it yourself</T>
          <Button label={keyboard ? 'Every key sounded' : 'Every string rang'} onPress={() => onResult(true)} />
          <Button kind="outline" label="Still tricky" onPress={() => onResult(false)} />
        </View>
      )}
    </>
  )
}
