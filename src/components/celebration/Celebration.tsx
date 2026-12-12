/**
 * The streak and daily-goal celebration: a full-screen moment on the stage.
 *
 * A spotlight snaps on, the mascot springs into it, and the streak number
 * rolls over to its new value with a thump, a burst of sparks and a ring of
 * light. Then today lights up on the week strip and the copy rises in.
 * When only the daily goal was reached, a ring fills around the mascot instead.
 *
 * With reduce motion on, everything sits in its final state and only fades.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { AccessibilityInfo, BackHandler, Share, StyleSheet, Text, View, useWindowDimensions } from 'react-native'
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  interpolateColor,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Circle, Defs, Ellipse, LinearGradient, Path, Polygon, RadialGradient, Stop } from 'react-native-svg'
import { Icon } from '@/components/Icon'
import { Button, Row, T } from '@/components/ui'
import { cheerHaptic } from '@/lib/haptics'
import type { Celebration as CelebrationData } from '@/lib/progress/celebrate'
import { color, font } from '@/theme'
import { CelebrationMascot } from './CelebrationMascot'

/** Timeline, in ms from the moment the overlay opens. */
const AT = {
  beam: 120,
  mascot: 260,
  halo: 320,
  number: 480,
  roll: 1050,
  caption: 1250,
  week: 1380,
  today: 1720,
  chip: 1900,
  copy: 2050,
} as const

const SPARK_COLOURS = [color.amber, color.amber, color.spot, color.gel, color.ink, '#7BE0A0', '#B79CFF']
const ease = Easing.out(Easing.cubic)

const AnimatedCircle = Animated.createAnimatedComponent(Circle)

