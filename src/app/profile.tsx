import { router, type Href } from 'expo-router'
import { useState } from 'react'
import { Pressable, Switch, View } from 'react-native'
import Animated, { ZoomIn } from 'react-native-reanimated'
import { MyAvatar } from '@/components/Avatar'
import { BackHeader } from '@/components/Header'
import { Icon, type IconName } from '@/components/Icon'
import { InstrumentArt } from '@/components/InstrumentArt'
import { SignInCard } from '@/components/SignInNudge'
import { ReminderSetting } from '@/components/settings/ReminderSetting'
import { Card, Row, Screen, T } from '@/components/ui'
import { badges, curricula, getInstrument, lessons, type Badge } from '@/data'
import { useAccount } from '@/lib/account/AccountProvider'
import { useSyncNote } from '@/lib/account/syncNote'
import { setHapticsEnabled, useHapticsEnabled } from '@/lib/haptics'
import { addDays, chordsLearned, currentLevelIndex, dayKey, parseDay, REST_DAY_MAX, useProgress, type InstrumentProgress } from '@/lib/progress'
import { color } from '@/theme'

const WEEKS = 12
const BADGE_ICON: Record<Badge['icon'], IconName> = { note: 'note', flame: 'flame', star: 'star', clock: 'clock', path: 'path', moon: 'moon', song: 'songs' }

function calendar(p: InstrumentProgress, today: string) {
  const dow = (parseDay(today).getDay() + 6) % 7
  const start = addDays(today, -dow - (WEEKS - 1) * 7)
  return Array.from({ length: WEEKS * 7 }, (_, i) => {
    const day = addDays(start, i)
    return { day, minutes: p.practiceLog[day] ?? 0, rest: p.restDaysUsed.includes(day), future: day > today, today: day === today }
  })
}

