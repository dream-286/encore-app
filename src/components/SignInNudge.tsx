import { router } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import { AppState, Pressable, View } from 'react-native'
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useAccount } from '@/lib/account/AccountProvider'
import { accountsEnabled } from '@/lib/account/config'
import { useProgress } from '@/lib/progress'
import { color, space } from '@/theme'
import { Icon } from './Icon'
import { Button, Card, Row, T } from './ui'

/** First pop-up this long after the tabs open, so it doesn't land on top of the greeting. */
const FIRST_DELAY_MS = 20 * 1000
/** Then again every so often while the app is open. */
const REPEAT_MS = 15 * 60 * 1000
/** Each pop-up hides itself after this long. */
const VISIBLE_MS = 8 * 1000
/** Coming back to the app after at least this long away shows it straight away. */
const AWAY_MS = 60 * 1000
const BACK_DELAY_MS = 1500
/** Default bottom tab bar height, so the pop-up floats just above it. */
const TAB_BAR = 49

function useSignedOut() {
  const account = useAccount()
  return accountsEnabled && account.status === 'signed-out'
}

/**
 * A spotlight pop-up just above the tab bar for signed-out learners: shows a
 * little while after the app opens, again every 15 minutes, and when they come
 * back to the app with progress to save. It hides itself after a few seconds;
 * the × stops it until the app is next opened.
 */
export function SignInToast() {
  const signedOut = useSignedOut()
  const { progress, minutesToday } = useProgress()
  const insets = useSafeAreaInsets()
  const [visible, setVisible] = useState(false)
  const [closed, setClosed] = useState(false)
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const active = signedOut && !closed
  const started = progress.completedLessons.length > 0 || minutesToday > 0
  const startedRef = useRef(started)
  startedRef.current = started

  useEffect(() => {
    if (!active) {
      setVisible(false)
      return
    }
    const timers: Array<ReturnType<typeof setTimeout>> = []
    const show = () => {
      setVisible(true)
      if (hideTimer.current) clearTimeout(hideTimer.current)
      hideTimer.current = setTimeout(() => setVisible(false), VISIBLE_MS)
    }
    timers.push(setTimeout(show, FIRST_DELAY_MS))
    const every = setInterval(show, REPEAT_MS)

    // Phones give no moment to speak as the app closes, so the reminder comes
    // when they return to it, if there's progress that isn't backed up yet.
    let leftAt = 0
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') {
        leftAt = Date.now()
        setVisible(false)
      } else if (leftAt && Date.now() - leftAt >= AWAY_MS && startedRef.current) {
        timers.push(setTimeout(show, BACK_DELAY_MS))
      }
    })
    return () => {
      timers.forEach(clearTimeout)
      clearInterval(every)
      if (hideTimer.current) clearTimeout(hideTimer.current)
      sub.remove()
    }
  }, [active])

  if (!active || !visible) return null
  return (
    <Animated.View
      entering={FadeInDown.duration(300)}
      exiting={FadeOutDown.duration(250)}
      pointerEvents="box-none"
      style={{ position: 'absolute', left: space.gutter, right: space.gutter, bottom: insets.bottom + TAB_BAR + 12 }}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          paddingRight: 6,
          borderRadius: 16,
          borderWidth: 1,
          borderColor: 'rgba(255,61,127,0.45)',
          // Solid card colour under the pink tint so the screen behind doesn't show through.
          backgroundColor: '#2A1221',
          shadowColor: '#000',
          shadowOpacity: 0.5,
          shadowRadius: 16,
          shadowOffset: { width: 0, height: 6 },
          elevation: 10,
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Sign in to back up your progress"
          onPress={() => {
            setVisible(false)
            router.push('/account')
          }}
          style={({ pressed }) => ({ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingLeft: 14, paddingRight: 4, opacity: pressed ? 0.75 : 1 })}
        >
          <View style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: color.spotTint }}>
            <Icon name="cloud" size={19} color={color.spotSoft} />
          </View>
          <View style={{ flex: 1 }}>
            <T style={{ fontWeight: '700', fontSize: 15 }}>{started ? 'Back up your progress' : 'Save your progress'}</T>
            <T v="small" style={{ marginTop: 1 }}>
              {started ? 'It’s only on this phone. Sign in to keep it safe.' : 'Sign in to keep your streak on any device.'}
            </T>
          </View>
          <T style={{ color: color.spotSoft, fontWeight: '700', fontSize: 15 }}>Sign in</T>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Not now"
          hitSlop={8}
          onPress={() => setClosed(true)}
          style={({ pressed }) => ({ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? 'rgba(255,255,255,0.08)' : 'transparent' })}
        >
          <Icon name="close" size={16} color={color.ink2} />
        </Pressable>
      </View>
    </Animated.View>
  )
}

/** Top of Profile: where the learner looks for their account, so it can't be missed. */
export function SignInCard() {
  const signedOut = useSignedOut()
  if (!signedOut) return null
  return (
    <Card tint="spot" style={{ marginTop: 20, padding: 18 }}>
      <Row gap={10}>
        <Icon name="cloud" size={20} color={color.spotSoft} />
        <T v="h3" style={{ flex: 1 }}>
          Keep your progress safe
        </T>
      </Row>
      <T v="muted" style={{ marginTop: 6 }}>
        Right now it’s saved only on this phone. Sign in to back up your streak, lessons and badges, and pick up on the web or another phone.
      </T>
      <Button icon="signin" label="Sign in or create an account" style={{ marginTop: 14 }} onPress={() => router.push('/account')} />
    </Card>
  )
}
