import Svg, { Circle, G, Rect, Text as SvgText } from 'react-native-svg'
import { playNote } from '@/lib/audio'
import { midi, pitchClassName } from '@/lib/music/notes'
import { color, fingerColor, font } from '@/theme'
import { noteHaptic } from '@/lib/haptics'

export interface KeyMark {
  /** Scientific pitch, for example C4 (middle C) or F♯4. */
  key: string
  label?: string
  /** 1 thumb … 5 little; colours the key and draws the finger number. */
  finger?: number
  root?: boolean
}

const BLACK = new Set([1, 3, 6, 8, 10])
const isBlack = (m: number) => BLACK.has(((m % 12) + 12) % 12)

/**
 * Piano keys from `from` to `to` (both white keys), drawn the way you see them
 * sitting at the instrument. Marked keys are filled by finger colour, pink for
 * a root, amber otherwise. With `interactive`, every key is tap-to-hear.
 */
export function Keyboard({
  from = 'C4',
  to = 'B4',
  marks,
  names = 'marked',
  interactive = true,
  dots = false,
  width,
}: {
  from?: string
  to?: string
  marks: KeyMark[]
  names?: 'marked' | 'white' | 'none'
  interactive?: boolean
  dots?: boolean
  width: number
}) {
  const lo = midi(from)
  const hi = midi(to)
  const all = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i)
  const whites = all.filter((m) => !isBlack(m))
  const W = 14
  const H = 58
  const BW = 9
  const BH = 36
  const nameRow = names === 'none' ? 0 : 13
  const vw = whites.length * W + 2
  const vh = H + nameRow + 2
  const byMidi = new Map(marks.map((k) => [midi(k.key), k]))
  const whiteX = (m: number) => whites.indexOf(m) * W
  const blackX = (m: number) => whiteX(m - 1) + W - BW / 2
  const fill = (k: KeyMark | undefined, black: boolean) =>
    !k ? (black ? color.stage : color.ink) : k.root ? color.spot : k.finger ? fingerColor[k.finger]! : color.amber
  const press = (m: number) => (interactive ? () => void playNote(m) : undefined)
  const nameOf = (m: number) => pitchClassName(m % 12)

  const dot = (cx: number, cy: number, k: KeyMark) => (
    <G>
      <Circle cx={cx} cy={cy} r={4.6} fill={color.stage} fillOpacity={0.85} />
      <SvgText fontFamily={font.semibold} x={cx} y={cy + 2.4} textAnchor="middle" fontSize={6.6} fontWeight="700" fill={color.ink}>
        {String(k.finger)}
      </SvgText>
    </G>
  )

  return (
    <Svg width={width} height={(width * vh) / vw} viewBox={`-1 -1 ${vw} ${vh}`}>
      {whites.map((m) => {
        const k = byMidi.get(m)
        const x = whiteX(m)
        return (
          <G key={m} onPressIn={interactive ? noteHaptic : undefined} onPress={press(m)}>
            <Rect x={x} y={0} width={W} height={H} rx={1.6} fill={fill(k, false)} stroke={color.stage} strokeWidth={0.9} />
            {m === 60 && !k && <Circle cx={x + W / 2} cy={H - 6} r={1.6} fill={color.pipInk} fillOpacity={0.5} />}
            {k && dots && k.finger ? dot(x + W / 2, H - 9, k) : null}
            {k && !dots && k.label ? (
              <SvgText fontFamily={font.semibold} x={x + W / 2} y={H - 6} textAnchor="middle" fontSize={k.label.length > 2 ? 5.6 : 7} fontWeight="700" fill={color.pipInk}>
                {k.label}
              </SvgText>
            ) : null}
            {names !== 'none' && (names === 'white' || k) ? (
              <SvgText fontFamily={font.semibold} x={x + W / 2} y={H + 10} textAnchor="middle" fontSize={7.4} fontWeight={k ? '700' : '500'} fill={k ? color.ink : color.ink2}>
                {nameOf(m)}
              </SvgText>
            ) : null}
          </G>
        )
      })}
      {all.filter(isBlack).map((m) => {
        const k = byMidi.get(m)
        const x = blackX(m)
        return (
          <G key={m} onPressIn={interactive ? noteHaptic : undefined} onPress={press(m)}>
            <Rect x={x} y={0} width={BW} height={BH} rx={1.2} fill={fill(k, true)} stroke={color.stage} strokeWidth={0.9} />
            {k && dots && k.finger ? dot(x + BW / 2, BH - 8, k) : null}
            {k && !dots && (k.label || names === 'white') ? (
              <SvgText fontFamily={font.semibold} x={x + BW / 2} y={BH - 5} textAnchor="middle" fontSize={5} fontWeight="700" fill={color.pipInk}>
                {k.label ?? nameOf(m)}
              </SvgText>
            ) : null}
            {names === 'marked' && k ? (
              <SvgText fontFamily={font.semibold} x={x + BW / 2} y={H + 10} textAnchor="middle" fontSize={7.4} fontWeight="700" fill={color.ink}>
                {nameOf(m)}
              </SvgText>
            ) : null}
          </G>
        )
      })}
    </Svg>
  )
}

/** The window of keys a right-hand chord is drawn on: ten white keys, G3–B4 or C4–E5. */
export function chordWindow(keys: string[]): { from: string; to: string } {
  return Math.min(...keys.map(midi)) < 60 ? { from: 'G3', to: 'B4' } : { from: 'C4', to: 'E5' }
}