export function Celebration({ data, onDone }: { data: CelebrationData; onDone: () => void }) {
  const reduce = useReducedMotion()
  const insets = useSafeAreaInsets()
  const { width, height } = useWindowDimensions()
  // Smaller phones get a slightly smaller stage; nothing scrolls.
  const k = Math.max(0.78, Math.min(1, (height - insets.top - insets.bottom) / 780))
  const hero = Math.round(250 * k)
  const numberSize = Math.round(136 * k)

  const streakMode = data.streakExtended
  const leaving = useSharedValue(0)
  const shown = useSharedValue(reduce ? 1 : 0)
  const closing = useRef(false)

  const close = () => {
    if (closing.current) return
    closing.current = true
    leaving.value = withTiming(1, { duration: reduce ? 150 : 260, easing: Easing.in(Easing.quad) })
    setTimeout(onDone, reduce ? 150 : 260)
  }

  useEffect(() => {
    shown.value = withTiming(1, { duration: 280, easing: ease })
    cheerHaptic('open')
    AccessibilityInfo.announceForAccessibility(
      streakMode ? `${data.streak} day streak.${data.goalReached ? " Today's goal reached." : ''}` : `Today's goal reached: ${data.minutes} minutes.`,
    )
    const timers = [setTimeout(() => cheerHaptic('roll'), reduce ? 0 : AT.roll), setTimeout(() => cheerHaptic('done'), reduce ? 200 : AT.today)]
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      close()
      return true
    })
    return () => {
      timers.forEach(clearTimeout)
      back.remove()
    }
    // Runs once per celebration; the host remounts for the next one.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const backdrop = useAnimatedStyle(() => ({ opacity: shown.value * (1 - leaving.value) }))
  const stage = useAnimatedStyle(() => ({ transform: [{ scale: 1 - leaving.value * 0.04 }, { translateY: leaving.value * 16 }] }))

  const share = () => {
    const message = streakMode || data.streak > 1 ? `I've practised ${data.streak} ${data.streak === 1 ? 'day' : 'days'} in a row on Encore.` : `I practised ${data.minutes} minutes on Encore today.`
    void Share.share({ message }).catch(() => {})
  }

  return (
    <Animated.View style={[StyleSheet.absoluteFill, { zIndex: 50 }, backdrop]} accessibilityViewIsModal>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: color.stage, opacity: 0.97 }]} />
      <Spotlight width={width} height={height} heroY={insets.top + 40 + hero / 2} reduce={reduce} />
      {!reduce && <Embers width={width} height={height} />}

      <Animated.View style={[{ flex: 1, paddingTop: insets.top + 24, paddingBottom: insets.bottom + 20, paddingHorizontal: 24, alignItems: 'center' }, stage]}>
        <Animated.View entering={reduce ? undefined : FadeIn.delay(AT.beam).duration(400)}>
          <T v="label" style={{ letterSpacing: 2.4 }}>
            {streakMode ? 'Streak extended' : "Today's goal"}
          </T>
        </Animated.View>

        {/* Hero: halo, mascot, the ring of light and the sparks. */}
        <View style={{ width: hero, height: hero, marginTop: 8, alignItems: 'center', justifyContent: 'center' }}>
          {streakMode ? <Rays size={hero * 1.7} reduce={reduce} /> : <GoalRing size={hero * 0.92} reduce={reduce} />}
          <Glow size={hero * 1.2} reduce={reduce} />
          {!reduce && <Shockwave size={hero * 0.62} delay={AT.roll} />}
          {!reduce && <Shockwave size={hero * 0.62} delay={AT.roll + 140} faint />}
          <Mascot size={Math.round(124 * k)} reduce={reduce} />
          {!reduce && <Burst delay={AT.roll} reach={hero * 0.72} />}
        </View>

        {streakMode ? (
          <RollingNumber from={data.previous} to={data.streak} size={numberSize} reduce={reduce} />
        ) : (
          <CountTo value={data.minutes} size={numberSize} reduce={reduce} />
        )}

        <Animated.View entering={reduce ? undefined : FadeInDown.delay(AT.caption).duration(420)} style={{ marginTop: -6 * k }}>
          <Text style={[s.caption, { fontSize: Math.round(30 * k) }]}>{streakMode ? 'day streak' : 'minutes today'}</Text>
        </Animated.View>

        {streakMode && <Week days={data.week} reduce={reduce} />}

        {(streakMode ? data.goalReached : data.streak > 0) && (
          <Animated.View entering={reduce ? undefined : FadeInDown.delay(AT.chip).springify().damping(14)} style={[s.chip, streakMode ? s.chipAmber : s.chipSpot]}>
            <Icon name={streakMode ? 'check' : 'flame'} size={16} color={streakMode ? color.amber : color.spotSoft} strokeWidth={2} />
            <Text style={[s.chipText, { color: streakMode ? color.amber : color.spotSoft }]}>
              {streakMode ? `Daily goal reached · ${data.goal} min` : `${data.streak} day streak`}
            </Text>
          </Animated.View>
        )}

        <Animated.View entering={reduce ? undefined : FadeInDown.delay(AT.copy).duration(420)} style={{ marginTop: 14, maxWidth: 320 }}>
          <T v="muted" style={{ textAlign: 'center' }}>
            {streakMode
              ? data.streak === 1
                ? 'Day one. Come back tomorrow to make it two.'
                : `${data.streak} days in a row. Come back tomorrow to make it ${data.streak + 1}.`
              : "That's today's practice done. Anything more is a bonus."}
          </T>
        </Animated.View>

        <View style={{ flex: 1 }} />

        <Animated.View entering={reduce ? undefined : FadeInDown.delay(AT.copy + 120).duration(420)} style={{ alignSelf: 'stretch', gap: 10 }}>
          <Button kind="glow" label="Continue" onPress={close} />
          <Button kind="quiet" icon="share" label="Share" onPress={share} />
        </Animated.View>
      </Animated.View>
    </Animated.View>
  )
}

/** A pink beam that flickers on from the top and lands on the mascot, plus a warm floor glow. */
function Spotlight({ width, height, heroY, reduce }: { width: number; height: number; heroY: number; reduce: boolean }) {
  const on = useSharedValue(reduce ? 1 : 0)
  useEffect(() => {
    if (reduce) return
    on.value = withDelay(AT.beam, withSequence(withTiming(0.7, { duration: 70 }), withTiming(0.15, { duration: 90 }), withTiming(0.9, { duration: 80 }), withTiming(0.4, { duration: 60 }), withTiming(1, { duration: 260, easing: ease })))
  }, [on, reduce])
  const style = useAnimatedStyle(() => ({ opacity: on.value }))
  const cx = width / 2
  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, style]}>
      <Svg width={width} height={height}>
        <Defs>
          <LinearGradient id="beam" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={color.spot} stopOpacity={0.42} />
            <Stop offset="0.75" stopColor={color.spot} stopOpacity={0.1} />
            <Stop offset="1" stopColor={color.spot} stopOpacity={0} />
          </LinearGradient>
          <RadialGradient id="pool" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={color.amber} stopOpacity={0.28} />
            <Stop offset="1" stopColor={color.amber} stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="top" cx="50%" cy="0%" r="70%">
            <Stop offset="0" stopColor={color.spot} stopOpacity={0.35} />
            <Stop offset="1" stopColor={color.spot} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Ellipse cx={cx} cy={0} rx={width * 0.9} ry={heroY * 1.3} fill="url(#top)" />
        <Polygon points={`${cx - 26},0 ${cx + 26},0 ${cx + width * 0.42},${heroY + 150} ${cx - width * 0.42},${heroY + 150}`} fill="url(#beam)" />
        <Ellipse cx={cx} cy={heroY + 70} rx={width * 0.5} ry={110} fill="url(#pool)" />
      </Svg>
    </Animated.View>
  )
}

