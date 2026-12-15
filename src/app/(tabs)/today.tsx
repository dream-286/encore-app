import { router, type Href } from 'expo-router'
import { Pressable, View } from 'react-native'
import Animated, { FadeInDown } from 'react-native-reanimated'
import { Header } from '@/components/Header'
import { Icon } from '@/components/Icon'
import { CountUp } from '@/components/Motion'
import { ChordDiagram } from '@/components/music/ChordDiagram'
import { Button, Card, CheckBox, Chip, Divider, Row, Screen, T } from '@/components/ui'
import { curricula, getChord, getInstrument, lessons, songs, type Curriculum, type InstrumentId, type Lesson } from '@/data'
import { chordsLearned, dailyQuests, dayKey, dueReviews, entriesOn, nextLesson, useActivity, useProgress, weekStrip, type ActivityKind } from '@/lib/progress'
import { reviewCard, reviewLabel } from '@/lib/reviewCards'
import { color } from '@/theme'

function greeting(d = new Date()) {
  const h = d.getHours()
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
}

/** The chords a lesson works with, for the Up next card. */
export function lessonChords(lesson: Lesson): string[] {
  if (lesson.teaches?.length) return lesson.teaches.slice(0, 2)
  for (const s of lesson.steps) {
    if (s.kind === 'learn') return [s.from, s.to]
    if (s.kind === 'shape') return [s.chord]
    if (s.kind === 'drill') return [...new Set(s.chords)].slice(0, 2)
  }
  return []
}

interface PlanItem {
  label: string
  minutes: number
  to: Href
  done: boolean
}

function lessonForGoal(curriculum: Curriculum | undefined, goal: string) {
  return curriculum?.levels.find((l) => l.goal === goal)?.lessons[0]
}

/** A third plan item shaped by the learner's goals. */
function goalExtra(goals: string[], known: string[], doneKinds: Set<ActivityKind>, instrument: InstrumentId, curriculum?: Curriculum): PlanItem {
  const keyboard = getInstrument(instrument).family === 'keyboard'
  if (goals.includes('Play songs I love') || goals.includes('Sing while I play')) {
    const song = songs.find((s) => s.sections.every((sec) => sec.bars.every((c) => known.includes(c)))) ?? songs[0]!
    return { label: `Play along: ${song.title}, slow tempo`, minutes: 8, to: `/song/${song.id}`, done: doneKinds.has('song') }
  }
  if (goals.includes('Play by ear')) return { label: 'Ear training: major or minor?', minutes: 4, to: '/studio?tool=ear', done: doneKinds.has('ear') }
  for (const goal of ['Fingerpicking', 'Both hands together', 'Read melodies']) {
    const lesson = goals.includes(goal) ? lessonForGoal(curriculum, goal) : undefined
    if (lesson) return { label: `${goal}: ${lesson.title}`, minutes: 5, to: `/lesson/${lesson.id}`, done: false }
  }
  return keyboard
    ? { label: 'Rhythm drill: chords on the beat at 70 BPM', minutes: 5, to: '/studio?tool=strum', done: doneKinds.has('playground') }
    : { label: 'Strumming drill: the folk strum at 70 BPM', minutes: 5, to: '/studio?tool=strum', done: doneKinds.has('playground') }
}

function Stat({ label, children, a11y }: { label: string; children: React.ReactNode; a11y?: string }) {
  return (
    <View style={{ flex: 1 }} accessible={Boolean(a11y)} accessibilityLabel={a11y}>
      <T v="label">{label}</T>
      <Row gap={4} style={{ alignItems: 'baseline' }}>
        {children}
      </Row>
    </View>
  )
}

