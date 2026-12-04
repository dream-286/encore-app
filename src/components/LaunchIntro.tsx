/**
 * The first thing on screen after the native splash. It starts as an exact
 * copy of the splash (Pip, centred, 120 wide, on the stage colour) so the
 * hand-off can't be seen, then Pip hops, a spotlight warms up, the ENCORE
 * wordmark rises letter by letter and a little level meter fills, like the
 * Today screen's volume bars. It holds until the app beneath is ready, then
 * fades away. Tap to skip. With reduce motion on, it only fades.
 */
import * as SplashScreen from 'expo-splash-screen'
import { useEffect, useRef, useState } from 'react'
import { Image, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withTiming, type SharedValue } from 'react-native-reanimated'
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg'
import { introSeen, markIntroSeen, useAppReady } from '@/lib/launch'
import { color, font } from '@/theme'

/** Same image and width as the expo-splash-screen plugin in app.json. */
const SPLASH = require('../../assets/images/splash.png') as number
const PIP = 120

const WORD = 'ENCORE'.split('')
/** Symmetric level meter: amber at the edges, the spot pink at the peak. */
const BARS = [10, 15, 20, 26, 32, 38, 32, 26, 20, 15, 10]
const BAR_COLOURS = [color.amber, color.amber, color.amber, '#FF8A5C', '#FF6B6B', color.spot, '#FF6B6B', '#FF8A5C', color.amber, color.amber, color.amber]

/** Longest we'll ever hold the intro, in case something underneath never reports ready. */
const MAX_HOLD_MS = 6000
const EXIT_MS = 320

const out = Easing.out(Easing.cubic)

function Letter({ ch, delay, play }: { ch: string; delay: number; play: boolean }) {
  const p = useSharedValue(play ? 0 : 1)
  useEffect(() => {
    if (play) p.value = withDelay(delay, withTiming(1, { duration: 360, easing: Easing.out(Easing.back(1.6)) }))
  }, [play, delay, p])
  const style = useAnimatedStyle(() => ({ opacity: Math.min(1, p.value * 1.4), transform: [{ translateY: (1 - p.value) * 22 }] }))
  return <Animated.Text style={[s.letter, style]}>{ch}</Animated.Text>
}

function Bar({ h, c, delay, play }: { h: number; c: string; delay: number; play: boolean }) {
  const p = useSharedValue(play ? 0 : 1)
  useEffect(() => {
    if (!play) return
    p.value = withDelay(
      delay,
      withSequence(
        withTiming(1, { duration: 300, easing: out }),
        // A slow breath while we wait for the app, like the meter on Today.
        withRepeat(withTiming(0.72, { duration: 520, easing: Easing.inOut(Easing.sin) }), -1, true),
      ),
    )
  }, [play, delay, p])
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: (h * (1 - p.value)) / 2 }, { scaleY: Math.max(0.001, p.value) }] }))
  return <Animated.View style={[{ width: 6, height: h, borderRadius: 3, backgroundColor: c }, style]} />
}