/** Slow-turning rays of amber light behind the mascot. */
function Rays({ size, reduce }: { size: number; reduce: boolean }) {
  const turn = useSharedValue(0)
  const grow = useSharedValue(reduce ? 1 : 0)
  useEffect(() => {
    if (reduce) return
    grow.value = withDelay(AT.halo, withTiming(1, { duration: 700, easing: Easing.out(Easing.back(1.4)) }))
    turn.value = withRepeat(withTiming(360, { duration: 24000, easing: Easing.linear }), -1)
  }, [grow, turn, reduce])
  const style = useAnimatedStyle(() => ({ opacity: grow.value, transform: [{ rotate: `${turn.value}deg` }, { scale: 0.5 + grow.value * 0.5 }] }))
  const rays = useMemo(() => {
    const n = 14
    const r = 50
    return Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2
      const w = (Math.PI / n) * 0.55
      const p = (t: number) => `${50 + Math.cos(t) * r},${50 + Math.sin(t) * r}`
      return `M50,50 L${p(a - w)} L${p(a + w)} Z`
    }).join(' ')
  }, [])
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', width: size, height: size }, style]}>
      <Svg width="100%" height="100%" viewBox="0 0 100 100">
        <Defs>
          <RadialGradient id="ray" cx="50%" cy="50%" r="50%">
            <Stop offset="0.2" stopColor={color.amber} stopOpacity={0.32} />
            <Stop offset="0.6" stopColor={color.amber} stopOpacity={0.08} />
            <Stop offset="1" stopColor={color.amber} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Path d={rays} fill="url(#ray)" />
      </Svg>
    </Animated.View>
  )
}

/** A soft amber disc that breathes behind the mascot. */
function Glow({ size, reduce }: { size: number; reduce: boolean }) {
  const v = useSharedValue(reduce ? 1 : 0)
  const breathe = useSharedValue(0)
  useEffect(() => {
    if (reduce) return
    v.value = withDelay(AT.halo, withTiming(1, { duration: 500, easing: ease }))
    breathe.value = withDelay(AT.roll, withRepeat(withTiming(1, { duration: 1400, easing: Easing.inOut(Easing.sin) }), -1, true))
  }, [v, breathe, reduce])
  const style = useAnimatedStyle(() => ({ opacity: v.value, transform: [{ scale: (0.6 + v.value * 0.4) * (1 + breathe.value * 0.06) }] }))
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', width: size, height: size }, style]}>
      <Svg width="100%" height="100%" viewBox="0 0 100 100">
        <Defs>
          <RadialGradient id="glow" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor="#FFD27A" stopOpacity={0.75} />
            <Stop offset="0.35" stopColor={color.amber} stopOpacity={0.35} />
            <Stop offset="1" stopColor={color.amber} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx={50} cy={50} r={50} fill="url(#glow)" />
      </Svg>
    </Animated.View>
  )
}

/** For the goal: a ring that fills around the mascot, landing as the sparks fly. */
function GoalRing({ size, reduce }: { size: number; reduce: boolean }) {
  const r = 46
  const c = 2 * Math.PI * r
  const p = useSharedValue(reduce ? 1 : 0)
  useEffect(() => {
    if (!reduce) p.value = withDelay(AT.number, withTiming(1, { duration: AT.roll - AT.number, easing: Easing.inOut(Easing.cubic) }))
  }, [p, reduce])
  const props = useAnimatedProps(() => ({ strokeDashoffset: c * (1 - p.value) }))
  return (
    <View pointerEvents="none" style={{ position: 'absolute', width: size, height: size }}>
      <Svg width="100%" height="100%" viewBox="0 0 100 100">
        <Circle cx={50} cy={50} r={r} stroke={color.line} strokeWidth={4} fill="none" />
        <AnimatedCircle cx={50} cy={50} r={r} stroke={color.amber} strokeWidth={4} strokeLinecap="round" fill="none" strokeDasharray={`${c} ${c}`} animatedProps={props} transform="rotate(-90 50 50)" />
      </Svg>
    </View>
  )
}

