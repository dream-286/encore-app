import * as Haptics from 'expo-haptics'
import { router } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import { Pressable, ScrollView, View } from 'react-native'
import Animated, { FadeInDown, SlideInDown, ZoomIn } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Icon } from '@/components/Icon'
import { Pip } from '@/components/Pip'
import { ChoiceStep, EarStep, playSound } from '@/components/lesson/steps'
import { ChordReviewCard } from '@/components/review/ChordReviewCard'
import { Button, Row, T } from '@/components/ui'
import { stopAllPulses } from '@/lib/audio'
import { dayKey, dueReviews, recordActivity, recordReviewAnswer, useActivity, useProgress } from '@/lib/progress'
import { reviewCard, type ReviewCard } from '@/lib/reviewCards'
import { color, space } from '@/theme'

function close() {
  stopAllPulses()
  if (router.canGoBack()) router.back()
  else router.replace('/today')
}

/**
 * Quick review: the questions and chords that came back today, one at a
 * time. Right answers space them out; misses bring them back tomorrow.
 */
export default function ReviewScreen() {
  const { profile, logPractice } = useProgress()
  const activity = useActivity()
  const insets = useSafeAreaInsets()
  // Fix the list when the screen opens, so answering doesn't reshuffle it.
  const [cards] = useState<ReviewCard[]>(() => dueReviews(activity.review, profile.instrument, dayKey(new Date())).flatMap((i) => reviewCard(i) ?? []))
  const [index, setIndex] = useState(0)
  const [picked, setPicked] = useState<number | null>(null)
  const [mystery, setMystery] = useState<number | null>(null)
  const [result, setResult] = useState<{ ok: boolean; detail: string } | null>(null)
  const right = useRef(0)
  const startedAt = useRef(Date.now())
  const card = cards[index]
  const done = index >= cards.length

  const answer = (ok: boolean, detail: string) => {
    if (!card) return
    recordReviewAnswer(card.item.id, ok)
    if (ok) right.current++
    setResult({ ok, detail })
    void Haptics.notificationAsync(ok ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Warning).catch(() => {})
  }

  const next = () => {
    stopAllPulses()
    setResult(null)
    setPicked(null)
    setMystery(null)
    setIndex((i) => i + 1)
  }

  const logged = useRef(false)
  useEffect(() => {
    if (!done || logged.current || cards.length === 0) return
    logged.current = true
    const minutes = Math.max(1, Math.round((Date.now() - startedAt.current) / 60000))
    logPractice(minutes)
    recordActivity({ instrument: profile.instrument, kind: 'review', title: `Review: ${right.current} of ${cards.length} right`, minutes, score: { right: right.current, total: cards.length } })
  }, [done, cards.length, logPractice, profile.instrument])

  let body: React.ReactNode = null
  if (done) {
    body = (
      <View style={{ alignItems: 'center', gap: 14, paddingTop: 30 }}>
        <Animated.View entering={ZoomIn.springify().damping(9)}>
          <Pip mood="cheer" size={100} />
        </Animated.View>
        <T v="h1" style={{ textAlign: 'center' }}>
          {cards.length ? 'Review done' : 'Nothing to review'}
        </T>
        <T v="muted" style={{ textAlign: 'center' }}>
          {cards.length
            ? right.current === cards.length
              ? `All ${cards.length} right. They'll come back less often now.`
              : `${right.current} of ${cards.length} right. The tricky ones come back tomorrow.`
            : 'Questions you miss and chords that need work will show up here.'}
        </T>
        <Button label="Back to today" onPress={close} style={{ alignSelf: 'stretch', marginTop: 10 }} />
      </View>
    )
  } else if (card?.kind === 'chord') {
    body = <ChordReviewCard key={card.item.id} chord={card.chord} instrument={card.item.instrument} answered={result !== null} onResult={(ok) => answer(ok, ok ? `${card.chord.name} sounds good. It'll come back in a few days.` : `No problem. ${card.chord.name} comes back tomorrow.`)} />
  } else if (card?.kind === 'question') {
    const { step } = card
    body =
      step.kind === 'choice' ? (
        <ChoiceStep step={step} instrument={card.item.instrument} picked={picked} answered={result !== null} onPick={setPicked} />
      ) : (
        <EarStep
          step={step}
          instrument={card.item.instrument}
          mystery={mystery}
          picked={picked}
          answered={result !== null}
          onPick={setPicked}
          onPlay={() => {
            const m = mystery ?? Math.floor(Math.random() * step.options.length)
            setMystery(m)
            playSound(card.item.instrument, step.options[m]!)
          }}
        />
      )
  }

  const check = () => {
    if (card?.kind !== 'question' || picked === null) return
    const { step } = card
    if (step.kind === 'choice') answer(picked === step.answer, step.explain)
    else if (mystery !== null) answer(picked === mystery, `That was ${step.options[mystery]!.label.replace(/^./, (c) => c.toLowerCase())}.`)
  }

  return (
    <View style={{ flex: 1, backgroundColor: color.stage }}>
      <Row gap={14} style={{ paddingTop: insets.top + 8, paddingHorizontal: space.gutter, paddingBottom: 10 }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Close review" hitSlop={10} onPress={close} style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.06)' }}>
          <Icon name="close" />
        </Pressable>
        <View style={{ flex: 1 }}>
          <T v="label">Quick review</T>
        </View>
        {!done && (
          <T v="small" accessibilityLabel={`Card ${index + 1} of ${cards.length}`}>
            {index + 1} of {cards.length}
          </T>
        )}
      </Row>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: space.gutter, paddingBottom: 40 }}>
        {card?.kind === 'question' && (
          <T v="small" style={{ marginBottom: 10 }}>
            From “{card.lesson.title}”
          </T>
        )}
        <Animated.View key={index} entering={FadeInDown.duration(240)}>
          {body}
        </Animated.View>
      </ScrollView>

      {card?.kind === 'question' && !result && (
        <Row style={{ justifyContent: 'flex-end', paddingHorizontal: space.gutter, paddingTop: 14, paddingBottom: insets.bottom + 14, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.08)' }}>
          <Button label="Check" disabled={picked === null} onPress={check} />
        </Row>
      )}

      {result && (
        <Animated.View
          entering={SlideInDown.duration(260)}
          accessibilityLiveRegion="polite"
          style={{ paddingHorizontal: space.gutter, paddingTop: 18, paddingBottom: insets.bottom + 18, borderTopWidth: 1, borderTopColor: result.ok ? 'rgba(255,177,61,0.4)' : 'rgba(76,201,240,0.4)', backgroundColor: result.ok ? '#2A1F12' : '#10232B', gap: 14 }}
        >
          <Row gap={12} style={{ alignItems: 'flex-start' }}>
            <Icon name={result.ok ? 'check' : 'ear'} size={26} color={result.ok ? color.amber : color.gel} />
            <View style={{ flex: 1 }}>
              <T v="display" style={{ fontSize: 24, lineHeight: 28, color: result.ok ? color.amber : color.gel }}>
                {result.ok ? 'Got it' : 'Not yet'}
              </T>
              <T style={{ marginTop: 4 }}>{result.detail}</T>
            </View>
          </Row>
          <Button label={index + 1 < cards.length ? 'Next' : 'Finish'} onPress={next} />
        </Animated.View>
      )}
    </View>
  )
}
