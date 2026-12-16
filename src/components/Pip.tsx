/**
 * Pip: a note with a quiet face. Appears only at key moments, small,
 * at most once per screen. Idles with a slow float; cheer bops a few times.
 *
 * Pip always keeps its flag, so it reads as a music note at any size. The flag
 * bounces up when Pip is happy and droops when Pip is calm. Drawn the same way
 * as the web app's Pip and the widget's (src/widget/scene.ts).
 */
import { useEffect, useId } from 'react'
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated'
import Svg, { Circle, ClipPath, Defs, Ellipse, G, Path, RadialGradient, Stop } from 'react-native-svg'
import { color } from '@/theme'

export type PipMood = 'hello' | 'cheer' | 'calm' | 'think'

const INK = color.pipInk
const LINE = color.ink

const FLAG: Record<PipMood, string> = {
  hello: 'M64 12c4 10 17 13 15 28',
  think: 'M64 12c4 10 17 13 15 28',
  cheer: 'M64 12c4 10 18 14 16 30',
  calm: 'M64 12c6 5 11 10 8 22',
}

/** An eye with a catchlight, tipped to match the head. */
function Eye({ x, y, look = 0 }: { x: number; y: number; look?: number }) {
  return (
    <G>
      <Ellipse cx={x} cy={y} rx={2.5} ry={3.3} transform={`rotate(-20 ${x} ${y})`} fill={INK} />
      <Circle cx={x + 0.9 + look} cy={y - 1.3 - look} r={1} fill="#fff" />
    </G>
  )
}

const line = { fill: 'none', stroke: INK, strokeWidth: 1.9, strokeLinecap: 'round', strokeLinejoin: 'round' } as const

function Face({ mood }: { mood: PipMood }) {
  switch (mood) {
    case 'cheer':
      return (
        <G>
          <Path d="M27 86q4-5 8 0M42 82q4-5 8 0" {...line} />
          <Path d="M33 91.5L46 87.5Q47 96 40 97.5Q34 98.5 33 91.5Z" fill={INK} stroke={INK} strokeWidth={1.2} strokeLinejoin="round" />
          <Ellipse cx={40.5} cy={94.5} rx={3} ry={1.8} transform="rotate(-20 40.5 94.5)" fill="#F07A8A" />
        </G>
      )
    case 'calm':
      return (
        <G>
          <Path d="M27 87q4 3 8 0M42 83q4 3 8 0" {...line} />
          <Path d="M35.5 94.5q4 2 8-1" {...line} />
        </G>
      )
    case 'think':
      return (
        <G>
          <Eye x={31} y={86} look={0.7} />
          <Eye x={46} y={82} look={0.7} />
          <Path d="M41 72.5L48 72" {...line} strokeWidth={1.6} />
          <Path d="M35 95L43 92.5" {...line} strokeWidth={1.7} />
        </G>
      )
    default:
      return (
        <G>
          <Eye x={31} y={86} />
          <Eye x={46} y={82} />
          <Path d="M34 94q6 4.5 11-1" {...line} />
        </G>
      )
  }
}

export function Pip({ mood = 'hello', size = 80, still }: { mood?: PipMood; size?: number; still?: boolean }) {
  const id = `pip${useId().replace(/[^a-zA-Z0-9]/g, '')}`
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
        <Defs>
          <RadialGradient id={`${id}-head`} cx="32%" cy="28%" r="85%">
            <Stop offset="0" stopColor="#FFF7E4" />
            <Stop offset="0.55" stopColor={color.pip} />
            <Stop offset="1" stopColor="#D9B37A" />
          </RadialGradient>
          <RadialGradient id={`${id}-hand`} cx="35%" cy="30%" r="80%">
            <Stop offset="0" stopColor="#FFF7E4" />
            <Stop offset="1" stopColor="#E5C590" />
          </RadialGradient>
          <ClipPath id={`${id}-clip`}>
            <Ellipse cx={40} cy={88} rx={26} ry={18.5} transform="rotate(-20 40 88)" />
          </ClipPath>
        </Defs>
        <Ellipse cx={40} cy={112} rx={24} ry={3.5} fill="#000" opacity={0.3} />
        <Path d="M64 84V12" stroke={LINE} strokeWidth={2.6} strokeLinecap="round" />
        <Path d={FLAG[mood]} fill="none" stroke={LINE} strokeWidth={2.6} strokeLinecap="round" />
        <Ellipse cx={40} cy={88} rx={26} ry={18.5} transform="rotate(-20 40 88)" fill={`url(#${id}-head)`} />
        <G clipPath={`url(#${id}-clip)`}>
          <Ellipse cx={48} cy={104} rx={30} ry={10} transform="rotate(-20 48 104)" fill="#B88A50" opacity={0.25} />
        </G>
        <Ellipse cx={40} cy={88} rx={26} ry={18.5} transform="rotate(-20 40 88)" fill="none" stroke={LINE} strokeWidth={2.2} />
        <Ellipse cx={27} cy={78.5} rx={7.5} ry={3} transform="rotate(-24 27 78.5)" fill="#fff" opacity={0.75} />
        <Circle cx={36.5} cy={74.5} r={1.4} fill="#fff" opacity={0.75} />
        <Ellipse cx={25.5} cy={93} rx={4.6} ry={2.7} fill="#EE9E92" opacity={0.75} />
        <Ellipse cx={54.5} cy={85.5} rx={4.6} ry={2.7} fill="#EE9E92" opacity={0.75} />
        <Face mood={mood} />
        {mood === 'cheer' && (
          <Ellipse cx={61} cy={68} rx={4.6} ry={3.8} transform="rotate(10 61 68)" fill={`url(#${id}-hand)`} stroke={LINE} strokeWidth={1.5} />
        )}
      </Svg>
    </Animated.View>
  )
}
