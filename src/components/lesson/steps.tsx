import { useEffect, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import Animated, { FadeInDown, useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated'
import { Icon } from '@/components/Icon'
import { Pip } from '@/components/Pip'
import { ChordDiagram } from '@/components/music/ChordDiagram'
import { ChordFingers, ChordMoves, ChordVoices } from '@/components/music/ChordDetails'
import { FigureView } from '@/components/music/Figure'
import { NoteStrip } from '@/components/music/NoteStrip'
import { PlayAlong, type ListenResult } from '@/components/music/PlayAlong'
import { ChordListen } from '@/components/listen/ChordListen'
import { Button, CheckBox, Rich, Row, T } from '@/components/ui'
import { chordSets, getChord, type InstrumentId, type LessonStep, type Sound } from '@/data'
import { playChord, playNotes } from '@/lib/audio'
import { color, font } from '@/theme'

type Step<K extends LessonStep['kind']> = Extract<LessonStep, { kind: K }>

function Heading({ label, title }: { label: string; title?: string }) {
  return (
    <>
      <T v="label">{label}</T>
      {title ? (
        <T v="h2" style={{ marginTop: 8 }}>
          {title}
        </T>
      ) : null}
    </>
  )
}

export function IntroStep({ step, meta }: { step: Step<'intro'>; meta: string }) {
  return (
    <>
      <Row gap={18}>
        <Pip size={72} />
        <View style={{ flex: 1 }}>
          <T v="label">{meta}</T>
          <T v="h1" style={{ marginTop: 6, fontSize: 34, lineHeight: 38 }}>
            {step.title}
          </T>
        </View>
      </Row>
      <Rich v="lead" style={{ marginTop: 20, color: color.ink }} text={step.goal} />
      <View style={{ marginTop: 18 }}>
        {step.checklist.map((item, i) => (
          <Animated.View key={item.label} entering={FadeInDown.delay(200 + i * 80)} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 16, borderTopWidth: 1, borderTopColor: color.line, paddingVertical: 13 }}>
            <T style={{ flex: 1 }}>{item.label}</T>
            <T v="small">{item.minutes} min</T>
          </Animated.View>
        ))}
      </View>
      {step.note && (
        <T v="small" style={{ marginTop: 12 }}>
          {step.note}
        </T>
      )}
    </>
  )
}