/** The mascot springs up into the light, then cheers on its own. */
function Mascot({ size, reduce }: { size: number; reduce: boolean }) {
  const v = useSharedValue(reduce ? 1 : 0)
  const punch = useSharedValue(1)
  useEffect(() => {
    if (reduce) return
    v.value = withDelay(AT.mascot, withSpring(1, { damping: 9, stiffness: 140 }))
    punch.value = withDelay(AT.roll, withSequence(withTiming(1.1, { duration: 110 }), withSpring(1, { damping: 6, stiffness: 180 })))
  }, [v, punch, reduce])
  const style = useAnimatedStyle(() => ({ opacity: Math.min(1, v.value * 2), transform: [{ translateY: (1 - v.value) * 60 }, { scale: (0.3 + v.value * 0.7) * punch.value }] }))
  return (
    <Animated.View style={[{ alignItems: 'center', justifyContent: 'center', marginTop: size * 0.08 }, style]}>
      <CelebrationMascot size={size} />
    </Animated.View>
  )
}

/** A ring of light leaving the mascot as the number rolls over. */
function Shockwave({ size, delay, faint }: { size: number; delay: number; faint?: boolean }) {
  const v = useSharedValue(0)
  useEffect(() => {
    v.value = withDelay(delay, withTiming(1, { duration: 820, easing: Easing.out(Easing.quad) }))
  }, [v, delay])
  const style = useAnimatedStyle(() => ({ opacity: v.value === 0 ? 0 : (1 - v.value) * (faint ? 0.45 : 0.85), transform: [{ scale: 0.7 + v.value * 1.6 }] }))
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', width: size, height: size, borderRadius: size / 2, borderWidth: faint ? 1.5 : 3, borderColor: faint ? color.spot : color.amber }, style]} />
}

/** Sparks that fly out from the mascot and drift down as they fade. */
function Burst({ delay, reach, count = 22 }: { delay: number; reach: number; count?: number }) {
  const seeds = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const a = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.4
        const d = reach * (0.65 + Math.random() * 0.45)
        return { dx: Math.cos(a) * d, dy: Math.sin(a) * d, size: 6 + Math.random() * 7, spin: (Math.random() - 0.5) * 540, star: i % 4 === 0, colour: SPARK_COLOURS[i % SPARK_COLOURS.length]!, dur: 700 + Math.random() * 450 }
      }),
    [count, reach],
  )
  return (
    <View pointerEvents="none" style={{ position: 'absolute', width: 0, height: 0, left: '50%', top: '50%' }}>
      {seeds.map((seed, i) => (
        <Spark key={i} seed={seed} delay={delay} />
      ))}
    </View>
  )
}

function Spark({ seed, delay }: { seed: { dx: number; dy: number; size: number; spin: number; star: boolean; colour: string; dur: number }; delay: number }) {
  const p = useSharedValue(0)
  useEffect(() => {
    p.value = withDelay(delay, withTiming(1, { duration: seed.dur, easing: Easing.out(Easing.cubic) }))
  }, [p, delay, seed.dur])
  const style = useAnimatedStyle(() => {
    const t = p.value
    return {
      opacity: t === 0 ? 0 : t < 0.6 ? 1 : 1 - (t - 0.6) / 0.4,
      transform: [{ translateX: seed.dx * t - seed.size / 2 }, { translateY: seed.dy * t + 40 * t * t - seed.size / 2 }, { rotate: `${seed.spin * t}deg` }, { scale: 1.2 - t * 0.6 }],
    }
  })
  return (
    <Animated.View style={[{ position: 'absolute', width: seed.size, height: seed.size }, style]}>
      {seed.star ? (
        <Svg width="100%" height="100%" viewBox="0 0 20 20">
          <Path d="M10 0C11 7 13 9 20 10C13 11 11 13 10 20C9 13 7 11 0 10C7 9 9 7 10 0Z" fill={seed.colour} />
        </Svg>
      ) : (
        <View style={{ flex: 1, margin: seed.size * 0.18, backgroundColor: seed.colour, borderRadius: 1.5, transform: [{ rotate: '45deg' }] }} />
      )}
    </Animated.View>
  )
}