export function LaunchIntro({ onDone }: { onDone: () => void }) {
  const reduce = useReducedMotion()
  const ready = useAppReady()
  const { width, height } = useWindowDimensions()
  const [full] = useState(() => !introSeen())
  const play = !reduce
  // Short cut on later launches: same beats, quicker.
  const k = full ? 1 : 0.6
  const minMs = reduce ? 400 : full ? 2100 : 1250
  const [minPassed, setMinPassed] = useState(false)
  const [forced, setForced] = useState(false)
  const leaving = useRef(false)

  const glow = useSharedValue(0)
  const hop = useSharedValue(0)
  const tilt = useSharedValue(0)
  const lift = useSharedValue(0)
  const tag = useSharedValue(0)
  const fade = useSharedValue(1)

  useEffect(() => {
    const t1 = setTimeout(() => setMinPassed(true), minMs)
    const t2 = setTimeout(() => setForced(true), MAX_HOLD_MS)
    if (play) {
      glow.value = withTiming(1, { duration: 700 * k, easing: out })
      hop.value = withDelay(
        120 * k,
        withSequence(withTiming(-22, { duration: 200, easing: Easing.out(Easing.quad) }), withTiming(0, { duration: 420, easing: Easing.bounce })),
      )
      tilt.value = withDelay(120 * k, withSequence(withTiming(-7, { duration: 200 }), withTiming(5, { duration: 220 }), withTiming(0, { duration: 260 })))
      lift.value = withDelay(380 * k, withTiming(1, { duration: 520, easing: out }))
      tag.value = withDelay(1150 * k, withTiming(1, { duration: 420, easing: out }))
    } else {
      glow.value = 1
      lift.value = 1
      tag.value = 1
    }
    return () => {
      clearTimeout(t1)
      clearTimeout(t2)
    }
  }, [play, k, minMs, glow, hop, tilt, lift, tag])

  const leave = () => {
    if (leaving.current) return
    leaving.current = true
    if (full) markIntroSeen()
    fade.value = withTiming(0, { duration: EXIT_MS, easing: Easing.in(Easing.quad) })
    setTimeout(onDone, EXIT_MS)
  }

  useEffect(() => {
    if ((ready && minPassed) || forced) leave()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, minPassed, forced])

  // How far the group rises so Pip, wordmark and meter end up centred together.
  const RISE = 70
  const cx = width / 2
  const cy = height / 2

  const overlay = useAnimatedStyle(() => ({ opacity: fade.value }))
  const stage = useAnimatedStyle(() => ({ transform: [{ scale: 1 + (1 - fade.value) * 0.06 }] }))
  const glowStyle = useAnimatedStyle(() => ({ opacity: glow.value, transform: [{ translateY: -lift.value * RISE }, { scale: 0.7 + glow.value * 0.3 }] }))
  const pipStyle = useAnimatedStyle(() => ({ transform: [{ translateY: hop.value - lift.value * RISE }, { rotate: `${tilt.value}deg` }] }))
  const below = useAnimatedStyle(() => ({ transform: [{ translateY: -lift.value * RISE }] }))
  const tagStyle = useAnimatedStyle(() => ({ opacity: tag.value, transform: [{ translateY: (1 - tag.value) * 8 - lift.value * RISE }] }))

  const glowR = Math.min(width, height) * 0.62

  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, s.root, overlay]}
      onLayout={() => void SplashScreen.hideAsync().catch(() => {})}
      accessibilityLabel="Encore is opening"
    >
      <Pressable style={StyleSheet.absoluteFill} onPress={() => ready && leave()} accessibilityRole="button" accessibilityHint="Skips the intro">
        <Animated.View style={[StyleSheet.absoluteFill, stage]}>
          <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: cx - glowR, top: cy - glowR + 10, width: glowR * 2, height: glowR * 2 }, glowStyle]}>
            <Svg width="100%" height="100%">
              <Defs>
                <RadialGradient id="spot" cx="50%" cy="50%" r="50%">
                  <Stop offset="0" stopColor={color.spot} stopOpacity={0.42} />
                  <Stop offset="0.45" stopColor={color.spot} stopOpacity={0.16} />
                  <Stop offset="1" stopColor={color.spot} stopOpacity={0} />
                </RadialGradient>
              </Defs>
              <Rect width="100%" height="100%" fill="url(#spot)" />
            </Svg>
          </Animated.View>

          <Animated.View style={[{ position: 'absolute', left: cx - PIP / 2, top: cy - PIP / 2, width: PIP, height: PIP }, pipStyle]}>
            <Image source={SPLASH} style={{ width: PIP, height: PIP }} />
          </Animated.View>

          <Animated.View style={[{ position: 'absolute', left: 0, right: 0, top: cy + PIP / 2 - 4, alignItems: 'center' }, below]}>
            <View style={s.word}>
              {WORD.map((ch, i) => (
                <Letter key={i} ch={ch} delay={(430 + i * 60) * k} play={play} />
              ))}
            </View>
            <View style={s.meter}>
              {BARS.map((h, i) => (
                <Bar key={i} h={h} c={BAR_COLOURS[i]} delay={(760 + Math.abs(i - 5) * 45) * k} play={play} />
              ))}
            </View>
          </Animated.View>

          {full && (
            <Animated.View style={[{ position: 'absolute', left: 0, right: 0, top: cy + PIP / 2 + 116, alignItems: 'center' }, tagStyle]}>
              <Text style={s.tag}>Learn an instrument, properly</Text>
            </Animated.View>
          )}
        </Animated.View>
      </Pressable>
    </Animated.View>
  )
}

const s = StyleSheet.create({
  root: { backgroundColor: color.stage, zIndex: 100, elevation: 100 },
  word: { flexDirection: 'row', gap: 3 },
  letter: { fontFamily: font.display, fontSize: 52, lineHeight: 60, color: color.ink, letterSpacing: 1 },
  meter: { flexDirection: 'row', alignItems: 'flex-end', gap: 5, height: 38, marginTop: 14 },
  tag: { fontFamily: font.medium, fontSize: 15, color: color.ink2, letterSpacing: 0.3 },
})
