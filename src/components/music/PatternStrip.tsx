import { Text, View } from 'react-native'
import { color, font } from '@/theme'

/**
 * A strumming pattern, one slot per eighth note: D down, U up, - rest, with
 * the count underneath. On a keyboard it's a rhythm: big dot full chord, small dot lighter.
 */
export function PatternStrip({ pattern, active = -1, beatsPerBar, keyboard = false }: { pattern: string; active?: number; beatsPerBar?: number; keyboard?: boolean }) {
  const slots = pattern.split('')
  const beats = beatsPerBar ?? slots.length / 2
  const count = Array.from({ length: beats * 2 }, (_, i) => (i % 2 ? '&' : String(i / 2 + 1)))
  return (
    <View>
      <View style={{ flexDirection: 'row', gap: 4 }}>
        {slots.map((s, i) => (
          <View
            key={i}
            style={{
              flex: 1,
              height: 56,
              borderRadius: 10,
              borderWidth: 1,
              alignItems: 'center',
              justifyContent: 'center',
              borderColor: i === active ? color.spot : s === '-' ? 'rgba(255,255,255,0.06)' : color.line,
              backgroundColor: i === active ? color.spotTint : s === '-' ? 'transparent' : color.raised,
            }}
          >
            <Text style={{ fontFamily: font.display, fontSize: keyboard && s === 'U' ? 14 : 24, color: s === '-' ? 'rgba(167,159,177,0.4)' : color.ink }}>
              {keyboard ? (s === '-' ? '·' : '●') : s === 'D' ? '↓' : s === 'U' ? '↑' : '·'}
            </Text>
          </View>
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: 4, marginTop: 4 }}>
        {count.slice(0, slots.length).map((c, i) => (
          <Text key={i} style={{ flex: 1, textAlign: 'center', fontSize: 12, fontFamily: i % 2 ? font.regular : font.semibold, color: i % 2 ? color.ink2 : color.ink }}>
            {c}
          </Text>
        ))}
      </View>
    </View>
  )
}
