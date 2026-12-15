import { View } from 'react-native'
import { stringLabels, stringNames, type Chord, type InstrumentId } from '@/data'
import { chordDescription } from '@/lib/music/fingering'
import { FretDiagram } from './FretDiagram'
import { Keyboard, chordWindow } from './Keyboard'

export type DiagramSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl'

/** Diagram width in points. Keyboard diagrams are landscape, so they get more width. */
export function diagramWidth(size: DiagramSize, keyboard: boolean): number {
  const fret = { xs: 54, sm: 72, md: 104, lg: 140, xl: 170 }
  const keys = { xs: 84, sm: 112, md: 150, lg: 220, xl: 280 }
  return (keyboard ? keys : fret)[size]
}

/** A fret diagram for ukulele and guitar, a stretch of piano keys for piano. */
export function ChordDiagram({ chord, instrument, labels = false, size = 'md' }: { chord: Chord; instrument: InstrumentId; labels?: boolean; size?: DiagramSize }) {
  const width = diagramWidth(size, Boolean(chord.keys))
  let drawing
  if (chord.keys) {
    const { from, to } = chordWindow(chord.keys)
    drawing = <Keyboard from={from} to={to} marks={chord.keys.map((key, i) => ({ key, finger: chord.fingers[i] }))} names={labels ? 'marked' : 'none'} dots interactive={false} width={width} />
  } else drawing = <FretDiagram chord={chord} stringNames={stringNames(instrument)} labels={labels} width={width} />
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={chordDescription(chord, stringLabels(instrument))}>
      {drawing}
    </View>
  )
}
