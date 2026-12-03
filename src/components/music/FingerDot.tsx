import { Text, View } from 'react-native'
import { color, fingerColor, font } from '@/theme'

/** A finger's number in its own colour; 0 draws an open-string ring. */
export function FingerDot({ finger, label, size = 26 }: { finger: number; label?: string; size?: number }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: finger ? fingerColor[finger] : 'transparent',
        borderWidth: finger ? 0 : 1.5,
        borderColor: color.ink,
      }}
    >
      <Text style={{ fontFamily: font.bold, fontSize: 12.5, color: finger ? color.stage : color.ink }}>{label ?? (finger || 'o')}</Text>
    </View>
  )
}
