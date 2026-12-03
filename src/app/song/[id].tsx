import { router, useLocalSearchParams } from 'expo-router'
import { View } from 'react-native'
import { BackHeader } from '@/components/Header'
import { ChordCard } from '@/components/music/ChordCard'
import { PlayAlong } from '@/components/music/PlayAlong'
import { Button, Card, Row, Screen, T } from '@/components/ui'
import { getChord, songs } from '@/data'
import { toggleSongLearned, useActivity, usePracticeLog, useProgress } from '@/lib/progress'
import { color } from '@/theme'
import { songChords } from '@/lib/songs'

export default function SongScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const song = songs.find((s) => s.id === id)
  const { profile } = useProgress()
  const activity = useActivity()
  const log = usePracticeLog()
  if (!song) {
    return (
      <Screen>
        <BackHeader />
        <T v="h2">Song not found</T>
        <Button label="All songs" onPress={() => router.replace('/songs')} />
      </Screen>
    )
  }
  const chords = songChords(song).filter((c) => getChord(profile.instrument, c))
  const bars = song.sections.flatMap((s) => s.bars)
  const learned = (activity.songsLearned[profile.instrument] ?? []).includes(song.id)

  return (
    <Screen>
      <BackHeader />
      <T v="label">
        Key of {song.key} · {song.bpm} BPM · {song.beatsPerBar}/4
      </T>
      <T v="h1" style={{ marginTop: 6 }}>
        {song.title}
      </T>
      <T v="small" style={{ marginTop: 4 }}>
        {song.source}
      </T>
      <T v="muted" style={{ marginTop: 12 }}>
        {song.about}
      </T>

      <T v="h3" style={{ marginTop: 24 }}>
        Chords
      </T>
      <Row gap={4} style={{ flexWrap: 'wrap', marginTop: 8 }}>
        {chords.map((c) => (
          <ChordCard key={c} instrument={profile.instrument} name={c} size="sm" hear={false} />
        ))}
      </Row>

      <T v="h3" style={{ marginTop: 20 }}>
        Chart
      </T>
      <T v="small">One box per bar.</T>
      <View style={{ marginTop: 10, gap: 14 }}>
        {song.sections.map((sec, k) => (
          <View key={`${sec.name}-${k}`}>
            <T v="label">{sec.name}</T>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 6, borderLeftWidth: 1, borderTopWidth: 1, borderColor: color.line }}>
              {sec.bars.map((b, i) => (
                <View key={i} style={{ width: '25%', height: 52, alignItems: 'center', justifyContent: 'center', borderRightWidth: 1, borderBottomWidth: 1, borderColor: color.line }}>
                  <T v="display" style={{ fontSize: 22, lineHeight: 26 }}>
                    {b}
                  </T>
                </View>
              ))}
            </View>
          </View>
        ))}
      </View>

      <Card style={{ marginTop: 24 }}>
        <T v="h3">Play along</T>
        <T v="small" style={{ marginTop: 4 }}>
          Start slow. Speed up once the changes feel easy.
        </T>
        <PlayAlong
          instrument={profile.instrument}
          chords={bars}
          bpm={Math.max(50, Math.round(song.bpm * 0.75))}
          beatsPerChord={song.beatsPerBar}
          beatsPerBar={song.beatsPerBar}
          pattern={song.pattern}
          rounds={1}
          onStop={(s) => log('song', song.title, s, song.id)}
        />
      </Card>

      <Button
        kind={learned ? 'outline' : 'primary'}
        icon={learned ? 'check' : 'star'}
        label={learned ? 'Learned' : 'Mark as learned'}
        style={{ marginTop: 20 }}
        onPress={() => toggleSongLearned(profile.instrument, song.id)}
      />
    </Screen>
  )
}
