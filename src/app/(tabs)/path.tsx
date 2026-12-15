import { router } from 'expo-router'
import { useState } from 'react'
import { Pressable, View } from 'react-native'
import Animated, { FadeInDown } from 'react-native-reanimated'
import { Header } from '@/components/Header'
import { Icon } from '@/components/Icon'
import { InstrumentArt } from '@/components/InstrumentArt'
import { Pip } from '@/components/Pip'
import { Button, Card, Row, Screen, T, Tag } from '@/components/ui'
import { badges, curricula, getInstrument, lessons } from '@/data'
import { nextLesson, startLevelIndex, useProgress } from '@/lib/progress'
import { color } from '@/theme'

const STARTED_AS = { new: 'Never played', some: 'Knows a few chords', songs: 'Plays some songs' } as const

export default function Path() {
  const { profile, progress } = useProgress()
  const curriculum = curricula[profile.instrument]
  const instrument = getInstrument(profile.instrument)
  const pos = curriculum ? nextLesson(curriculum, progress, profile.startingLevel) : null
  const current = pos?.levelIndex ?? -1
  const [open, setOpen] = useState<Set<number>>(() => new Set([Math.max(0, current)]))
  if (!curriculum) return null

  const start = startLevelIndex(profile.startingLevel)
  const intro =
    profile.startingLevel === 'new'
      ? 'You told us you’re new, so we start at the very beginning.'
      : profile.startingLevel === 'some'
        ? 'You know a few chords, so your path starts at Level 2. Level 1 is still there if you want a refresher.'
        : 'You can already play some songs, so your path starts at rhythm and strumming. Earlier levels are open any time.'
  const curLevel = pos ? curriculum.levels[pos.levelIndex]! : null
  const curBadge = curLevel?.badge ? badges.find((b) => b.id === curLevel.badge) : null
  const left = curLevel ? curLevel.lessons.filter((l) => !progress.completedLessons.includes(l.id)).length : 0

  const toggle = (i: number) =>
    setOpen((s) => {
      const next = new Set(s)
      if (next.has(i)) next.delete(i)
      else next.add(i)
      return next
    })

  return (
    <Screen>
      <Header title="Your path" />
      <T v="muted">
        Six levels for {instrument.name.toLowerCase()}, laid out like a setlist. {intro}
      </T>

      <View style={{ marginTop: 18 }}>
        {curriculum.levels.map((level, i) => {
          const done = level.lessons.filter((x) => progress.completedLessons.includes(x.id)).length
          const complete = done === level.lessons.length
          const isCur = i === current
          const forGoal = level.goal && profile.goals.includes(level.goal)
          const expanded = open.has(i)
          const badge = level.badge ? badges.find((b) => b.id === level.badge) : null
          const earned = badge && progress.badges.includes(badge.id)
          return (
            <Animated.View
              key={level.id}
              entering={FadeInDown.delay(60 * i).duration(350)}
              style={[{ borderTopWidth: 1, borderTopColor: color.line, paddingVertical: 18 }, isCur && { borderLeftWidth: 3, borderLeftColor: color.spot, paddingLeft: 12, backgroundColor: 'rgba(255,61,127,0.06)' }]}
            >
              <Pressable accessibilityRole="button" accessibilityLabel={`Level ${i + 1}, ${level.name}. ${done} of ${level.lessons.length} lessons${complete ? ', complete' : isCur ? ', current level' : ''}${forGoal ? ', for your goal' : ''}`} accessibilityState={{ expanded }} onPress={() => toggle(i)} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                <T v="display" style={{ fontSize: 42, lineHeight: 46, width: 40, color: isCur ? color.spot : complete ? color.amber : 'rgba(255,255,255,0.25)' }}>
                  {i + 1}
                </T>
                <View style={{ flex: 1 }}>
                  <T v="h3">{level.name}</T>
                  <T v="small">
                    {done} of {level.lessons.length} lessons
                    {complete ? ' · complete' : i < start && done === 0 ? ' · optional refresher' : ''}
                  </T>
                </View>
                {forGoal ? <Tag tone="gel" label="For your goal" /> : complete ? <Tag tone="amber" label="Done" /> : isCur ? <Tag label="Now" /> : null}
                <View style={{ transform: [{ rotate: expanded ? '90deg' : '0deg' }] }}>
                  <Icon name="chevron" size={18} color={color.ink2} />
                </View>
              </Pressable>
              {expanded && (
                <View style={{ marginTop: 14, marginLeft: 18, borderLeftWidth: 1.5, borderLeftColor: color.line, paddingLeft: 22 }}>
                  {level.lessons.map((l) => {
                    const isDone = progress.completedLessons.includes(l.id)
                    const isNext = pos?.lesson.id === l.id
                    const data = lessons[l.id]
                    return (
                      <Pressable key={l.id} accessibilityRole="button" accessibilityLabel={`${l.title}${data ? `, ${data.minutes} minutes` : ''}${isDone ? ', done' : isNext ? ', up next' : ''}`} onPress={() => router.push(`/lesson/${l.id}`)} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, opacity: pressed ? 0.7 : 1 })}>
                        <View
                          style={{
                            position: 'absolute',
                            left: isNext ? -33 : -30,
                            width: isNext ? 20 : 14,
                            height: isNext ? 20 : 14,
                            borderRadius: 10,
                            borderWidth: 1.5,
                            borderColor: isNext ? color.spot : isDone ? color.amber : color.ink2,
                            backgroundColor: isNext ? color.spot : isDone ? color.amber : color.stage,
                          }}
                        />
                        <T style={[{ flex: 1 }, isNext && { fontWeight: '600' }, isDone && { color: color.ink2 }]}>{l.title}</T>
                        {data && <T v="small">{data.minutes} min</T>}
                        {isNext && <Button small kind="glow" label="Start" onPress={() => router.push(`/lesson/${l.id}`)} />}
                        {isDone && <Icon name="check" size={18} color={color.amber} />}
                      </Pressable>
                    )
                  })}
                  {badge && (
                    <View style={{ paddingVertical: 12 }}>
                      <View style={{ position: 'absolute', left: -30, top: 16, width: 14, height: 14, borderRadius: 3, transform: [{ rotate: '45deg' }], borderWidth: 1.5, borderColor: earned ? color.amber : color.ink2, backgroundColor: earned ? color.amber : color.stage }} />
                      <T v="muted">
                        Milestone: {badge.name} badge{earned ? ', earned' : ''}
                      </T>
                    </View>
                  )}
                </View>
              )}
            </Animated.View>
          )
        })}
      </View>

      {curBadge ? (
        <Card style={{ marginTop: 18, alignItems: 'center' }}>
          <Pip size={72} />
          <T v="h3" style={{ marginTop: 6, textAlign: 'center' }}>
            {left === 1 ? 'One lesson to your next badge' : `${left} lessons to your next badge`}
          </T>
          <T v="small" style={{ marginTop: 4, textAlign: 'center' }}>
            Finish Level {pos!.levelIndex + 1} to earn {curBadge.name}.
          </T>
        </Card>
      ) : !pos ? (
        <Card style={{ marginTop: 18, alignItems: 'center' }}>
          <Pip mood="cheer" size={72} />
          <T v="h3" style={{ marginTop: 6 }}>
            Path complete
          </T>
          <T v="small">Every badge on the path is yours.</T>
        </Card>
      ) : null}

      <Card style={{ marginTop: 14 }}>
        <T v="label">Your plan</T>
        <Row gap={12} style={{ marginTop: 12 }}>
          <InstrumentArt id={instrument.id} size={36} />
          <View>
            <T style={{ fontWeight: '700' }}>{instrument.name}</T>
            <T v="small">{instrument.tuning?.name}</T>
          </View>
        </Row>
        <View style={{ marginTop: 12, gap: 10 }}>
          <View>
            <T v="label">Started as</T>
            <T>{STARTED_AS[profile.startingLevel]}</T>
          </View>
          <View>
            <T v="label">Goals</T>
            <T>{profile.goals.join(', ') || 'None yet'}</T>
          </View>
          <View>
            <T v="label">Daily practice</T>
            <T>{profile.dailyMinutes} minutes</T>
          </View>
        </View>
        <Button kind="outline" label="Change goals" style={{ marginTop: 16 }} onPress={() => router.push('/welcome?step=2')} />
      </Card>
    </Screen>
  )
}
