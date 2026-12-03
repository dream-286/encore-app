/**
 * Pip: a half note with a quiet face. Appears only at key moments, small,
 * at most once per screen. Idles with a slow float; cheer bops a few times.
 */
import { useEffect } from 'react'
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated'
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg'
import { color } from '@/theme'

export type PipMood = 'hello' | 'cheer' | 'calm' | 'think'

const INK = color.pipInk

function Face({ mood }: { mood: PipMood }) {
  switch (mood) {
    case 'cheer':
      return (
        <G>
          <Path d="M27 86q4-5 8 0M42 82q4-5 8 0" fill="none" stroke={INK} strokeWidth={1.8} strokeLinecap="round" />
          <Path d="M33 92q7 9 13-1z" fill="#C58B7A" stroke={INK} strokeWidth={1.6} strokeLinejoin="round" />
        </G>
      )
    case 'calm':
      return (
        <G>
          <Path d="M27 87q4 3 8 0M42 83q4 3 8 0" fill="none" stroke={INK} strokeWidth={1.8} strokeLinecap="round" />
          <Path d="M36 94h7" stroke={INK} strokeWidth={1.8} strokeLinecap="round" />
        </G>
      )
    case 'think':
      return (
        <G>
          <Circle cx={31} cy={86} r={2.6} fill={INK} />
          <Circle cx={46} cy={82} r={2.6} fill={INK} />
          <Path d="M35 95h9" stroke={INK} strokeWidth={1.8} strokeLinecap="round" />
        </G>
      )
    default:
      return (
        <G>
          <Circle cx={31} cy={86} r={2.6} fill={INK} />
          <Circle cx={46} cy={82} r={2.6} fill={INK} />
          <Path d="M34 94q6 4 11-1" fill="none" stroke={INK} strokeWidth={1.8} strokeLinecap="round" />
        </G>
      )
  }
}

export function Pip({ mood = 'hello', size = 80, still }: { mood?: PipMood; size?: number; still?: boolean }) {
  const reduce = useReducedMotion()
  const y = useSharedValue(0)
  const rot = useSharedValue(0)

  useEffect(() => {
    if (still || reduce) return
    if (mood === 'cheer') {
      y.value = withRepeat(withSequence(withTiming(-8, { duration: 220, easing: Easing.out(Easing.quad) }), withTiming(0, { duration: 260, easing: Easing.bounce })), 4)
      rot.value = withRepeat(withSequence(withTiming(-6, { duration: 240 }), withTiming(4, { duration: 240 })), 4, true)
    } else {
      y.value = withRepeat(withTiming(-4, { duration: 1800, easing: Easing.inOut(Easing.sin) }), -1, true)
    }
  }, [mood, still, reduce, y, rot])

  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }, { rotate: `${rot.value}deg` }] }))

  return (
    <Animated.View style={[{ width: size, height: size * 1.2 }, style]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width="100%" height="100%" viewBox="0 0 100 120">
        <Ellipse cx={40} cy={112} rx={24} ry={3.5} fill={color.ink} opacity={0.08} />
        <Path d="M64 84V12" stroke={color.ink} strokeWidth={2.4} strokeLinecap="round" />
        {mood === 'cheer' && <Path d="M64 12c4 10 18 14 16 30" fill="none" stroke={color.ink} strokeWidth={2.4} strokeLinecap="round" />}
        <Ellipse cx={40} cy={88} rx={26} ry={18.5} transform="rotate(-20 40 88)" fill={color.pip} stroke={color.ink} strokeWidth={2.2} />
        <Ellipse cx={26} cy={93} rx={4.5} ry={2.6} fill="#E3A99A" opacity={0.8} />
        <Ellipse cx={54} cy={86} rx={4.5} ry={2.6} fill="#E3A99A" opacity={0.8} />
        <Face mood={mood} />
      </Svg>
    </Animated.View>
  )
}
