import { router } from 'expo-router'
import { useState } from 'react'
import { Pressable, View } from 'react-native'
import Animated, { FadeInDown } from 'react-native-reanimated'
import { useAccount } from '@/lib/account/AccountProvider'
import { accountsEnabled } from '@/lib/account/config'
import { safeLocalStorage } from '@/lib/progress/store'
import { useProgress } from '@/lib/progress'
import { color } from '@/theme'
import { Icon } from './Icon'
import { Button, Card, Row, T } from './ui'

const DISMISSED_KEY = 'encore.signInNudgeDismissedAt'
/** "Not now" quiets the Today banner for this long. Profile always shows it. */
const SNOOZE_MS = 7 * 24 * 60 * 60 * 1000

function snoozed(): boolean {
  try {
    const at = Number(safeLocalStorage()?.getItem(DISMISSED_KEY) ?? 0)
    return at > 0 && Date.now() - at < SNOOZE_MS
  } catch {
    return false
  }
}

function snooze() {
  try {
    safeLocalStorage()?.setItem(DISMISSED_KEY, String(Date.now()))
  } catch {
    /* storage blocked: the banner just comes back next time */
  }
}

function useSignedOut() {
  const account = useAccount()
  return accountsEnabled && account.status === 'signed-out'
}

/**
 * Today, right under the greeting: a slim spotlight banner telling a signed-out
 * learner their progress lives only on this phone. "Not now" hides it for a week.
 */
export function SignInBanner() {
  const signedOut = useSignedOut()
  const { progress } = useProgress()
  const [hidden, setHidden] = useState(snoozed)
  if (!signedOut || hidden) return null
  const started = progress.completedLessons.length > 0
  return (
    <Animated.View entering={FadeInDown.duration(350)} style={{ marginBottom: 18 }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          paddingRight: 6,
          borderRadius: 16,
          borderWidth: 1,
          borderColor: 'rgba(255,61,127,0.35)',
          backgroundColor: 'rgba(255,61,127,0.09)',
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Sign in to back up your progress"
          onPress={() => router.push('/account')}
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
          onPress={() => {
            snooze()
            setHidden(true)
          }}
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