/** Tiny motes of light drifting up the stage, for atmosphere. */
function Embers({ width, height, count = 16 }: { width: number; height: number; count?: number }) {
  const seeds = useMemo(() => Array.from({ length: count }, () => ({ x: Math.random() * width, size: 2 + Math.random() * 3, dur: 3600 + Math.random() * 3000, delay: Math.random() * 2400, sway: (Math.random() - 0.5) * 40, warm: Math.random() > 0.35 })), [count, width])
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {seeds.map((seed, i) => (
        <Ember key={i} seed={seed} height={height} />
      ))}
    </View>
  )
}

function Ember({ seed, height }: { seed: { x: number; size: number; dur: number; delay: number; sway: number; warm: boolean }; height: number }) {
  const p = useSharedValue(0)
  useEffect(() => {
    p.value = withDelay(seed.delay, withRepeat(withTiming(1, { duration: seed.dur, easing: Easing.linear }), -1))
  }, [p, seed])
  const style = useAnimatedStyle(() => ({
    opacity: p.value === 0 ? 0 : Math.sin(p.value * Math.PI) * 0.7,
    transform: [{ translateX: seed.x + Math.sin(p.value * Math.PI * 2) * seed.sway }, { translateY: height * (1 - p.value * 0.75) }],
  }))
  return <Animated.View style={[{ position: 'absolute', top: 0, left: 0, width: seed.size, height: seed.size, borderRadius: seed.size, backgroundColor: seed.warm ? color.amber : color.spotSoft }, style]} />
}

/** The streak number: shows yesterday's count, then each changed digit rolls up to today's. */
function RollingNumber({ from, to, size, reduce }: { from: number; to: number; size: number; reduce: boolean }) {
  const line = Math.round(size * 1.18)
  const heat = useSharedValue(reduce ? 1 : 0)
  const punch = useSharedValue(1)
  useEffect(() => {
    if (reduce) return
    heat.value = withDelay(AT.roll, withTiming(1, { duration: 380, easing: ease }))
    punch.value = withDelay(AT.roll + 60, withSequence(withTiming(1.14, { duration: 130, easing: ease }), withSpring(1, { damping: 7, stiffness: 160 })))
  }, [heat, punch, reduce])
  const textStyle = useAnimatedStyle(() => ({ color: interpolateColor(heat.value, [0, 1], [color.ink2, '#FFC96B']) }))
  const wrap = useAnimatedStyle(() => ({ transform: [{ scale: punch.value }] }))

  const a = String(from)
  const b = String(to)
  const len = Math.max(a.length, b.length)
  const pa = a.padStart(len, ' ')
  const pb = b.padStart(len, ' ')
  const changed = [...pb].map((d, i) => d !== pa[i])
  const order = changed.map((c, i) => (c ? changed.slice(i + 1).filter(Boolean).length : 0)) // rightmost first

  return (
    <Animated.View entering={reduce ? undefined : FadeIn.delay(AT.number).duration(300)} style={[{ alignItems: 'center', justifyContent: 'center' }, wrap]} accessible accessibilityLabel={`${to}`}>
      <Row gap={0}>
        {[...pb].map((d, i) => (
          <Digit key={i} from={pa[i]!} to={d} line={line} size={size} delay={AT.roll + order[i]! * 70} reduce={reduce} textStyle={textStyle} />
        ))}
      </Row>
    </Animated.View>
  )
}

function Digit({ from, to, line, size, delay, reduce, textStyle }: { from: string; to: string; line: number; size: number; delay: number; reduce: boolean; textStyle: ReturnType<typeof useAnimatedStyle> }) {
  const y = useSharedValue(reduce || from === to ? -line : 0)
  useEffect(() => {
    if (reduce || from === to) return
    y.value = withDelay(delay, withSpring(-line, { damping: 12, stiffness: 150, mass: 0.9 }))
  }, [y, from, to, line, delay, reduce])
  const column = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }))
  const glyph = [s.number, { fontSize: size, lineHeight: line, height: line }]
  return (
    <View style={{ height: line, overflow: 'hidden' }}>
      <Animated.View style={column}>
        <Animated.Text style={[glyph, textStyle]}>{from === ' ' ? '' : from}</Animated.Text>
        <Animated.Text style={[glyph, textStyle]}>{to}</Animated.Text>
      </Animated.View>
    </View>
  )
}