export default function Today() {
  const { profile, progress, streak, minutesToday } = useProgress()
  const activity = useActivity()
  const curriculum = curricula[profile.instrument]
  const today = dayKey(new Date())
  const todays = entriesOn(activity, profile.instrument, today)
  const doneKinds = new Set(todays.map((e) => e.kind))
  const pos = curriculum ? nextLesson(curriculum, progress, profile.startingLevel) : null
  const lesson = pos ? lessons[pos.lesson.id] : undefined
  const instrument = getInstrument(profile.instrument)
  const keyboard = instrument.family === 'keyboard'
  const hasTuner = instrument.tools?.includes('tuner') ?? false
  const pair = (lesson ? lessonChords(lesson) : []).map((n) => getChord(profile.instrument, n)).filter((c) => c !== undefined)
  const known = chordsLearned(progress, lessons)
  const recent = known.slice(-4).reverse()
  const levelIndex = pos?.levelIndex ?? (curriculum ? curriculum.levels.length - 1 : 0)
  const level = curriculum?.levels[levelIndex]
  const levelDone = level ? level.lessons.filter((l) => progress.completedLessons.includes(l.id)).length : 0
  const goal = profile.dailyMinutes
  const left = Math.max(0, goal - minutesToday)

  const plan: PlanItem[] = [
    hasTuner
      ? { label: `Warm up: tune your ${profile.instrument}`, minutes: 2, to: '/studio?tool=tuner', done: doneKinds.has('tuner') }
      : { label: 'Warm up: hear the C major scale', minutes: 2, to: '/studio?tool=ear', done: false },
    ...(lesson ? [{ label: `Lesson: ${lesson.title}`, minutes: lesson.minutes, to: `/lesson/${lesson.id}` as Href, done: todays.some((e) => e.kind === 'lesson') }] : []),
    goalExtra(profile.goals, known, doneKinds, profile.instrument, curriculum),
  ]
  const quests = dailyQuests(minutesToday, goal, todays)
  const reviews = dueReviews(activity.review, profile.instrument, today).flatMap((i) => reviewCard(i) ?? [])
  const week = weekStrip(progress, today)

  return (
    <Screen>
      <Header title={`${greeting()}${profile.name ? `, ${profile.name}` : ''}`} sub={new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })} />

      <Row gap={16} style={{ alignItems: 'flex-start', paddingBottom: 18, borderBottomWidth: 1, borderBottomColor: color.line }}>
        <Pressable style={{ flex: 1 }} onPress={() => router.push('/profile')} accessibilityRole="button" accessibilityLabel={`Streak: ${streak} ${streak === 1 ? 'day' : 'days'}. Open your profile`}>
          <Stat label="Streak">
            <CountUp value={streak} style={{ color: color.spotSoft }} />
            <T v="num" style={{ color: color.spotSoft, fontSize: 20 }}>
              {streak === 1 ? 'day' : 'days'}
            </T>
          </Stat>
        </Pressable>
        <Stat label="Today" a11y={`Today: ${minutesToday} of ${goal} minutes`}>
          <CountUp value={minutesToday} />
          <T v="num" style={{ fontSize: 20 }}>
            / {goal} min
          </T>
        </Stat>
        <Stat label="Level" a11y={`Level ${levelIndex + 1}`}>
          <CountUp value={levelIndex + 1} />
        </Stat>
      </Row>


      <Animated.View entering={FadeInDown.delay(100).duration(400)} style={{ marginTop: 22 }}>
        {lesson && pos ? (
          <Card tint="spot" style={{ padding: 22 }}>
            <T v="label">
              Up next · Level {pos.levelIndex + 1}, lesson {pos.lessonIndex + 1} · {lesson.minutes} min
            </T>
            <T v="h2" style={{ marginTop: 8 }}>
              {lesson.title}
            </T>
            <T v="muted" style={{ marginTop: 8 }}>
              {lesson.summary}
            </T>
            {pair.length > 0 && (
              <Row gap={14} style={{ justifyContent: 'center', marginTop: 18 }}>
                {pair.map((c) => (
                  <View key={c.name} style={{ alignItems: 'center' }}>
                    <ChordDiagram chord={c} instrument={profile.instrument} labels size={keyboard ? 'md' : 'md'} />
                    <T v="display" style={{ fontSize: 18, lineHeight: 22 }}>
                      {c.name}
                    </T>
                  </View>
                ))}
              </Row>
            )}
            <Row style={{ marginTop: 18, flexWrap: 'wrap' }}>
              <Button kind="glow" label="Start lesson" onPress={() => router.push(`/lesson/${lesson.id}`)} />
              <Button kind="quiet" label="See the path" onPress={() => router.push('/path')} />
            </Row>
          </Card>
        ) : (
          <Card tint="amber" style={{ padding: 22 }}>
            <T v="label">Path complete</T>
            <T v="h2" style={{ marginTop: 8 }}>
              Every lesson done
            </T>
            <T v="muted" style={{ marginTop: 8 }}>
              Keep your streak going with a song, or revisit any lesson on your path.
            </T>
            <Row style={{ marginTop: 18 }}>
              <Button label="Play a song" onPress={() => router.push('/songs')} />
            </Row>
          </Card>
        )}
      </Animated.View>

      {reviews.length > 0 && (
        <Animated.View entering={FadeInDown.delay(150).duration(400)} style={{ marginTop: 16 }}>
          <Card tint="gel" style={{ padding: 20 }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <T v="label" style={{ color: color.gelSoft }}>
                Quick review · {reviews.length} {reviews.length === 1 ? 'card' : 'cards'} · about {Math.max(1, Math.round(reviews.length * 0.5))} min
              </T>
              <Icon name="star" size={18} color={color.gel} />
            </Row>
            <T v="h3" style={{ marginTop: 8 }}>
              Bring back what was tricky
            </T>
            <View style={{ marginTop: 10, gap: 6 }}>
              {reviews.slice(0, 3).map((r) => (
                <Row key={r.item.id} gap={8}>
                  <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: color.gel }} />
                  <T v="muted" style={{ flex: 1 }} numberOfLines={1}>
                    {reviewLabel(r)}
                  </T>
                </Row>
              ))}
              {reviews.length > 3 && <T v="small">and {reviews.length - 3} more</T>}
            </View>
            <Row style={{ marginTop: 16 }}>
              <Button kind="outline" label="Start review" onPress={() => router.push('/review')} />
            </Row>
          </Card>
        </Animated.View>
      )}

      <Animated.View entering={FadeInDown.delay(200).duration(400)} style={{ marginTop: 30 }}>
        <T v="h3">Today's plan</T>
        <T v="small" style={{ marginTop: 2 }}>
          {profile.goals.length ? `For your goals: ${profile.goals.slice(0, 2).join(' · ')}` : 'For steady practice'}
        </T>
        <View style={{ marginTop: 10 }}>
          {plan.map((item) => (
            <Pressable key={item.label} accessibilityRole="button" accessibilityLabel={`${item.label}, ${item.minutes} minutes${item.done ? ', done' : ''}`} onPress={() => router.push(item.to)} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 56, borderTopWidth: 1, borderTopColor: color.line, opacity: pressed ? 0.7 : 1 })}>
              <CheckBox checked={item.done} />
              <T style={[{ flex: 1 }, item.done && { color: color.ink2, textDecorationLine: 'line-through' }]}>{item.label}</T>
              <T v="small">{item.minutes} min</T>
            </Pressable>
          ))}
        </View>
      </Animated.View>

      {level && (
        <View style={{ marginTop: 26 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <T v="h3" style={{ flex: 1 }}>
              Level {levelIndex + 1} · {level.name}
            </T>
            <T v="small">
              {levelDone} of {level.lessons.length}
            </T>
          </Row>
          <Row gap={0} style={{ marginTop: 14 }}>
            {level.lessons.map((l, i) => {
              const done = progress.completedLessons.includes(l.id)
              const now = pos?.lesson.id === l.id
              return (
                <Row key={l.id} gap={0} style={i < level.lessons.length - 1 ? { flex: 1 } : undefined}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Lesson ${i + 1}, ${l.title}${done ? ', done' : now ? ', up next' : ''}`}
                    onPress={() => router.push(`/lesson/${l.id}`)}
                    style={{ width: now ? 34 : 28, height: now ? 34 : 28, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: done ? color.amber : 'transparent', borderWidth: done ? 0 : now ? 2 : 1.5, borderColor: now ? color.spot : color.line }}
                  >
                    {done ? <Icon name="check" size={13} color={color.stage} strokeWidth={2.2} /> : <T v="small" style={{ color: now ? color.spot : color.ink2, fontSize: 12 }}>{i + 1}</T>}
                  </Pressable>
                  {i < level.lessons.length - 1 && <View style={{ flex: 1, height: 1, backgroundColor: done ? 'rgba(255,177,61,0.7)' : color.line }} />}
                </Row>
              )
            })}
          </Row>
        </View>
      )}

      <View style={{ marginTop: 30 }}>
        <T v="h3">Today's volume</T>
        <Row gap={16} style={{ marginTop: 12, alignItems: 'flex-end' }}>
          <Row gap={3} style={{ flex: 1, height: 80, alignItems: 'flex-end' }} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
            {Array.from({ length: goal }, (_, i) => (
              <View
                key={i}
                style={{
                  flex: 1,
                  height: `${28 + (i / Math.max(1, goal - 1)) * 72}%`,
                  borderRadius: 2,
                  backgroundColor: i < minutesToday ? (i === Math.min(minutesToday, goal) - 1 && left > 0 ? color.spot : color.amber) : color.line,
                }}
              />
            ))}
          </Row>
          <T v="num">
            {minutesToday}
            <T v="muted"> / {goal} min</T>
          </T>
        </Row>
        <T v="small" style={{ marginTop: 8 }}>
          {left === 0 ? 'Goal reached for today. Anything more is a bonus.' : minutesToday === 0 ? `${goal} minutes today keeps your streak going.` : `${left} more ${left === 1 ? 'minute' : 'minutes'} ${left <= 6 ? 'is one round of a drill' : 'is about one lesson'}.`}
        </T>
        <Row gap={6} style={{ marginTop: 16 }} accessible accessibilityLabel={`This week: ${week.filter((d) => !d.future && d.minutes > 0).length} ${week.filter((d) => !d.future && d.minutes > 0).length === 1 ? 'day' : 'days'} practised${week.some((d) => d.rest) ? ', with a rest day' : ''}`}>
          {week.map((d) => (
            <View key={d.day} style={{ flex: 1, alignItems: 'center' }}>
              <T v="small" style={d.isToday ? { color: color.ink, fontWeight: '600' } : undefined}>
                {d.label}
              </T>
              <View style={{ marginTop: 6, height: 6, alignSelf: 'stretch', borderRadius: 3, backgroundColor: d.rest ? 'rgba(76,201,240,0.6)' : d.minutes >= goal ? color.amber : d.minutes > 0 ? 'rgba(255,177,61,0.5)' : d.isToday ? 'rgba(255,61,127,0.4)' : color.line }} />
            </View>
          ))}
        </Row>
      </View>

      <View style={{ marginTop: 30 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <T v="h3">Daily quests</T>
          <T v="small">Resets at midnight</T>
        </Row>
        <View style={{ marginTop: 6 }}>
          {quests.map((q) => (
            <View key={q.id} accessible accessibilityRole="progressbar" accessibilityLabel={`${q.title}${q.done >= q.target ? ', done' : ''}`} accessibilityValue={{ min: 0, max: q.target, now: q.done, text: `${q.done} of ${q.target}` }} style={{ borderTopWidth: 1, borderTopColor: color.line, paddingVertical: 12, gap: 8 }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Row gap={6} style={{ flex: 1 }}>
                  {q.done >= q.target && <Icon name="check" size={16} color={color.amber} />}
                  <T style={{ fontSize: 15 }}>{q.title}</T>
                </Row>
                <T v="small">
                  {q.done}/{q.target}
                </T>
              </Row>
              <View style={{ height: 4, borderRadius: 2, backgroundColor: color.line, overflow: 'hidden' }}>
                <View style={{ height: 4, width: `${(q.done / q.target) * 100}%`, backgroundColor: color.amber }} />
              </View>
            </View>
          ))}
        </View>
      </View>

      <View style={{ marginTop: 26 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <T v="h3">Recently learned</T>
          <Pressable accessibilityRole="link" accessibilityLabel="All chords" hitSlop={10} onPress={() => router.push('/chords')}>
            <T v="small">All chords</T>
          </Pressable>
        </Row>
        {recent.length ? (
          <Row gap={8} style={{ marginTop: 12, flexWrap: 'wrap' }}>
            {recent.map((n) => {
              const c = getChord(profile.instrument, n)
              return c ? (
                <Pressable key={n} accessibilityRole="button" accessibilityLabel={`${n} chord`} onPress={() => router.push({ pathname: '/chords', params: { chord: n } })} style={{ alignItems: 'center', padding: 8, borderRadius: 12, borderWidth: 1, borderColor: color.line }}>
                  <ChordDiagram chord={c} instrument={profile.instrument} size="xs" />
                  <T v="display" style={{ fontSize: 16, lineHeight: 20 }}>
                    {n}
                  </T>
                </Pressable>
              ) : null
            })}
          </Row>
        ) : (
          <T v="small" style={{ marginTop: 10 }}>
            Chords you learn in lessons will show up here.
          </T>
        )}
      </View>

      <Divider style={{ marginTop: 26 }} />
      <Row gap={10} style={{ marginTop: 18, flexWrap: 'wrap' }}>
        {hasTuner && <Chip icon="tuner" label="Tuner" onPress={() => router.push('/studio?tool=tuner')} />}
        <Chip icon="metronome" label="Metronome" onPress={() => router.push('/studio?tool=metronome')} />
        <Chip icon="journal" label="Journal" onPress={() => router.push('/journal')} />
      </Row>
    </Screen>
  )
}
