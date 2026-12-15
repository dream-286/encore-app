import * as Haptics from 'expo-haptics'
import { router, useLocalSearchParams } from 'expo-router'
import { useCallback, useEffect, useRef, useState } from 'react'
import { BackHandler, Pressable, ScrollView, View } from 'react-native'
import Animated, { FadeIn, FadeInDown, SlideInDown, SlideOutDown, useAnimatedStyle, withSpring, ZoomIn } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Icon } from '@/components/Icon'
import { Confetti, CountUp } from '@/components/Motion'
import { Pip } from '@/components/Pip'
import { ChoiceStep, DrillStep, EarStep, IntroStep, LearnStep, PracticeStep, ReadStep, ShapeStep, WhyStep, playSound } from '@/components/lesson/steps'
import { Button, Row, T } from '@/components/ui'
import { badges, curricula, lessons, type Lesson as LessonData } from '@/data'
import { stopAllPulses } from '@/lib/audio'
import { holdCelebrations } from '@/lib/celebrations'
import { dailyQuests, dayKey, entriesOn, lessonAfter, locateLesson, recordActivity, recordMiss, useActivity, useProgress } from '@/lib/progress'
import { color, space } from '@/theme'

interface Feedback {
  ok: boolean
  title: string
  detail: string
}

function close(hasPath: boolean) {
  stopAllPulses()
  if (router.canGoBack()) router.back()
  else router.replace(hasPath ? '/path' : '/today')
}

/** Focus-mode lesson player: one step at a time, no lives, mistakes cost nothing. */
export default function LessonScreen() {
  const { id = '' } = useLocalSearchParams<{ id: string }>()
  const lesson = lessons[id]
  const insets = useSafeAreaInsets()
  if (!lesson) {
    return (
      <View style={{ flex: 1, backgroundColor: color.stage, padding: space.gutter, paddingTop: insets.top + 40, alignItems: 'center', gap: 12 }}>
        <Pip mood="think" />
        <T v="h2">We couldn't find that lesson</T>
        <T v="muted">It may have moved. Your path has everything that's ready.</T>
        <Button label="Go to your path" onPress={() => router.replace('/path')} />
      </View>
    )
  }
  return <Player key={lesson.id} lesson={lesson} />
}

function ProgressBar({ value }: { value: number }) {
  const style = useAnimatedStyle(() => ({ width: withSpring(`${value * 100}%`, { damping: 16, stiffness: 120 }) }))
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel="Lesson progress" accessibilityValue={{ min: 0, max: 100, now: Math.round(value * 100) }} style={{ flex: 1, height: 5, borderRadius: 3, backgroundColor: color.line, overflow: 'hidden' }}>
      <Animated.View style={[{ height: 5, borderRadius: 3, backgroundColor: color.spot }, style]} />
    </View>
  )
}

