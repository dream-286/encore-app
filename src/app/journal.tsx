import { useState } from 'react'
import { Pressable, TextInput, View } from 'react-native'
import { BackHeader } from '@/components/Header'
import { Icon } from '@/components/Icon'
import { Pip } from '@/components/Pip'
import { Button, Card, Row, Screen, T } from '@/components/ui'
import { lessons } from '@/data'
import { addNote, chordsLearned, deleteNote, parseDay, useActivity, useProgress, type ActivityEntry } from '@/lib/progress'
import { color, font } from '@/theme'

const KIND: Record<ActivityEntry['kind'], string> = { lesson: 'Lesson', drill: 'Drill', tuner: 'Tuner', metronome: 'Metronome', ear: 'Ear training', song: 'Song', playground: 'Studio', review: 'Review' }

export default function Journal() {
  const { profile, progress } = useProgress()
  const activity = useActivity()
  const [text, setText] = useState('')
  const entries = activity.entries.filter((e) => e.instrument === profile.instrument)
  const notes = activity.notes.filter((n) => n.instrument === profile.instrument)
  const days = [...new Set([...entries.map((e) => e.day), ...notes.map((n) => n.day)])].sort().reverse().slice(0, 30)
  const known = chordsLearned(progress, lessons)

  return (
    <Screen>
      <BackHeader />
      <T v="h1">Journal</T>
      <T v="muted" style={{ marginTop: 6 }}>
        What you practised, day by day, and notes to yourself. Kept on this phone.
      </T>

      <Card style={{ marginTop: 18 }}>
        <T v="label">Note to self</T>
        <TextInput
          accessibilityLabel="Journal note"
          value={text}
          onChangeText={setText}
          multiline
          placeholder="What felt good today? What to work on next time?"
          placeholderTextColor={color.ink2}
          maxLength={2000}
          style={{ marginTop: 8, minHeight: 90, textAlignVertical: 'top', fontFamily: font.regular, fontSize: 16, color: color.ink, borderRadius: 12, borderWidth: 1, borderColor: color.line, padding: 12 }}
        />
        <Button
          small
          icon="plus"
          label="Save note"
          disabled={!text.trim()}
          style={{ marginTop: 10, alignSelf: 'flex-start' }}
          onPress={() => {
            addNote(profile.instrument, text)
            setText('')
          }}
        />
      </Card>

      {known.length > 0 && (
        <View style={{ marginTop: 22 }}>
          <T v="h3">What you've learned</T>
          <T v="muted" style={{ marginTop: 4 }}>
            {known.length} chords: {known.join(', ')}
          </T>
        </View>
      )}

      <View style={{ marginTop: 22 }}>
        {days.length === 0 && (
          <View style={{ alignItems: 'center', gap: 8, marginTop: 20 }}>
            <Pip mood="calm" size={64} />
            <T v="muted" style={{ textAlign: 'center' }}>
              Your practice history will show up here after your first lesson.
            </T>
          </View>
        )}
        {days.map((day) => {
          const es = entries.filter((e) => e.day === day)
          const ns = notes.filter((n) => n.day === day)
          const mins = progress.practiceLog[day] ?? 0
          return (
            <View key={day} style={{ borderTopWidth: 1, borderTopColor: color.line, paddingVertical: 14, gap: 8 }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <T style={{ fontWeight: '700' }}>{parseDay(day).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' })}</T>
                {mins > 0 && <T v="small">{mins} min</T>}
              </Row>
              {es.map((e) => (
                <Row key={e.id} gap={8}>
                  <T v="label" style={{ width: 92, color: color.ink2 }}>
                    {KIND[e.kind]}
                  </T>
                  <T style={{ flex: 1, fontSize: 15 }}>
                    {e.title}
                    {e.score && e.score.total ? ` · ${e.score.right}/${e.score.total}` : ''}
                  </T>
                </Row>
              ))}
              {ns.map((n) => (
                <Row key={n.id} gap={8} style={{ alignItems: 'flex-start', backgroundColor: color.amberTint, borderRadius: 12, padding: 12 }}>
                  <T style={{ flex: 1, fontSize: 15 }}>{n.text}</T>
                  <Pressable accessibilityRole="button" accessibilityLabel="Delete note" hitSlop={10} onPress={() => deleteNote(n.id)}>
                    <Icon name="trash" size={18} color={color.ink2} />
                  </Pressable>
                </Row>
              ))}
            </View>
          )
        })}
      </View>
    </Screen>
  )
}
