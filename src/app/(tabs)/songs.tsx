import { router } from 'expo-router'
import { useState } from 'react'
import { Pressable, View } from 'react-native'
import Animated, { FadeInDown } from 'react-native-reanimated'
import { Header } from '@/components/Header'
import { Icon } from '@/components/Icon'
import { Chip, Row, Screen, T, Tag } from '@/components/ui'
import { lessons, songs, type Song } from '@/data'
import { chordsLearned, useActivity, useProgress } from '@/lib/progress'
import { color } from '@/theme'

import { songChords } from '@/lib/songs'
const LEVEL = ['', 'Easy', 'Steady', 'Stretch']

export default function Songs() {
  const { profile, progress } = useProgress()
  const activity = useActivity()
  const known = chordsLearned(progress, lessons)
  const learned = activity.songsLearned[profile.instrument] ?? []
  const [filter, setFilter] = useState<'all' | 'ready' | 'learned'>('all')
  const ready = (s: Song) => songChords(s).every((c) => known.includes(c))
  const list = songs.filter((s) => (filter === 'ready' ? ready(s) : filter === 'learned' ? learned.includes(s.id) : true))

  return (
    <Screen>
      <Header title="Songs" />
      <T v="muted">Public domain songs and Encore originals. Each has a chord chart, a practice plan and a play-along.</T>
      <Row gap={8} style={{ marginTop: 16 }}>
        <Chip label="All" selected={filter === 'all'} onPress={() => setFilter('all')} />
        <Chip label="Chords I know" selected={filter === 'ready'} onPress={() => setFilter('ready')} />
        <Chip label="Learned" selected={filter === 'learned'} onPress={() => setFilter('learned')} />
      </Row>
      <View style={{ marginTop: 14 }}>
        {list.map((s, i) => (
          <Animated.View key={s.id} entering={FadeInDown.delay(40 * i)}>
            <Pressable accessibilityRole="button" accessibilityLabel={`${s.title}. Chords ${songChords(s).join(', ')}. ${s.bpm} BPM, ${LEVEL[s.difficulty]}${ready(s) ? '. You know these chords' : ''}${learned.includes(s.id) ? '. Learned' : ''}`} onPress={() => router.push(`/song/${s.id}`)} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 16, borderTopWidth: 1, borderTopColor: color.line, opacity: pressed ? 0.7 : 1 })}>
              <View style={{ flex: 1, gap: 4 }}>
                <T v="h3">{s.title}</T>
                <T v="small">
                  {songChords(s).join(' · ')} · {s.bpm} BPM
                </T>
                <Row gap={6}>
                  <Tag tone="gel" label={LEVEL[s.difficulty]!} />
                  {ready(s) && <Tag tone="amber" label="You know these chords" />}
                  {learned.includes(s.id) && <Tag label="Learned" />}
                </Row>
              </View>
              <Icon name="chevron" color={color.ink2} />
            </Pressable>
          </Animated.View>
        ))}
        {list.length === 0 && (
          <T v="muted" style={{ marginTop: 20 }}>
            {filter === 'learned' ? 'Songs you mark as learned will show up here.' : 'Finish a few chord lessons and songs you can play will show up here.'}
          </T>
        )}
      </View>
    </Screen>
  )
}
