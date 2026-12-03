import Svg, { Circle, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg'
import type { Chord } from '@/data/types'
import { color, fingerColor, font } from '@/theme'

/**
 * Chord diagram for any fretted instrument: the number of strings comes from
 * the tuning, so the same component draws ukulele (4) and guitar (6).
 * Each finger keeps its own colour across the app.
 */
export function FretDiagram({ chord, stringNames, labels = false, width }: { chord: Chord; stringNames: string[]; labels?: boolean; width: number }) {
  const n = stringNames.length
  const W = 100
  const H = labels ? 134 : 116
  const mx = 14
  const T = 24
  const S = 22
  const x = (i: number) => mx + (i * (W - 2 * mx)) / (n - 1)
  const dotR = n > 4 ? 6.4 : 8.2
  const fs = n > 4 ? 8.5 : 10

  const groups = new Map<number, number[]>()
  chord.fingers.forEach((f, i) => f && groups.set(f, [...(groups.get(f) ?? []), i]))

  return (
    <Svg width={width} height={(width * H) / W} viewBox={`0 0 ${W} ${H}`} accessibilityLabel={`${chord.name} chord diagram`}>
      <Rect x={mx - 2} y={T - 4} width={W - 2 * mx + 4} height={4} rx={1} fill={color.ink} />
      {[1, 2, 3, 4].map((k) => (
        <Line key={k} x1={x(0)} x2={x(n - 1)} y1={T + k * S} y2={T + k * S} stroke={color.ink} strokeOpacity={0.22} />
      ))}
      {stringNames.map((_, i) => (
        <Line key={i} x1={x(i)} x2={x(i)} y1={T} y2={T + 4 * S} stroke={color.ink} strokeWidth={1.2} />
      ))}
      {chord.frets.map((f, i) =>
        f === 0 ? (
          <Circle key={i} cx={x(i)} cy={11} r={3.6} fill="none" stroke={color.ink} strokeWidth={1.3} />
        ) : f === 'x' ? (
          <Path key={i} d={`M${x(i) - 3} 8l6 6M${x(i) + 3} 8l-6 6`} stroke={color.ink} strokeWidth={1.3} />
        ) : null,
      )}
      {[...groups].map(([finger, strings]) => {
        const fret = chord.frets[strings[0]!] as number
        const y = T + (fret - 0.5) * S
        const fill = fingerColor[finger]
        if (strings.length > 1) {
          const a = x(Math.min(...strings))
          const b = x(Math.max(...strings))
          return (
            <G key={finger}>
              <Rect x={a - dotR} y={y - dotR} width={b - a + 2 * dotR} height={2 * dotR} rx={dotR} fill={fill} stroke={color.pipInk} strokeWidth={0.9} />
              <SvgText fontFamily={font.semibold} x={(a + b) / 2} y={y + fs * 0.36} textAnchor="middle" fontSize={fs} fontWeight="700" fill={color.pipInk}>
                {finger}
              </SvgText>
            </G>
          )
        }
        return (
          <G key={finger}>
            <Circle cx={x(strings[0]!)} cy={y} r={dotR} fill={fill} stroke={color.pipInk} strokeWidth={0.9} />
            <SvgText fontFamily={font.semibold} x={x(strings[0]!)} y={y + fs * 0.36} textAnchor="middle" fontSize={fs} fontWeight="700" fill={color.pipInk}>
              {finger}
            </SvgText>
          </G>
        )
      })}
      {labels &&
        stringNames.map((name, i) => (
          <SvgText fontFamily={font.semibold} key={i} x={x(i)} y={130} textAnchor="middle" fontSize={9.5} fontWeight="500" fill={color.ink2}>
            {name}
          </SvgText>
        ))}
    </Svg>
  )
}
