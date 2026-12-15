import { router, useLocalSearchParams } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, useWindowDimensions, View } from 'react-native'
import Animated, { Easing, FadeInDown, FadeInLeft, FadeInRight, useAnimatedStyle, useSharedValue, withTiming, ZoomIn } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Icon } from '@/components/Icon'
import { InstrumentArt } from '@/components/InstrumentArt'
import { Pip } from '@/components/Pip'
import { ReminderSetting } from '@/components/settings/ReminderSetting'
import { StringButtons } from '@/components/music/Figure'
import { Keyboard } from '@/components/music/Keyboard'
import { Button, Card, Chip, Row, T, Tag } from '@/components/ui'
import { curricula, getInstrument, instruments, type InstrumentId } from '@/data'
import { useAccount } from '@/lib/account/AccountProvider'
import { accountsEnabled } from '@/lib/account/config'
import { emptyInstrumentProgress, nextLesson, useProgress, type DailyMinutes, type StartingLevel } from '@/lib/progress'
import { color, font, space } from '@/theme'

const STEPS = 5

const LEVELS: Array<{ id: StartingLevel; title: string; detail: string }> = [
  { id: 'new', title: "I've never played", detail: 'Start from the very beginning: sitting, holding and finding your way around.' },
  { id: 'some', title: 'I know a few chords or notes', detail: 'Skip the basics and start at chords. Level 1 stays open as a refresher.' },
  { id: 'songs', title: 'I can play some songs', detail: 'Jump ahead to rhythm, songs and theory.' },
]

const MINUTES: DailyMinutes[] = [5, 10, 15, 20]

/** One segment of the step bar; fills from the left as you reach it. */
function Segment({ on }: { on: boolean }) {
  const p = useSharedValue(on ? 1 : 0)
  useEffect(() => {
    p.value = withTiming(on ? 1 : 0, { duration: 340, easing: Easing.out(Easing.cubic) })
  }, [on, p])
  const fill = useAnimatedStyle(() => ({ width: `${p.value * 100}%` }))
  return (
    <View style={{ flex: 1, height: 3, borderRadius: 2, backgroundColor: color.line, overflow: 'hidden' }}>
      <Animated.View style={[{ height: 3, borderRadius: 2, backgroundColor: color.spot }, fill]} />
    </View>
  )
}

/** Staggered rise for the pieces of a step, so each screen arrives in order. */
const rise = (i: number) => FadeInDown.delay(90 + i * 70).duration(380).easing(Easing.out(Easing.cubic))

function firstWeek(level: StartingLevel, minutes: DailyMinutes) {
  const what = level === 'new' ? '4 lessons, from the very first notes' : level === 'some' ? '3 chord lessons and your first chord changes' : '2 rhythm lessons and a song'
  return `${what}, about ${minutes} minutes a day`
}

/**
 * Onboarding in five short steps: welcome, instrument, current level, goals,
 * and daily time with a quick tune-up. Opening it with ?step=N edits the plan.
 */