export function ReadStep({ step, instrument }: { step: Step<'read'>; instrument: InstrumentId }) {
  return (
    <>
      <Heading label={step.title} title={step.heading} />
      <View style={{ marginTop: 14, gap: 12 }}>
        {step.body.map((p, i) => (
          <Rich key={i} text={p} style={{ fontSize: 17, lineHeight: 26 }} />
        ))}
      </View>
      {step.figure && <FigureView figure={step.figure} instrument={instrument} />}
      {step.tip && (
        <View style={{ marginTop: 20, flexDirection: 'row', gap: 12, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(76,201,240,0.3)', backgroundColor: color.gelTint, padding: 16 }}>
          <Icon name="star" color={color.gel} />
          <Rich text={step.tip} style={{ flex: 1, fontSize: 15, lineHeight: 22 }} />
        </View>
      )}
    </>
  )
}

export function ShapeStep({ step, instrument }: { step: Step<'shape'>; instrument: InstrumentId }) {
  const chord = getChord(instrument, step.chord)
  const set = chordSets[instrument]
  if (!chord || !set) return null
  const keyboard = Boolean(chord.keys)
  return (
    <>
      <Heading label={step.title} title={step.heading ?? `Meet ${chord.name}`} />
      {step.body && <Rich v="muted" text={step.body} style={{ marginTop: 10 }} />}
      <View style={{ alignItems: 'center', marginTop: 20 }}>
        <ChordDiagram chord={chord} instrument={instrument} labels size="xl" />
        <T v="display" style={{ fontSize: 36, lineHeight: 40, marginTop: 4 }}>
          {chord.name}
        </T>
      </View>
      <View style={{ marginTop: 18 }}>
        <ChordFingers chord={chord} instrument={instrument} />
      </View>
      <Row style={{ marginTop: 18, flexWrap: 'wrap' }}>
        <Button note icon="ear" label="Hear it" onPress={() => void playChord(chord, set.tuning)} />
        <Button note kind="outline" label={keyboard ? 'One key at a time' : 'Pluck each string'} onPress={() => void playChord(chord, set.tuning, { arpeggio: true })} />
      </Row>
      <T v="label" style={{ marginTop: 22, marginBottom: 8 }}>
        {keyboard ? 'Check each key sounds evenly' : 'Check each string rings clearly'}
      </T>
      <ChordVoices chord={chord} instrument={instrument} />
      <View style={{ marginTop: 18 }}>
        <ChordListen chord={chord} instrument={instrument} />
      </View>
    </>
  )
}

export function LearnStep({ step, instrument }: { step: Step<'learn'>; instrument: InstrumentId }) {
  const a = getChord(instrument, step.from)
  const b = getChord(instrument, step.to)
  const set = chordSets[instrument]
  if (!a || !b || !set) return null
  const keyboard = Boolean(a.keys)
  return (
    <>
      <Heading label={step.title} title={step.heading ?? `${a.name} to ${b.name}`} />
      <Rich
        v="muted"
        style={{ marginTop: 10 }}
        text={
          step.body ??
          (keyboard
            ? 'Move only the fingers that need to move, at the same moment. Keys that belong to both chords stay down.'
            : 'Move only the fingers that need to move, at the same moment. The strings that don’t change keep ringing.')
        }
      />
      <Row gap={keyboard ? 8 : 24} style={{ justifyContent: 'center', marginTop: 20, flexWrap: 'wrap' }}>
        {[a, b].map((c) => (
          <View key={c.name} style={{ alignItems: 'center', gap: 8 }}>
            <ChordDiagram chord={c} instrument={instrument} labels size={keyboard ? 'md' : 'lg'} />
            <T v="display" style={{ fontSize: 32, lineHeight: 36 }}>
              {c.name}
            </T>
            <Button small note kind="outline" icon="ear" label={`Hear ${c.name}`} onPress={() => void playChord(c, set.tuning)} />
          </View>
        ))}
      </Row>
      <View style={{ marginTop: 20, paddingTop: 18, borderTopWidth: 1, borderTopColor: color.line }}>
        <ChordMoves from={a} to={b} instrument={instrument} />
      </View>
    </>
  )
}

export function WhyStep({ step, instrument }: { step: Step<'why'>; instrument: InstrumentId }) {
  const sets = step.chords.slice(0, 2).flatMap((n) => {
    const c = getChord(instrument, n)
    return c ? [{ label: c.name, notes: c.notes }] : []
  })
  return (
    <>
      <Heading label={step.title} title={step.heading} />
      <Rich text={step.body} style={{ marginTop: 12, fontSize: 17, lineHeight: 26 }} />
      <NoteStrip sets={sets} />
      {step.after && <Rich text={step.after} style={{ marginTop: 18, fontSize: 17, lineHeight: 26 }} />}
    </>
  )
}

export type OptionState = 'idle' | 'picked' | 'right' | 'wrong'

export function Option({ label, state, disabled, onPress, index }: { label: string; state: OptionState; disabled?: boolean; onPress: () => void; index: number }) {
  const shake = useSharedValue(0)
  const scale = useSharedValue(1)
  useEffect(() => {
    if (state === 'wrong') shake.value = withSequence(withTiming(-6, { duration: 60 }), withTiming(6, { duration: 60 }), withTiming(-4, { duration: 60 }), withTiming(0, { duration: 60 }))
    if (state === 'right') scale.value = withSequence(withTiming(1.03, { duration: 160 }), withTiming(1.02, { duration: 120 }))
  }, [state, shake, scale])
  const anim = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }, { scale: scale.value }] }))
  const border = state === 'right' ? color.amber : state === 'wrong' ? color.gel : state === 'picked' ? color.ink : color.line
  const bg = state === 'right' ? color.amberTint : state === 'wrong' ? color.gelTint : state === 'picked' ? 'rgba(255,255,255,0.06)' : color.raised
  return (
    <Animated.View entering={FadeInDown.delay(80 * index)} style={anim}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={state === 'right' ? `${label}, correct answer` : state === 'wrong' ? `${label}, your answer, not quite` : label}
        accessibilityState={{ selected: state === 'picked', disabled }}
        disabled={disabled}
        onPress={onPress}
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 58, borderRadius: 14, borderWidth: state === 'picked' ? 1.5 : 1, borderColor: border, backgroundColor: bg, paddingHorizontal: 18, transform: [{ scale: pressed ? 0.98 : 1 }] })}
      >
        <Text style={{ flex: 1, fontFamily: font.regular, fontSize: 16, color: color.ink }}>{label}</Text>
        {state === 'right' && <Icon name="check" color={color.amber} />}
        {state === 'wrong' && <Icon name="close" color={color.gel} />}
      </Pressable>
    </Animated.View>
  )
}

