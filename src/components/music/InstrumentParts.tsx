import Svg, { Circle, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg'
import type { InstrumentId } from '@/data/types'
import { color, font } from '@/theme'

/** A labelled line drawing of the learner's instrument, for the very first lesson. */
export function InstrumentParts({ instrument = 'ukulele' }: { instrument?: InstrumentId }) {
  if (instrument === 'piano') return <PianoParts />
  const guitar = instrument === 'guitar'
  const pegs = guitar ? [48, 66, 84] : [52, 76]
  const strings = guitar ? [97, 103, 109, 115, 121, 127].map((y) => y - 2) : [99, 106, 114, 121]
  const name = guitar ? 'guitar' : 'ukulele'
  const label = (x: number, y: number, lx: number, ly: number, text: string, anchor: 'start' | 'middle' | 'end' = 'middle') => (
    <G key={text}>
      <Line x1={x} y1={y} x2={lx} y2={ly + (ly < y ? 6 : -12)} stroke={color.amber} strokeWidth="1" />
      <Circle cx={x} cy={y} r="2.5" fill={color.amber} />
      <SvgText fontFamily={font.semibold} x={lx} y={ly} textAnchor={anchor} fontSize="12.5" fontWeight="600" fill={color.ink}>
        {text}
      </SvgText>
    </G>
  )
  return (
    <Svg width="100%" style={{ aspectRatio: 640/220 }} viewBox="0 0 640 220">
      <G fill="none" stroke={color.ink} strokeWidth="1.6" strokeLinejoin="round">
        {/* headstock */}
        <Path d="M40 92 L96 84 L96 136 L40 128 Z" />
        {/* pegs */}
        {pegs.map((x) => (
          <G key={x}>
            <Path d={`M${x} 86 v-14`} />
            <Circle cx={x} cy={67} r="6" />
            <Path d={`M${x} 134 v14`} />
            <Circle cx={x} cy={153} r="6" />
          </G>
        ))}
        {/* neck */}
        <Path d="M96 92 H330 M96 128 H330" />
        {/* body */}
        <Path d="M330 92 C350 40 420 38 450 70 C470 88 490 88 505 70 C540 30 615 50 615 110 C615 170 540 190 505 150 C490 132 470 132 450 150 C420 182 350 180 330 128 Z" />
        <Circle cx="470" cy="110" r="22" />
        <Rect x="560" y="98" width="16" height="24" rx="3" />
      </G>
      {/* nut and frets */}
      <Rect x="95" y="91" width="4" height="38" fill={color.ink} />
      {[128, 158, 186, 212, 236, 258, 278, 296, 312].map((x) => (
        <Line key={x} x1={x} x2={x} y1="92" y2="128" stroke={color.ink} strokeOpacity=".4" />
      ))}
      {[200, 258].map((x) => (
        <Circle key={x} cx={x - 14} cy="110" r="2.5" fill={color.ink} fillOpacity=".3" />
      ))}
      {/* strings */}
      {strings.map((y) => (
        <Line key={y} x1="64" x2="568" y1={y} y2={y} stroke={color.ink2} strokeWidth=".9" />
      ))}
      {label(64, 96, 30, 30, 'Headstock', 'start')}
      {label(52, 160, 52, 212, 'Tuning pegs')}
      {label(97, 128, 128, 182, 'Nut')}
      {label(212, 92, 212, 28, 'Frets')}
      {label(296, 128, 296, 190, 'Neck')}
      {label(470, 132, 400, 212, 'Sound hole')}
      {label(568, 122, 590, 212, 'Bridge')}
      {label(540, 70, 560, 24, 'Body')}
      {label(380, 106, 380, 28, 'Strings')}
    </Svg>
  )
}

function PianoParts() {
  const label = (x: number, y: number, lx: number, ly: number, text: string, anchor: 'start' | 'middle' | 'end' = 'middle') => (
    <G key={text}>
      <Line x1={x} y1={y} x2={lx} y2={ly + (ly < y ? 6 : -12)} stroke={color.amber} strokeWidth="1" />
      <Circle cx={x} cy={y} r="2.5" fill={color.amber} />
      <SvgText fontFamily={font.semibold} x={lx} y={ly} textAnchor={anchor} fontSize="12.5" fontWeight="600" fill={color.ink}>
        {text}
      </SvgText>
    </G>
  )
  // Three octaves from C3, with middle C (C4) in the middle octave.
  const left = 110
  const ww = 20
  const whites = 21
  const blackAfter = [0, 1, 3, 4, 5]
  return (
    <Svg width="100%" style={{ aspectRatio: 640/250 }} viewBox="0 0 640 250">
      <G fill="none" stroke={color.ink} strokeWidth="1.6" strokeLinejoin="round">
        {/* case and lid */}
        <Path d="M90 40 H550 V112 H90 Z" />
        <Path d="M84 40 H556" strokeWidth="3" />
        {/* music stand */}
        <Path d="M220 52 H420 L410 92 H230 Z" />
        {/* legs and pedals */}
        <Path d="M100 168 V214 M540 168 V214 M100 214 H540" />
        <Path d="M290 214 v14 h14 M320 214 v14 h14 M350 214 v14 h14" />
      </G>
      {/* keys */}
      {Array.from({ length: whites }, (_, i) => (
        <Rect key={i} x={left + i * ww} y="112" width={ww} height="56" fill={i === 7 ? color.amber : color.ink} stroke={color.stage} />
      ))}
      {Array.from({ length: 3 }, (_, o) =>
        blackAfter.map((w) => <Rect key={`${o}-${w}`} x={left + (o * 7 + w + 1) * ww - 6} y="112" width="12" height="34" rx="1.5" fill={color.stage} />),
      )}
      {label(left + 7 * ww + ww / 2, 160, 200, 244, 'Middle C', 'end')}
      {label(left + 12 * ww + ww / 2, 160, 430, 244, 'White keys', 'start')}
      {label(left + 20 * ww, 124, 636, 150, 'Black keys', 'end')}
      {label(320, 60, 320, 22, 'Music stand')}
      {label(540, 42, 600, 22, 'Lid', 'end')}
      {label(327, 226, 470, 214, 'Pedals', 'start')}
    </Svg>
  )
}