function Player({ lesson }: { lesson: LessonData }) {
  const { finishLesson } = useProgress()
  const insets = useSafeAreaInsets()
  const instrument = lesson.instrument
  const curriculum = curricula[instrument]
  const where = curriculum ? locateLesson(curriculum, lesson.id) : null
  const steps = lesson.steps
  const [index, setIndex] = useState(0)
  const [picked, setPicked] = useState<number | null>(null)
  const [mystery, setMystery] = useState<number | null>(null)
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const score = useRef({ right: 0, total: 0 })
  const startedAt = useRef(Date.now())
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null)
  const step = steps[index]!
  const counted = steps.filter((s) => s.kind !== 'intro' && s.kind !== 'complete').length
  const position = steps.slice(0, index + 1).filter((s) => s.kind !== 'intro' && s.kind !== 'complete').length
  const answered = feedback !== null

  const advance = useCallback(() => {
    stopAllPulses()
    setFeedback(null)
    setPicked(null)
    setMystery(null)
    setIndex((i) => Math.min(i + 1, steps.length - 1))
    scroll.current?.scrollTo({ y: 0, animated: false })
  }, [steps.length])

  // Android back button closes the lesson rather than leaving the app.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      close(Boolean(where))
      return true
    })
    return () => sub.remove()
  }, [where])

  const check = () => {
    if (picked === null) return
    score.current.total++
    let ok = false
    if (step.kind === 'choice') {
      ok = picked === step.answer
      setFeedback({ ok, title: ok ? 'Correct' : 'Not quite', detail: step.explain })
    } else if (step.kind === 'ear' && mystery !== null) {
      ok = picked === mystery
      setFeedback({ ok, title: ok ? 'Nice ear' : 'Close', detail: `That was ${step.options[mystery]!.label.replace(/^./, (c) => c.toLowerCase())}.` })
    }
    if (ok) score.current.right++
    // Missed questions come back in Today's review.
    else recordMiss({ kind: 'question', instrument, lessonId: lesson.id, step: index })
    void Haptics.notificationAsync(ok ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Warning).catch(() => {})
  }

  // Reaching the last step finishes the lesson: progress, minutes and badges.
  const finished = useRef(false)
  useEffect(() => {
    if (step.kind !== 'complete' || finished.current) return
    finished.current = true
    const minutes = Math.min(Math.max(1, Math.round((Date.now() - startedAt.current) / 60000)), lesson.minutes * 3)
    finishLesson(lesson.id, minutes)
    recordActivity({ instrument, kind: 'lesson', title: lesson.title, ref: lesson.id, minutes, score: { ...score.current } })
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {})
  }, [step.kind, finishLesson, instrument, lesson])

  useEffect(() => () => stopAllPulses(), [])

  const needsAnswer = step.kind === 'choice' || step.kind === 'ear'
  const primary = step.kind === 'intro' ? 'Begin' : needsAnswer ? 'Check' : step.kind === 'drill' ? 'I played it' : step.kind === 'practice' ? 'Done' : 'Continue'
  const meta = `${where ? `Level ${where.levelIndex + 1} · Lesson ${where.lessonIndex + 1} · ` : ''}about ${lesson.minutes} min`

  let body: React.ReactNode = null
  switch (step.kind) {
    case 'intro':
      body = <IntroStep step={step} meta={meta} />
      break
    case 'read':
      body = <ReadStep step={step} instrument={instrument} />
      break
    case 'shape':
      body = <ShapeStep step={step} instrument={instrument} />
      break
    case 'learn':
      body = <LearnStep step={step} instrument={instrument} />
      break
    case 'why':
      body = <WhyStep step={step} instrument={instrument} />
      break
    case 'choice':
      body = <ChoiceStep step={step} instrument={instrument} picked={picked} answered={answered} onPick={setPicked} />
      break
    case 'ear':
      body = (
        <EarStep
          step={step}
          instrument={instrument}
          mystery={mystery}
          picked={picked}
          answered={answered}
          onPick={setPicked}
          onPlay={() => {
            const m = mystery ?? Math.floor(Math.random() * step.options.length)
            setMystery(m)
            playSound(instrument, step.options[m]!)
          }}
        />
      )
      break
    case 'drill':
      body = <DrillStep step={step} instrument={instrument} onFinish={(minutes, heard) => recordActivity({ instrument, kind: 'drill', title: `${step.chords.join(' – ')} at ${step.bpm} BPM`, ref: lesson.id, minutes, ...(heard ? { score: { right: heard.heard, total: heard.total } } : {}) })} />
      break
    case 'practice':
      body = <PracticeStep step={step} instrument={instrument} />
      break
    case 'complete':
      body = <Complete lesson={lesson} score={score.current} message={step.message} />
      break
  }

  return (
    <View style={{ flex: 1, backgroundColor: color.stage }}>
      <Row gap={14} style={{ paddingTop: insets.top + 8, paddingHorizontal: space.gutter, paddingBottom: 10 }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Close lesson" hitSlop={10} onPress={() => close(Boolean(where))} style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.06)' }}>
          <Icon name="close" />
        </Pressable>
        <ProgressBar value={index / (steps.length - 1)} />
        <T v="small" style={{ minWidth: 44, textAlign: 'right' }}>
          {step.kind !== 'intro' && step.kind !== 'complete' ? `${position} of ${counted}` : ''}
        </T>
      </Row>

      <ScrollView ref={scroll} style={{ flex: 1 }} contentContainerStyle={{ padding: space.gutter, paddingBottom: 40 }}>
        <Animated.View key={index} entering={FadeInDown.duration(240)}>
          {body}
        </Animated.View>
      </ScrollView>

      {step.kind !== 'complete' && !feedback && (
        <Row style={{ justifyContent: 'space-between', paddingHorizontal: space.gutter, paddingTop: 14, paddingBottom: insets.bottom + 14, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.08)' }}>
          {step.kind === 'intro' ? <View /> : <Button kind="quiet" label="Skip" onPress={advance} />}
          <Button label={primary} disabled={needsAnswer && picked === null} onPress={needsAnswer ? check : advance} />
        </Row>
      )}

      {feedback && (
        <Animated.View
          entering={SlideInDown.duration(260)}
          exiting={SlideOutDown.duration(200)}
          accessibilityLiveRegion="polite"
          style={{ paddingHorizontal: space.gutter, paddingTop: 18, paddingBottom: insets.bottom + 18, borderTopWidth: 1, borderTopColor: feedback.ok ? 'rgba(255,177,61,0.4)' : 'rgba(76,201,240,0.4)', backgroundColor: feedback.ok ? '#2A1F12' : '#10232B', gap: 14 }}
        >
          <Row gap={12} style={{ alignItems: 'flex-start' }}>
            <Animated.View entering={ZoomIn.delay(120)}>
              <Icon name={feedback.ok ? 'check' : 'ear'} size={26} color={feedback.ok ? color.amber : color.gel} />
            </Animated.View>
            <View style={{ flex: 1 }}>
              <T v="display" style={{ fontSize: 24, lineHeight: 28, color: feedback.ok ? color.amber : color.gel }}>
                {feedback.title}
              </T>
              <T style={{ marginTop: 4 }}>{feedback.detail}</T>
            </View>
          </Row>
          <Button label="Continue" onPress={advance} />
        </Animated.View>
      )}
    </View>
  )
}

function Complete({ lesson, score, message }: { lesson: LessonData; score: { right: number; total: number }; message?: string }) {
  const { profile, progress, streak, minutesToday } = useProgress()
  const activity = useActivity()
  const curriculum = curricula[lesson.instrument]
  const where = curriculum ? locateLesson(curriculum, lesson.id) : null
  const next = curriculum ? lessonAfter(curriculum, lesson.id) : null
  const nextWhere = curriculum && next ? locateLesson(curriculum, next.id) : null
  const levelDone = where && where.level.lessons.every((l) => progress.completedLessons.includes(l.id))
  const badge = levelDone && where.level.badge ? badges.find((b) => b.id === where.level.badge) : null
  const quests = dailyQuests(minutesToday, profile.dailyMinutes, entriesOn(activity, lesson.instrument, dayKey(new Date())))
  const questsDone = quests.filter((q) => q.done >= q.target).length
  const pct = score.total ? Math.round((score.right / score.total) * 100) : null
  const newLevel = nextWhere && where && nextWhere.levelIndex !== where.levelIndex
  // This screen is its own big moment: the streak pops once the learner moves on.
  useEffect(() => holdCelebrations(), [])

  const Stat = ({ label, children, first }: { label: string; children: React.ReactNode; first?: boolean }) => (
    <View style={{ flex: 1, alignItems: 'center', paddingVertical: 14, borderLeftWidth: first ? 0 : 1, borderLeftColor: color.line }}>
      <T v="label">{label}</T>
      <Row gap={4} style={{ alignItems: 'baseline' }}>
        {children}
      </Row>
    </View>
  )

  return (
    <View style={{ alignItems: 'center', gap: 14, paddingTop: 16 }}>
      <Confetti />
      <Animated.View entering={ZoomIn.springify().damping(9)}>
        <Pip mood="cheer" size={110} />
      </Animated.View>
      <T v="h1" style={{ textAlign: 'center' }}>
        Lesson complete
      </T>
      <T v="muted" style={{ textAlign: 'center' }}>
        {badge ? `That was the last lesson of Level ${where!.levelIndex + 1}. You've earned the ${badge.name} badge.` : (message ?? `Nice work. “${lesson.title}” is done.`)}
      </T>
      <Animated.View entering={FadeIn.delay(350)} style={{ flexDirection: 'row', alignSelf: 'stretch', borderTopWidth: 1, borderBottomWidth: 1, borderColor: color.line, marginTop: 6 }}>
        <Stat label="Checks" first>
          {pct === null ? <T v="num">–</T> : <CountUp value={pct} delay={0.5} />}
          {pct !== null && <T v="num">%</T>}
        </Stat>
        <Stat label="Streak">
          <CountUp value={streak} delay={0.6} />
          <T v="small">{streak === 1 ? 'day' : 'days'}</T>
        </Stat>
        <Stat label="Quests">
          <CountUp value={questsDone} delay={0.7} />
          <T v="num">/ {quests.length}</T>
        </Stat>
      </Animated.View>
      <Animated.View entering={FadeInDown.delay(600)} style={{ alignSelf: 'stretch', gap: 10, marginTop: 6 }}>
        {next ? <Button kind="glow" label={newLevel ? `Continue to Level ${nextWhere.levelIndex + 1}` : 'Next lesson'} onPress={() => router.replace(`/lesson/${next.id}`)} /> : <Button label="Play some songs" onPress={() => router.replace('/songs')} />}
        <Button kind="outline" label="Back to today" onPress={() => router.dismissTo('/today')} />
      </Animated.View>
      {next && <T v="small">Up next: {next.title}</T>}
    </View>
  )
}
