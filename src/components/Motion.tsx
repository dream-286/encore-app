import { useEffect, useMemo, useState } from 'react'
import { Dimensions, StyleSheet, View, type TextStyle, type StyleProp } from 'react-native'
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated'
import { color } from '@/theme'
import { T } from './ui'

/** A number that counts up to its value once, like the web app's stat tiles. */
export function CountUp({ value, delay = 0, style, v = 'num' }: { value: number; delay?: number; style?: StyleProp<TextStyle>; v?: 'num' | 'h2' }) {
  const reduce = useReducedMotion()
  const [shown, setShown] = useState(reduce ? value : 0)
  useEffect(() => {
    if (reduce || value === 0) {
      setShown(value)
      return
    }
    const duration = 700
    let raf = 0
    const t0 = Date.now() + delay * 1000
    const tick = () => {
      const k = Math.min(1, Math.max(0, (Date.now() - t0) / duration))
      setShown(Math.round(value * (1 - (1 - k) ** 3)))
      if (k < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [value, delay, reduce])
  return (
    <T v={v} style={style}>
      {shown}
    </T>
  )
}

const COLOURS = [color.spot, color.amber, color.gel, '#7BE0A0', '#B79CFF']

function Piece({ i }: { i: number }) {
  const { width, height } = Dimensions.get('window')
  const seed = useMemo(() => ({ x: Math.random() * width, drift: (Math.random() - 0.5) * 120, spin: (Math.random() - 0.5) * 720, delay: Math.random() * 300, dur: 1600 + Math.random() * 900, w: 6 + Math.random() * 6 }), [width])
  const p = useSharedValue(0)
  useEffect(() => {
    p.value = withDelay(seed.delay, withTiming(1, { duration: seed.dur, easing: Easing.in(Easing.quad) }))
  }, [p, seed])
  const style = useAnimatedStyle(() => ({
    opacity: 1 - p.value * 0.9,
    transform: [{ translateX: seed.x + seed.drift * p.value }, { translateY: -20 + p.value * height * 0.8 }, { rotate: `${seed.spin * p.value}deg` }],
  }))
  return <Animated.View style={[{ position: 'absolute', top: 0, left: 0, width: seed.w, height: seed.w * 1.6, borderRadius: 2, backgroundColor: COLOURS[i % COLOURS.length] }, style]} />
}

/** A short burst of stage confetti, for finishing a lesson. Skipped with reduce motion. */
export function Confetti({ count = 46 }: { count?: number }) {
  const reduce = useReducedMotion()
  if (reduce) return null
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {Array.from({ length: count }, (_, i) => (
        <Piece key={i} i={i} />
      ))}
    </View>
  )
}
