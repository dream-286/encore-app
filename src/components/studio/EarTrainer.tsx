import { useEffect, useRef, useState } from 'react'
import { View } from 'react-native'
import { Option } from '@/components/lesson/steps'
import { Button, Chip, Row, T } from '@/components/ui'
import { chordSets, getChord, type InstrumentId } from '@/data'
import { playChord, playNotes } from '@/lib/audio'
import { INTERVALS, transpose } from '@/lib/music/theory'
import { recordActivity } from '@/lib/progress'
import { color } from '@/theme'

type EarMode = 'quality' | 'interval' | 'direction'
interface Question {
  play: () => void
  options: string[]
  answer: number
  explain: string
}

const QUALITY_PAIRS: Array<[string, string]> = [
  ['C', 'Am'],
  ['A', 'Am'],
  ['G', 'Em'],
  ['F', 'Dm'],
  ['D', 'Bm'],
  ['B♭', 'Gm'],
]
const EAR_INTERVALS = [3, 4, 5, 7, 12]
const ROOTS = ['C4', 'D4', 'E4', 'F4', 'G4']
const pick = <X,>(xs: readonly X[]) => xs[Math.floor(Math.random() * xs.length)]!

function makeQuestion(mode: EarMode, instrument: InstrumentId): Question {
  const set = chordSets[instrument]!
  if (mode === 'quality') {
    const pairs = QUALITY_PAIRS.filter(([a, b]) => getChord(instrument, a) && getChord(instrument, b))
    const pair = pick(pairs)
    const minor = Math.random() < 0.5
    const chord = getChord(instrument, pair[minor ? 1 : 0])!
    return { play: () => void playChord(chord, set.tuning), options: ['Major', 'Minor'], answer: minor ? 1 : 0, explain: `That was ${chord.name}, ${minor ? 'a minor chord' : 'a major chord'}.` }
  }
  if (mode === 'interval') {
    const semis = pick(EAR_INTERVALS)
    const root = pick(ROOTS)
    return {
      play: () => void playNotes([root, transpose(root, semis)], { melodic: true }),
      options: EAR_INTERVALS.map((s) => INTERVALS[s]!.name),
      answer: EAR_INTERVALS.indexOf(semis),
      explain: `${INTERVALS[semis]!.name}: ${semis} half steps. ${INTERVALS[semis]!.feel}`,
    }
  }
  const root = pick(ROOTS)
  const up = Math.random() < 0.5
  const step = pick([2, 3, 4, 5, 7])
  return {
    play: () => void playNotes([root, transpose(root, up ? step : -step)], { melodic: true }),
    options: ['Higher', 'Lower'],
    answer: up ? 0 : 1,
    explain: `The second note was ${up ? 'higher' : 'lower'}, ${step} half steps ${up ? 'up' : 'down'}.`,
  }
}

export function EarTrainer({ instrument }: { instrument: InstrumentId }) {
  const [mode, setMode] = useState<EarMode>('quality')
  const [q, setQ] = useState<Question>(() => makeQuestion('quality', instrument))
  const [played, setPlayed] = useState(false)
  const [picked, setPicked] = useState<number | null>(null)
  const [score, setScore] = useState({ right: 0, total: 0 })
  const scoreRef = useRef(score)
  scoreRef.current = score

  useEffect(
    () => () => {
      const s = scoreRef.current
      if (s.total > 0) recordActivity({ instrument, kind: 'ear', title: 'Ear training', score: s })
    },
    [instrument],
  )

  const next = (m = mode) => {
    setQ(makeQuestion(m, instrument))
    setPlayed(false)
    setPicked(null)
  }

  return (
    <View style={{ gap: 16 }}>
      <Row gap={8} style={{ flexWrap: 'wrap' }}>
        {(
          [
            ['quality', 'Major or minor'],
            ['interval', 'Intervals'],
            ['direction', 'Higher or lower'],
          ] as const
        ).map(([id, label]) => (
          <Chip
            key={id}
            label={label}
            selected={mode === id}
            onPress={() => {
              setMode(id)
              next(id)
            }}
          />
        ))}
      </Row>
      <Button
        note
        kind="outline"
        icon="play"
        label={played ? 'Play it again' : 'Play the sound'}
        onPress={() => {
          q.play()
          setPlayed(true)
        }}
      />
      <View style={{ gap: 10 }}>
        {q.options.map((o, i) => (
          <Option
            key={`${o}-${i}`}
            index={i}
            label={o}
            disabled={!played || picked !== null}
            onPress={() => {
              setPicked(i)
              setScore((s) => ({ right: s.right + (i === q.answer ? 1 : 0), total: s.total + 1 }))
            }}
            state={picked === null ? 'idle' : i === q.answer ? 'right' : i === picked ? 'wrong' : 'idle'}
          />
        ))}
      </View>
      {picked !== null && (
        <View style={{ gap: 12 }}>
          <T style={{ color: picked === q.answer ? color.amber : color.gel }}>
            {picked === q.answer ? 'Nice ear. ' : 'Not quite. '}
            <T>{q.explain}</T>
          </T>
          <Button label="Next sound" onPress={() => next()} />
        </View>
      )}
      <T v="small">
        {score.total ? `${score.right} of ${score.total} right this session` : 'Listen as many times as you like before answering.'}
      </T>
    </View>
  )
}