export function ChoiceStep({ step, instrument, picked, answered, onPick }: { step: Step<'choice'>; instrument: InstrumentId; picked: number | null; answered: boolean; onPick: (i: number) => void }) {
  return (
    <>
      <Heading label={step.title} title={step.question} />
      {step.figure && <FigureView figure={step.figure} instrument={instrument} />}
      <View style={{ marginTop: 20, gap: 10 }}>
        {step.options.map((o, i) => (
          <Option key={o} index={i} label={o} disabled={answered} onPress={() => onPick(i)} state={answered ? (i === step.answer ? 'right' : i === picked ? 'wrong' : 'idle') : i === picked ? 'picked' : 'idle'} />
        ))}
      </View>
    </>
  )
}

export function playSound(instrument: InstrumentId, s: Sound) {
  const set = chordSets[instrument]
  if (s.chord) {
    const c = getChord(instrument, s.chord)
    if (c && set) void playChord(c, set.tuning)
  } else if (s.notes) {
    void playNotes(s.notes, { melodic: s.melodic })
  }
}

export function EarStep({
  step,
  instrument,
  mystery,
  onPlay,
  picked,
  answered,
  onPick,
}: {
  step: Step<'ear'>
  instrument: InstrumentId
  mystery: number | null
  onPlay: () => void
  picked: number | null
  answered: boolean
  onPick: (i: number) => void
}) {
  return (
    <>
      <Heading label={step.title} title={step.question} />
      {step.hint && <Rich v="muted" text={step.hint} style={{ marginTop: 10 }} />}
      <Row style={{ marginTop: 18 }}>
        <Button note kind="outline" icon="play" label={mystery === null ? 'Play the sound' : 'Play it again'} onPress={onPlay} />
      </Row>
      <View style={{ marginTop: 18, gap: 10 }}>
        {step.options.map((o, i) => (
          <Option key={o.label} index={i} label={o.label} disabled={answered || mystery === null} onPress={() => onPick(i)} state={answered ? (i === mystery ? 'right' : i === picked ? 'wrong' : 'idle') : i === picked ? 'picked' : 'idle'} />
        ))}
      </View>
      {answered && (
        <Row style={{ marginTop: 16, flexWrap: 'wrap' }}>
          <T v="small">Compare:</T>
          {step.options.map((o) => (
            <Button key={o.label} small note kind="quiet" label={o.label} onPress={() => playSound(instrument, o)} />
          ))}
        </Row>
      )}
    </>
  )
}

export function DrillStep({ step, instrument, onFinish }: { step: Step<'drill'>; instrument: InstrumentId; onFinish: (minutes: number, heard?: ListenResult) => void }) {
  return (
    <>
      <Heading label={step.title} title={step.heading ?? `${step.rounds} rounds of ${step.chords.join(' and ')}`} />
      {step.body && <Rich v="muted" text={step.body} style={{ marginTop: 10 }} />}
      <PlayAlong instrument={instrument} chords={step.chords} bpm={step.bpm} rounds={step.rounds} beatsPerChord={step.beatsPerChord} beatsPerBar={step.beatsPerBar} pattern={step.pattern} onFinish={onFinish} />
    </>
  )
}

export function PracticeStep({ step, instrument }: { step: Step<'practice'>; instrument: InstrumentId }) {
  const [done, setDone] = useState<boolean[]>(() => step.tasks.map(() => false))
  const all = done.every(Boolean)
  return (
    <>
      <Heading label={step.title} title={step.heading} />
      {step.body && <Rich v="muted" text={step.body} style={{ marginTop: 10 }} />}
      {step.figure && <FigureView figure={step.figure} instrument={instrument} />}
      <View style={{ marginTop: 18 }}>
        {step.tasks.map((t, i) => (
          <Pressable
            key={t}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: done[i] }}
            onPress={() => setDone((d) => d.map((x, j) => (j === i ? !x : x)))}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 54, paddingVertical: 10, borderTopWidth: 1, borderTopColor: color.line }}
          >
            <CheckBox checked={done[i]!} />
            <Rich text={t} style={[{ flex: 1 }, done[i] && { color: color.ink2, textDecorationLine: 'line-through' }]} />
          </Pressable>
        ))}
      </View>
      {all && (
        <T v="small" style={{ marginTop: 10, color: color.amber }}>
          All done. Lovely.
        </T>
      )}
    </>
  )
}