export default function Welcome() {
  const { profile, state, updateProfile } = useProgress()
  const params = useLocalSearchParams<{ step?: string }>()
  const insets = useSafeAreaInsets()
  const { width } = useWindowDimensions()
  const editing = profile.onboarded
  const [step, setStep] = useState(() => Math.min(STEPS - 1, Math.max(0, Number(params.step) || 0)))
  const [dir, setDir] = useState<1 | -1>(1)
  const account = useAccount()
  const [name, setName] = useState(() => profile.name || account.firstName || '')
  const [picked, setPicked] = useState<InstrumentId>(profile.instrument)
  const [level, setLevel] = useState<StartingLevel>(profile.startingLevel)
  const [goals, setGoals] = useState<string[]>(profile.goals)
  const [minutes, setMinutes] = useState<DailyMinutes>(profile.dailyMinutes)
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null)
  const instrument = getInstrument(picked)
  const offerAccount = !editing && accountsEnabled && account.status !== 'signed-in'

  const go = (next: number) => {
    setDir(next > step ? 1 : -1)
    setStep(next)
    scroll.current?.scrollTo({ y: 0, animated: false })
  }

  const finish = () => {
    updateProfile({ name: name.trim(), instrument: picked, startingLevel: level, goals, dailyMinutes: minutes, onboarded: true })
    if (editing) {
      router.back()
      return
    }
    const curriculum = curricula[picked]
    const first = curriculum ? nextLesson(curriculum, state.byInstrument[picked] ?? emptyInstrumentProgress(), level) : null
    router.replace('/today')
    if (first) router.push(`/lesson/${first.lesson.id}`)
  }

  let body
  if (step === 0) {
    body = (
      <>
        <Animated.View entering={editing ? undefined : ZoomIn.springify().damping(11).stiffness(140)} style={{ marginTop: 8, alignSelf: 'flex-start' }}>
          <Pip size={72} />
        </Animated.View>
        <Animated.View entering={rise(0)}>
          <T v="h1" style={{ marginTop: 14, fontSize: 48, lineHeight: 50 }}>
            Learn an instrument, properly
          </T>
        </Animated.View>
        <Animated.View entering={rise(1)}>
          <T v="lead" style={{ marginTop: 14 }}>
            Short lessons, real practice on your own instrument, and the music theory behind it. I'm Pip, and I'll check in now and then.
          </T>
        </Animated.View>
        {offerAccount && (
          <Animated.View entering={rise(2)}>
            <Card style={{ marginTop: 26 }}>
              <T v="h3">Save your progress</T>
              <T v="muted" style={{ marginTop: 6 }}>
                Sign in with Google or your email to keep your progress safe and pick up on any device, including the Encore website. New here? The same button makes your account.
              </T>
              <Button icon="signin" label="Sign in or create an account" style={{ marginTop: 14 }} onPress={() => router.push('/account')} />
            </Card>
            <T v="muted" style={{ marginTop: 22 }}>
              Or carry on without an account. You can sign up any time from your profile.
            </T>
          </Animated.View>
        )}
        {!editing && !accountsEnabled && (
          <Row gap={10} style={{ marginTop: 24, alignItems: 'flex-start' }}>
            <Icon name="cloud" size={18} color={color.ink2} />
            <T v="small" style={{ flex: 1 }}>
              Sign-in isn't set up in this build yet, so progress is saved on this phone.
            </T>
          </Row>
        )}
        <Animated.View entering={rise(3)}>
          <T v="label" style={{ marginTop: 26 }}>
            What should Pip call you?
          </T>
          <TextInput
            accessibilityLabel="Your first name"
            value={name}
            onChangeText={setName}
            autoComplete="given-name"
            placeholder="Your first name"
            placeholderTextColor={color.ink2}
            maxLength={40}
            returnKeyType="done"
            style={{ marginTop: 8, minHeight: 52, borderRadius: 12, borderWidth: 1, borderColor: color.line, backgroundColor: color.raised, paddingHorizontal: 16, fontSize: 17, color: color.ink, fontFamily: font.regular }}
          />
        </Animated.View>
        <Row gap={24} style={{ marginTop: 36, paddingTop: 22, borderTopWidth: 1, borderTopColor: color.line, opacity: 0.75 }}>
          {instruments.map((i, k) => (
            <Animated.View key={i.id} entering={ZoomIn.delay(420 + k * 90).springify().damping(12)}>
              <InstrumentArt id={i.id} size={46} stroke={color.ink2} />
            </Animated.View>
          ))}
        </Row>
        <T v="small" style={{ marginTop: 8 }}>
          Ukulele, guitar and piano today. Drums are being written now.
        </T>
      </>
    )
  } else if (step === 1) {
    const cardW = (Math.min(width, 640) - space.gutter * 2 - 12) / 2
    body = (
      <>
        <T v="h1">What will you play?</T>
        <T v="lead" style={{ marginTop: 10 }}>
          Pick the instrument you have at home. Lessons, diagrams, tools and songs all adapt to it, and each instrument keeps its own progress.
        </T>
        <View style={{ marginTop: 20, flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
          {instruments.map((i, k) => {
            const on = picked === i.id
            return (
              <Animated.View key={i.id} entering={FadeInDown.delay(80 * k)}>
                <Pressable
                  accessibilityRole="radio"
                  accessibilityState={{ checked: on, disabled: !i.available }}
                  disabled={!i.available}
                  onPress={() => setPicked(i.id)}
                  style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.97 : 1 }], width: cardW, minHeight: 190, borderRadius: 18, padding: 16, gap: 6, borderWidth: on ? 1.5 : 1, borderStyle: i.available ? 'solid' : 'dashed', borderColor: on ? color.spot : color.line, backgroundColor: on ? 'rgba(255,61,127,0.06)' : i.available ? color.raised : 'transparent' })}
                >
                  <View style={{ flex: 1 }}>
                    <InstrumentArt id={i.id} size={58} stroke={i.available ? color.ink : color.ink2} />
                  </View>
                  <T v="display" style={{ fontSize: 22, lineHeight: 26 }}>
                    {i.name}
                  </T>
                  <T v="small" style={{ fontWeight: '600' }}>
                    {i.description}
                  </T>
                  {!i.available && <Tag label="Coming soon" />}
                </Pressable>
              </Animated.View>
            )
          })}
        </View>
      </>
    )
  } else if (step === 2) {
    body = (
      <>
        <T v="h1">How much have you played?</T>
        <T v="lead" style={{ marginTop: 10 }}>
          This sets where your path starts. You can change it later, and every level stays open.
        </T>
        <View style={{ marginTop: 20, gap: 10 }}>
          {LEVELS.map((l, k) => {
            const on = level === l.id
            return (
              <Animated.View key={l.id} entering={FadeInDown.delay(80 * k)}>
                <Pressable
                  accessibilityRole="radio"
                  accessibilityState={{ checked: on }}
                  onPress={() => setLevel(l.id)}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 76, borderRadius: 14, borderWidth: 1, paddingHorizontal: 16, paddingVertical: 12, borderColor: on ? color.spot : color.line, backgroundColor: on ? 'rgba(255,61,127,0.06)' : color.raised }}
                >
                  <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: on ? 7 : 2, borderColor: on ? color.spot : color.lineStrong }} />
                  <View style={{ flex: 1 }}>
                    <T style={{ fontWeight: '600' }}>{l.title}</T>
                    <T v="small">{l.detail}</T>
                  </View>
                </Pressable>
              </Animated.View>
            )
          })}
        </View>
      </>
    )
  } else if (step === 3) {
    body = (
      <>
        <T v="h1">What would you like to get out of it?</T>
        <T v="lead" style={{ marginTop: 10 }}>
          Choose as many as you like. Your path will highlight the levels that match, and Today's plan adds a little extra for them.
        </T>
        <View style={{ marginTop: 20, flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {(instrument.goals ?? []).map((g) => (
            <Chip key={g} label={g} selected={goals.includes(g)} onPress={() => setGoals((gs) => (gs.includes(g) ? gs.filter((x) => x !== g) : [...gs, g]))} />
          ))}
        </View>
      </>
    )
  } else {
    body = (
      <>
        <T v="h1">How much time most days?</T>
        <Row gap={0} style={{ marginTop: 20, borderRadius: 12, borderWidth: 1, borderColor: color.line, overflow: 'hidden' }}>
          {MINUTES.map((m, k) => (
            <Pressable
              key={m}
              accessibilityRole="radio"
              accessibilityState={{ checked: minutes === m }}
              onPress={() => setMinutes(m)}
              style={{ flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'center', borderLeftWidth: k ? 1 : 0, borderLeftColor: color.line, backgroundColor: minutes === m ? color.spot : color.raised }}
            >
              <Text style={{ fontFamily: font.semibold, fontSize: 15, color: minutes === m ? color.stage : color.ink }}>{m} min</Text>
            </Pressable>
          ))}
        </Row>
        <View style={{ marginTop: 18 }}>
          <ReminderSetting bordered={false} />
        </View>
        {instrument.tuning && (
          <View style={{ marginTop: 28, paddingTop: 20, borderTopWidth: 1, borderTopColor: color.line }}>
            <T v="h3">Quick tune-up</T>
            <T v="small" style={{ marginTop: 4, marginBottom: 12 }}>
              Tap a string to hear its target note. The full tuner in the Studio listens through your microphone.
            </T>
            <StringButtons instrument={picked} />
          </View>
        )}
        {instrument.family === 'keyboard' && (
          <View style={{ marginTop: 28, paddingTop: 20, borderTopWidth: 1, borderTopColor: color.line }}>
            <T v="h3">Find middle C</T>
            <T v="small" style={{ marginTop: 4, marginBottom: 12 }}>
              Look for the group of two black keys nearest the middle of your keyboard. The white key just to their left is middle C, where your first lessons start. Tap it to hear it.
            </T>
            <Keyboard from="F3" to="G4" names="white" marks={[{ key: 'C4', root: true }]} width={Math.min(width - space.gutter * 2, 420)} />
          </View>
        )}
        <Animated.View entering={rise(3)}>
          <Card style={{ marginTop: 26, flexDirection: 'row', alignItems: 'center', gap: 16 }}>
            <Pip mood="cheer" size={56} />
            <View style={{ flex: 1 }}>
              <T v="label">Your first week</T>
              <T v="h3" style={{ marginTop: 4 }}>
                {firstWeek(level, minutes)}
              </T>
            </View>
          </Card>
        </Animated.View>
      </>
    )
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: color.stage }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={{ paddingTop: insets.top + 10, paddingHorizontal: space.gutter }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <T v="display" style={{ fontSize: 24, lineHeight: 28, letterSpacing: 1 }}>
            ENCORE
          </T>
          {editing ? (
            <Pressable accessibilityRole="button" onPress={() => router.back()} hitSlop={12}>
              <T v="muted">Cancel</T>
            </Pressable>
          ) : (
            <Pressable
              accessibilityRole="button"
              hitSlop={12}
              onPress={() => {
                updateProfile({ name: name.trim(), onboarded: true })
                router.replace('/today')
              }}
            >
              <T v="muted">Skip for now</T>
            </Pressable>
          )}
        </Row>
        <Row gap={6} style={{ marginTop: 16 }}>
          {Array.from({ length: STEPS }, (_, i) => (
            <Segment key={i} on={i <= step} />
          ))}
        </Row>
      </View>
      <ScrollView ref={scroll} style={{ flex: 1 }} contentContainerStyle={{ padding: space.gutter, paddingTop: 26, paddingBottom: 30 }} keyboardShouldPersistTaps="handled">
        <Animated.View key={step} entering={(dir > 0 ? FadeInRight : FadeInLeft).duration(280).easing(Easing.out(Easing.cubic))}>
          {body}
        </Animated.View>
      </ScrollView>
      <Row style={{ justifyContent: 'space-between', paddingHorizontal: space.gutter, paddingTop: 14, paddingBottom: insets.bottom + 14, borderTopWidth: 1, borderTopColor: color.line }}>
        {step > 0 ? <Button kind="quiet" label="Back" onPress={() => go(step - 1)} /> : <View />}
        {step < STEPS - 1 ? (
          <Row>
            {editing && <Button kind="quiet" label="Save" onPress={finish} />}
            <Button label={step === 0 && !offerAccount ? 'Get started' : 'Continue'} onPress={() => go(step + 1)} />
          </Row>
        ) : (
          <Button kind="glow" label={editing ? 'Save my plan' : 'Start my first lesson'} onPress={finish} />
        )}
      </Row>
    </KeyboardAvoidingView>
  )
}
