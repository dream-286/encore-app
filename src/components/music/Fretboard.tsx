import { ScrollView } from 'react-native'
import Svg, { Circle, G, Line, Rect, Text as SvgText } from 'react-native-svg'
import { playNote } from '@/lib/audio'
import { midi } from '@/lib/music/notes'
import { color, font } from '@/theme'
import { noteHaptic } from '@/lib/haptics'

export interface FretMark {
  string: number
  fret: number
  label?: string
  root?: boolean
}

const INLAYS = [3, 5, 7, 10, 12, 15]

/**
 * A fretboard map, drawn the way tab is read: the first string in the tuning
 * at the bottom. Scrolls sideways on narrow phones; marks are tap-to-hear.
 */
export function Fretboard({ tuning, marks, frets = 12, names }: { tuning: string[]; marks: FretMark[]; frets?: number; names: string[] }) {
  const n = tuning.length
  const left = 34
  const fretW = 52
  const top = 18
  const gap = 26
  const W = left + fretW * (frets + 0.5)
  const H = top * 2 + gap * (n - 1) + 14
  const y = (s: number) => top + (n - 1 - s) * gap
  const x = (f: number) => (f === 0 ? left - 14 : left + (f - 0.5) * fretW)
  const scale = 1.15

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -4 }}>
      <Svg width={W * scale} height={H * scale} viewBox={`0 0 ${W} ${H}`}>
        <Rect x={left - 3} y={top - 6} width={4} height={gap * (n - 1) + 12} rx={1} fill={color.ink} />
        {Array.from({ length: frets }, (_, i) => (
          <Line key={i} x1={left + (i + 1) * fretW} x2={left + (i + 1) * fretW} y1={top - 4} y2={top + gap * (n - 1) + 4} stroke={color.ink} strokeOpacity={0.22} />
        ))}
        {INLAYS.filter((f) => f <= frets).map((f) => (
          <G key={f}>
            {f === 12 ? (
              <>
                <Circle cx={x(f)} cy={top + gap * (n - 1) * 0.3} r={3.4} fill={color.ink} fillOpacity={0.14} />
                <Circle cx={x(f)} cy={top + gap * (n - 1) * 0.7} r={3.4} fill={color.ink} fillOpacity={0.14} />
              </>
            ) : (
              <Circle cx={x(f)} cy={top + (gap * (n - 1)) / 2} r={3.4} fill={color.ink} fillOpacity={0.14} />
            )}
            <SvgText fontFamily={font.semibold} x={x(f)} y={H - 2} textAnchor="middle" fontSize={10} fill={color.ink2}>
              {String(f)}
            </SvgText>
          </G>
        ))}
        {tuning.map((_, s) => (
          <G key={s}>
            <Line x1={left} x2={W} y1={y(s)} y2={y(s)} stroke={color.ink} strokeWidth={1.2} strokeOpacity={0.7} />
            <SvgText fontFamily={font.semibold} x={4} y={y(s) + 4} fontSize={12} fontWeight="600" fill={color.ink2}>
              {names[s]}
            </SvgText>
          </G>
        ))}
        {marks.map((m) => (
          <G key={`${m.string}-${m.fret}`} onPressIn={noteHaptic} onPress={() => void playNote(midi(tuning[m.string]!) + m.fret, m.string)}>
            <Circle cx={x(m.fret)} cy={y(m.string)} r={10.5} fill={m.root ? color.spot : color.amber} stroke={color.pipInk} strokeWidth={1} />
            {m.label ? (
              <SvgText fontFamily={font.semibold} x={x(m.fret)} y={y(m.string) + 3.6} textAnchor="middle" fontSize={m.label.length > 2 ? 8 : 10} fontWeight="700" fill={color.stage}>
                {m.label}
              </SvgText>
            ) : null}
          </G>
        ))}
      </Svg>
    </ScrollView>
  )
}
