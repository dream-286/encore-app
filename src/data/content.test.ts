import { describe, expect, it } from 'vitest'
import { midi, pitchClass } from '@/lib/music/notes'
import { badges, chordSets, curricula, getChord, instruments, lessons, songs, theoryTopics, type Figure, type InstrumentId, type LessonStep } from './index'

const available = instruments.filter((i) => i.available).map((i) => i.id)
const pathIds = (id: InstrumentId) => curricula[id]!.levels.flatMap((l) => l.lessons.map((x) => x.id))
const allPathIds = available.flatMap(pathIds)

function chordsIn(step: LessonStep): string[] {
  const fromFigure = (f?: Figure) => (f?.kind === 'chords' ? f.chords : [])
  switch (step.kind) {
    case 'shape':
      return [step.chord]
    case 'learn':
      return [step.from, step.to]
    case 'why':
    case 'drill':
      return step.chords
    case 'ear':
      return step.options.flatMap((o) => (o.chord ? [o.chord] : []))
    case 'read':
    case 'choice':
    case 'practice':
      return fromFigure(step.figure)
    default:
      return []
  }
}

function pitchesIn(step: LessonStep): string[] {
  const fig = 'figure' in step ? step.figure : undefined
  const fromFig = fig?.kind === 'sounds' ? fig.sounds.flatMap((s) => s.notes) : []
  const fromEar = step.kind === 'ear' ? step.options.flatMap((o) => o.notes ?? []) : []
  return [...fromFig, ...fromEar]
}

describe('instruments', () => {
  it('offers ukulele, guitar and piano, each with a chord library and a path', () => {
    expect(available).toEqual(['ukulele', 'guitar', 'piano'])
    for (const id of available) {
      expect(chordSets[id], id).toBeDefined()
      expect(curricula[id], id).toBeDefined()
    }
  })

  it('has every chord the shared songs, Studio presets and ear training use, on every instrument', () => {
    const shared = chordSets.ukulele!.chords.map((c) => c.name)
    for (const id of available) for (const name of shared) expect(getChord(id, name), `${name} on ${id}`).toBeDefined()
  })

  it('has no lesson on two paths, and no lesson file without a path', () => {
    expect(new Set(allPathIds).size).toBe(allPathIds.length)
    expect(Object.keys(lessons).filter((id) => !allPathIds.includes(id))).toEqual([])
  })

  it('links each theory topic to a lesson on the matching path', () => {
    for (const t of theoryTopics) {
      for (const [id, lessonId] of Object.entries(t.lessons)) expect(pathIds(id as InstrumentId), `${t.id} on ${id}`).toContain(lessonId)
    }
  })
})

describe.each(available.map((id) => [id] as const))('%s curriculum', (id) => {
  const curriculum = curricula[id]!

  it('has six levels, each with a badge in the catalogue', () => {
    expect(curriculum.levels).toHaveLength(6)
    for (const level of curriculum.levels) expect(badges.map((b) => b.id)).toContain(level.badge)
  })

  it('has a lesson file for the right instrument for every lesson on the path', () => {
    expect(pathIds(id).filter((l) => !lessons[l])).toEqual([])
    for (const l of pathIds(id)) expect(lessons[l]!.instrument).toBe(id)
  })

  it('uses the same titles and levels as the lesson files', () => {
    for (const level of curriculum.levels) {
      for (const l of level.lessons) {
        expect(lessons[l.id]!.title).toBe(l.title)
        expect(lessons[l.id]!.level).toBe(level.id)
      }
    }
  })

  it('tags levels only with goals the instrument offers', () => {
    const goals = instruments.find((i) => i.id === id)!.goals ?? []
    for (const level of curriculum.levels) if (level.goal) expect(goals).toContain(level.goal)
  })
})

describe.each(Object.values(lessons).map((l) => [l.id, l] as const))('lesson %s', (_, lesson) => {
  it('starts with an intro and ends with complete', () => {
    expect(lesson.steps[0]!.kind).toBe('intro')
    expect(lesson.steps.at(-1)!.kind).toBe('complete')
    expect(lesson.steps.filter((s) => s.kind === 'intro' || s.kind === 'complete')).toHaveLength(2)
  })

  it('has an intro checklist that adds up to about the lesson length', () => {
    const intro = lesson.steps[0]!
    if (intro.kind !== 'intro') throw new Error('no intro')
    const total = intro.checklist.reduce((a, c) => a + c.minutes, 0)
    expect(Math.abs(total - lesson.minutes)).toBeLessThanOrEqual(2)
  })

  it('only uses chords from the chord library for its instrument', () => {
    for (const step of lesson.steps) for (const c of chordsIn(step)) expect(getChord(lesson.instrument, c), `${c} in ${step.kind}`).toBeDefined()
    for (const c of lesson.teaches ?? []) expect(getChord(lesson.instrument, c)).toBeDefined()
  })

  it('has answerable checks', () => {
    for (const step of lesson.steps) {
      if (step.kind === 'choice') {
        expect(step.answer).toBeGreaterThanOrEqual(0)
        expect(step.answer).toBeLessThan(step.options.length)
        expect(new Set(step.options).size).toBe(step.options.length)
      }
      if (step.kind === 'ear') {
        expect(step.options.length).toBeGreaterThanOrEqual(2)
        for (const o of step.options) expect(Boolean(o.chord) !== Boolean(o.notes)).toBe(true)
      }
    }
  })

  it('has playable sounds, fretboard marks and patterns', () => {
    for (const step of lesson.steps) {
      for (const p of pitchesIn(step)) expect(() => midi(p)).not.toThrow()
      const fig = 'figure' in step ? step.figure : undefined
      const tuning = chordSets[lesson.instrument]!.tuning
      if (fig?.kind === 'fretboard') {
        expect(tuning.length, 'fretboard on a keyboard lesson').toBeGreaterThan(0)
        for (const m of fig.marks) {
          expect(m.string).toBeLessThan(tuning.length)
          expect(m.fret).toBeLessThanOrEqual(fig.frets ?? 12)
          // A labelled mark must name the note that fret really plays.
          if (m.label) expect((midi(tuning[m.string]!) + m.fret) % 12).toBe(pitchClass(m.label))
        }
      }
      if (fig?.kind === 'strings') expect(tuning.length, 'strings figure on a keyboard lesson').toBeGreaterThan(0)
      if (fig?.kind === 'keyboard') {
        const lo = midi(fig.from ?? 'C4')
        const hi = midi(fig.to ?? 'B4')
        for (const m of fig.marks) {
          expect(midi(m.key), `${m.key} inside ${fig.from}–${fig.to}`).toBeGreaterThanOrEqual(lo)
          expect(midi(m.key), `${m.key} inside ${fig.from}–${fig.to}`).toBeLessThanOrEqual(hi)
        }
      }
      if (step.kind === 'drill') {
        const bar = (step.beatsPerBar ?? 4) * 2
        if (step.pattern) {
          expect(step.pattern).toMatch(/^[DU-]+$/)
          expect(step.pattern.length).toBe(bar)
        }
      }
    }
  })
})

describe('songs', () => {
  it.each(songs.map((s) => [s.title, s] as const))('%s uses library chords and a pattern that fits its bars', (_, song) => {
    for (const id of available) for (const section of song.sections) for (const c of section.bars) expect(getChord(id, c), `${c} on ${id}`).toBeDefined()
    expect(song.pattern.length).toBe(song.beatsPerBar * 2)
  })
})