/** For the goal: minutes count up as the ring fills. */
function CountTo({ value, size, reduce }: { value: number; size: number; reduce: boolean }) {
  const [shown, setShown] = useState(reduce ? value : 0)
  useEffect(() => {
    if (reduce) return
    let raf = 0
    const t0 = Date.now() + AT.number
    const tick = () => {
      const t = Math.min(1, Math.max(0, (Date.now() - t0) / (AT.roll - AT.number)))
      setShown(Math.round(value * (1 - (1 - t) ** 3)))
      if (t < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [value, reduce])
  return (
    <Animated.View entering={reduce ? undefined : FadeIn.delay(AT.number).duration(300)} accessible accessibilityLabel={`${value}`}>
      <Text style={[s.number, { fontSize: size, lineHeight: Math.round(size * 1.18), color: '#FFC96B' }]}>{shown}</Text>
    </Animated.View>
  )
}

/** This week, with today lighting up a moment after the number lands. */
function Week({ days, reduce }: { days: CelebrationData['week']; reduce: boolean }) {
  return (
    <Row gap={10} style={{ marginTop: 18 }}>
      {days.map((d, i) => (
        <Animated.View key={i} entering={reduce ? undefined : FadeInDown.delay(AT.week + i * 40).duration(360)} style={{ alignItems: 'center', gap: 6 }}>
          <Text style={[s.day, d.isToday && { color: color.ink }]}>{d.label}</Text>
          {d.isToday ? <TodayDot reduce={reduce} /> : <Dot done={d.done} rest={d.rest} />}
        </Animated.View>
      ))}
    </Row>
  )
}

const DOT = 28

function Dot({ done, rest }: { done: boolean; rest: boolean }) {
  return (
    <View style={[s.dot, done ? { backgroundColor: 'rgba(255,177,61,0.75)', borderWidth: 0 } : rest ? { borderColor: 'rgba(76,201,240,0.6)', backgroundColor: color.gelTint } : null]}>
      {done && <Icon name="check" size={13} color={color.stage} strokeWidth={2.4} />}
    </View>
  )
}

function TodayDot({ reduce }: { reduce: boolean }) {
  const fill = useSharedValue(reduce ? 1 : 0)
  const ping = useSharedValue(0)
  useEffect(() => {
    if (reduce) return
    fill.value = withDelay(AT.today, withSpring(1, { damping: 8, stiffness: 180 }))
    ping.value = withDelay(AT.today, withTiming(1, { duration: 700, easing: Easing.out(Easing.quad) }))
  }, [fill, ping, reduce])
  const inner = useAnimatedStyle(() => ({ transform: [{ scale: fill.value }] }))
  const ring = useAnimatedStyle(() => ({ opacity: ping.value === 0 ? 0 : 1 - ping.value, transform: [{ scale: 1 + ping.value * 1.2 }] }))
  return (
    <View style={{ width: DOT, height: DOT, alignItems: 'center', justifyContent: 'center' }}>
      <View style={[s.dot, { position: 'absolute', borderColor: color.spot, borderWidth: 2 }]} />
      <Animated.View style={[s.dot, { position: 'absolute', borderColor: color.amber, borderWidth: 2 }, ring]} />
      <Animated.View style={[s.dot, { position: 'absolute', backgroundColor: color.amber, borderWidth: 0, shadowColor: color.amber, shadowOpacity: 0.9, shadowRadius: 10, shadowOffset: { width: 0, height: 0 }, elevation: 6 }, inner]}>
        <Icon name="check" size={14} color={color.stage} strokeWidth={2.6} />
      </Animated.View>
    </View>
  )
}

const s = StyleSheet.create({
  number: { fontFamily: font.display, textAlign: 'center', includeFontPadding: false, textShadowColor: 'rgba(255,177,61,0.55)', textShadowRadius: 18, textShadowOffset: { width: 0, height: 0 } },
  caption: { fontFamily: font.display, color: color.ink, textTransform: 'uppercase', letterSpacing: 1.5, textAlign: 'center' },
  day: { fontFamily: font.medium, fontSize: 12, color: color.ink2 },
  dot: { width: DOT, height: DOT, borderRadius: DOT / 2, borderWidth: 1.5, borderColor: color.line, alignItems: 'center', justifyContent: 'center' },
  chip: { marginTop: 16, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, minHeight: 34, borderRadius: 999, borderWidth: 1 },
  chipAmber: { backgroundColor: color.amberTint, borderColor: 'rgba(255,177,61,0.3)' },
  chipSpot: { backgroundColor: color.spotTint, borderColor: 'rgba(255,61,127,0.3)' },
  chipText: { fontFamily: font.semibold, fontSize: 14 },
})