export default function Profile() {
  const { profile, progress, streak, longest } = useProgress()
  const account = useAccount()
  const syncNote = useSyncNote()
  const [signingOut, setSigningOut] = useState(false)
  const instrument = getInstrument(profile.instrument)
  const curriculum = curricula[profile.instrument]
  const totalLessons = curriculum?.levels.reduce((n, l) => n + l.lessons.length, 0) ?? 0
  const minutes = Object.values(progress.practiceLog).reduce((a, b) => a + b, 0)
  const days = calendar(progress, dayKey(new Date()))
  const known = chordsLearned(progress, lessons)
  const levelIndex = curriculum ? currentLevelIndex(curriculum, progress, profile.startingLevel) : 0
  const goal = profile.dailyMinutes
  const levelBadges = new Set((curriculum?.levels ?? []).flatMap((l) => (l.badge ? [l.badge] : [])))
  const shown = badges.filter((b) => !b.id.startsWith('level-') || levelBadges.has(b.id))
  const earnedCount = shown.filter((b) => progress.badges.includes(b.id)).length

  const stats = [
    { label: 'Current streak', value: `${streak} ${streak === 1 ? 'day' : 'days'}`, hot: true },
    { label: 'Longest streak', value: `${longest} ${longest === 1 ? 'day' : 'days'}` },
    { label: 'Practice time', value: `${Math.floor(minutes / 60)}h ${minutes % 60}m` },
    { label: 'Lessons done', value: `${progress.completedLessons.length} / ${totalLessons}` },
    { label: 'Chords learned', value: String(known.length) },
    { label: 'Level', value: String(levelIndex + 1) },
  ]

  const settings: Array<[string, string, Href]> = [
    ['Name', profile.name.trim() || 'Add your name', '/welcome?step=0'],
    ['Daily goal', `${goal} min`, '/welcome?step=4'],
    ['Instrument', instrument.name, '/welcome?step=1'],
    ['Starting level', { new: 'New to it', some: 'A few chords', songs: 'Plays songs' }[profile.startingLevel], '/welcome?step=2'],
    ['Goals', profile.goals.length ? `${profile.goals.length} chosen` : 'None yet', '/welcome?step=3'],
  ]

  return (
    <Screen>
      <BackHeader />
      <Row gap={16}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Change your avatar"
          onPress={() => router.push('/avatar')}
          style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.95 : 1 }] })}
        >
          <View style={{ width: 84, height: 84, borderRadius: 42, borderWidth: 2, borderColor: color.spot, alignItems: 'center', justifyContent: 'center', shadowColor: color.spot, shadowOpacity: 0.6, shadowRadius: 16, shadowOffset: { width: 0, height: 0 }, elevation: 8, backgroundColor: color.stage }}>
            <MyAvatar size={76} />
          </View>
          <View style={{ position: 'absolute', right: -2, bottom: -2, width: 30, height: 30, borderRadius: 15, borderWidth: 2, borderColor: color.stage, backgroundColor: color.amber, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="edit" size={15} color={color.stage} />
          </View>
        </Pressable>
        <View style={{ flex: 1 }}>
          <T v="h1">{profile.name || 'You'}</T>
          <Row gap={6}>
            <InstrumentArt id={instrument.id} size={18} />
            <T v="small">
              {instrument.name} · Level {levelIndex + 1}
            </T>
          </Row>
        </View>
      </Row>

      <SignInCard />

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 20, borderTopWidth: 1, borderTopColor: color.line }}>
        {stats.map((s) => (
          <View key={s.label} accessible accessibilityLabel={`${s.label}: ${s.value}`} style={{ width: '50%', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: color.line }}>
            <T v="label">{s.label}</T>
            <T v="num" style={{ fontSize: 26, lineHeight: 32, color: s.hot ? color.spotSoft : color.ink }}>
              {s.value}
            </T>
          </View>
        ))}
      </View>

      <Row style={{ justifyContent: 'space-between', marginTop: 28 }}>
        <T v="h3">Practice streak</T>
        <T v="small">Last {WEEKS} weeks</T>
      </Row>
      <Row
        gap={3}
        style={{ marginTop: 12, alignItems: 'flex-start' }}
        accessible
        accessibilityLabel={`Last ${WEEKS} weeks: practised on ${days.filter((d) => d.minutes > 0).length} days, reached your goal on ${days.filter((d) => d.minutes >= goal).length}, rest days on ${days.filter((d) => d.rest).length}`}
      >
        {Array.from({ length: WEEKS }, (_, w) => (
          <View key={w} style={{ flex: 1, gap: 3 }}>
            {days.slice(w * 7, w * 7 + 7).map((d) => (
              <View
                key={d.day}
                style={{
                  aspectRatio: 1,
                  borderRadius: 3,
                  opacity: d.future ? 0 : 1,
                  borderWidth: d.today ? 2 : d.rest ? 1 : 0,
                  borderColor: d.today ? color.spot : 'rgba(76,201,240,0.6)',
                  backgroundColor: d.rest ? 'rgba(76,201,240,0.25)' : d.minutes >= goal ? 'rgba(255,177,61,0.8)' : d.minutes > 0 ? 'rgba(255,177,61,0.35)' : 'rgba(255,255,255,0.05)',
                }}
              />
            ))}
          </View>
        ))}
      </Row>
      <Row gap={14} style={{ marginTop: 10, flexWrap: 'wrap' }}>
        {[
          ['rgba(255,255,255,0.05)', 'No practice'],
          ['rgba(255,177,61,0.35)', 'Some'],
          ['rgba(255,177,61,0.8)', `${goal}-min goal`],
          ['rgba(76,201,240,0.25)', 'Rest day'],
        ].map(([bg, label]) => (
          <Row key={label} gap={6}>
            <View style={{ width: 12, height: 12, borderRadius: 3, backgroundColor: bg }} />
            <T v="small" style={{ fontSize: 12 }}>
              {label}
            </T>
          </Row>
        ))}
      </Row>
      <Card tint="gel" style={{ marginTop: 16, flexDirection: 'row', gap: 12, padding: 16 }}>
        <Icon name="moon" color={color.gel} />
        <T style={{ flex: 1, fontSize: 15 }}>
          <T style={{ fontWeight: '700', fontSize: 15 }}>
            {progress.restDaysAvailable} of {REST_DAY_MAX} rest days ready.{' '}
          </T>
          <T v="muted">If you miss a day, a rest day keeps your streak alive. You earn one for every 7 days in a row.</T>
        </T>
      </Card>

      <Row style={{ justifyContent: 'space-between', marginTop: 28 }}>
        <T v="h3">Badges</T>
        <T v="small">
          {earnedCount} of {shown.length} earned
        </T>
      </Row>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 12 }}>
        {shown.map((b, i) => {
          const earned = progress.badges.includes(b.id)
          return (
            <View key={b.id} accessible accessibilityLabel={`${b.name} badge, ${earned ? 'earned' : 'not earned yet'}. ${b.description}`} style={{ width: '48%', alignItems: 'center', gap: 4, padding: 14, borderRadius: 16, borderWidth: 1, borderColor: earned ? 'rgba(255,177,61,0.4)' : color.line, backgroundColor: earned ? color.amberTint : 'transparent', opacity: earned ? 1 : 0.7 }}>
              <Animated.View entering={earned ? ZoomIn.delay(80 * i) : undefined} style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: earned ? color.amber : 'transparent', borderWidth: earned ? 0 : 1, borderColor: color.line }}>
                <Icon name={earned ? BADGE_ICON[b.icon] : 'star'} color={earned ? color.stage : color.ink2} />
              </Animated.View>
              <T style={{ fontWeight: '700', fontSize: 14, textAlign: 'center' }}>{b.name}</T>
              <T v="small" style={{ textAlign: 'center', fontSize: 12 }}>
                {b.description}
              </T>
            </View>
          )
        })}
      </View>

      <T v="h3" style={{ marginTop: 28 }}>
        Settings
      </T>
      <View style={{ marginTop: 8 }}>
        <Pressable onPress={() => router.push('/avatar')} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 58, borderTopWidth: 1, borderTopColor: color.line, opacity: pressed ? 0.7 : 1 })}>
          <T style={{ flex: 1 }}>Avatar</T>
          <MyAvatar size={34} />
          <T v="muted">Change</T>
          <Icon name="chevron" size={16} color={color.ink2} />
        </Pressable>
        {settings.map(([label, value, to]) => (
          <Pressable key={label} accessibilityRole="button" accessibilityLabel={`${label}: ${value}. Change`} onPress={() => router.push(to)} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', minHeight: 54, borderTopWidth: 1, borderTopColor: color.line, opacity: pressed ? 0.7 : 1 })}>
            <T style={{ flex: 1 }}>{label}</T>
            <T v="muted">{value}</T>
            <Icon name="chevron" size={16} color={color.ink2} />
          </Pressable>
        ))}
        <ReminderSetting />
        <HapticsSetting />
        <Pressable accessibilityRole="button" accessibilityLabel="Practice journal" onPress={() => router.push('/journal')} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 54, borderTopWidth: 1, borderTopColor: color.line, opacity: pressed ? 0.7 : 1 })}>
          <Icon name="journal" size={20} color={color.amber} />
          <T style={{ flex: 1 }}>Practice journal</T>
          <Icon name="chevron" size={16} color={color.ink2} />
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={`Account. ${syncNote}`} onPress={() => router.push('/account')} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, borderTopWidth: 1, borderTopColor: color.line, opacity: pressed ? 0.7 : 1 })}>
          <Icon name="cloud" size={20} color={color.gel} />
          <View style={{ flex: 1 }}>
            <T>Account</T>
            <T v="small">{syncNote}</T>
          </View>
          <Icon name="chevron" size={16} color={color.ink2} />
        </Pressable>
        {account.status === 'signed-in' && (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: signingOut, busy: signingOut }}
            disabled={signingOut}
            onPress={async () => {
              setSigningOut(true)
              try {
                await account.signOut()
              } finally {
                setSigningOut(false)
              }
            }}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 54, borderTopWidth: 1, borderTopColor: color.line }}
          >
            <Icon name="signout" size={20} color={color.spotSoft} />
            <T style={{ color: color.spotSoft }}>{signingOut ? 'Signing out…' : 'Sign out'}</T>
          </Pressable>
        )}
      </View>
    </Screen>
  )
}

/** Vibration on note taps, kept on this phone. */
function HapticsSetting() {
  const on = useHapticsEnabled()
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 54, borderTopWidth: 1, borderTopColor: color.line }}>
      <T style={{ flex: 1 }}>Vibrate on note taps</T>
      <Switch
        accessibilityLabel="Vibrate on note taps"
        value={on}
        onValueChange={setHapticsEnabled}
        trackColor={{ true: color.spot, false: color.line }}
        thumbColor={color.ink}
      />
    </View>
  )
}
