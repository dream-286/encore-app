import { useSSO } from '@clerk/expo'
import { useHostedAuth } from '@clerk/expo/hosted-auth'
import * as AuthSession from 'expo-auth-session'
import { router } from 'expo-router'
import * as WebBrowser from 'expo-web-browser'
import { useEffect, useState } from 'react'
import { Alert, View } from 'react-native'
import { BackHeader } from '@/components/Header'
import { Icon } from '@/components/Icon'
import { Pip } from '@/components/Pip'
import { Button, Card, Row, Screen, T } from '@/components/ui'
import { useAccount } from '@/lib/account/AccountProvider'
import { accountsEnabled } from '@/lib/account/config'
import { useSyncNote } from '@/lib/account/syncNote'
import { color } from '@/theme'

// Lets the sign-in browser hand control back to the app on Android.
WebBrowser.maybeCompleteAuthSession()

/** Warm up the Android browser so the sign-in sheet opens quickly. */
function useWarmUpBrowser() {
  useEffect(() => {
    void WebBrowser.warmUpAsync().catch(() => {})
    return () => void WebBrowser.coolDownAsync().catch(() => {})
  }, [])
}

function SignIn() {
  useWarmUpBrowser()
  const { startSSOFlow } = useSSO()
  const { startHostedAuth } = useHostedAuth()
  const [busy, setBusy] = useState<'google' | 'email' | null>(null)
  const [error, setError] = useState<string | null>(null)

  const google = async () => {
    setBusy('google')
    setError(null)
    try {
      const { createdSessionId, setActive } = await startSSOFlow({ strategy: 'oauth_google', redirectUrl: AuthSession.makeRedirectUri({ scheme: 'encore', path: 'account' }) })
      if (createdSessionId) {
        await setActive?.({ session: createdSessionId })
        router.back()
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Sign-in didn’t finish. Try again.')
    } finally {
      setBusy(null)
    }
  }

  const email = async () => {
    setBusy('email')
    setError(null)
    try {
      const { createdSessionId } = await startHostedAuth({ mode: 'sign-in' })
      if (createdSessionId) router.back()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Sign-in didn’t finish. Try again.')
    } finally {
      setBusy(null)
    }
  }

  return (
    <>
      <Card style={{ marginTop: 20 }}>
        <T v="h2">Keep your practice safe</T>
        <T v="muted" style={{ marginTop: 8 }}>
          Sign in to back up your streak, lessons and badges, and carry on from the Encore website or another phone. New here? The same buttons make your account.
        </T>
        <View style={{ gap: 10, marginTop: 18 }}>
          <Button icon="signin" label={busy === 'google' ? 'Opening Google…' : 'Continue with Google'} disabled={busy !== null} onPress={() => void google()} />
          <Button kind="outline" label={busy === 'email' ? 'Opening…' : 'Use my email'} disabled={busy !== null} onPress={() => void email()} />
        </View>
        <T v="small" style={{ marginTop: 12 }}>
          Email works with a password or a one-time code.
        </T>
        {error && (
          <T v="small" style={{ marginTop: 10, color: color.gel }}>
            {error}
          </T>
        )}
      </Card>
      <T v="small" style={{ marginTop: 16 }}>
        What you've practised on this phone so far moves into your account when you sign in.
      </T>
    </>
  )
}

function SignedIn() {
  const account = useAccount()
  const syncNote = useSyncNote()
  const [busy, setBusy] = useState(false)

  const confirmDelete = () =>
    Alert.alert('Delete your account?', 'This removes your account and all your progress, everywhere, for good.', [
      { text: 'Keep it', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          setBusy(true)
          try {
            await account.deleteAccount()
            router.replace('/welcome')
          } catch (e) {
            Alert.alert('Couldn’t delete the account', e instanceof Error ? e.message : 'Try again in a moment.')
          } finally {
            setBusy(false)
          }
        },
      },
    ])

  return (
    <>
      <Card style={{ marginTop: 20 }}>
        <T v="label">Signed in as</T>
        <T style={{ marginTop: 4, fontWeight: '700' }}>{account.email ?? 'Your account'}</T>
        <Row gap={10} style={{ marginTop: 14 }}>
          <Icon name="cloud" color={color.gel} />
          <T v="muted" style={{ flex: 1 }}>
            {syncNote}
          </T>
        </Row>
        <Button small kind="quiet" label="Sync now" style={{ marginTop: 12, alignSelf: 'flex-start' }} onPress={account.syncNow} />
      </Card>
      <View style={{ gap: 10, marginTop: 20 }}>
        <Button
          kind="outline"
          icon="signout"
          label={busy ? 'Signing out…' : 'Sign out'}
          disabled={busy}
          onPress={async () => {
            setBusy(true)
            try {
              await account.signOut()
            } finally {
              setBusy(false)
            }
          }}
        />
        <Button kind="quiet" label="Delete account" disabled={busy} onPress={confirmDelete} />
      </View>
    </>
  )
}

export default function Account() {
  const account = useAccount()
  return (
    <Screen>
      <BackHeader />
      <Row gap={14}>
        <Pip size={56} mood="calm" />
        <T v="h1" style={{ flex: 1 }}>
          Account
        </T>
      </Row>
      {!accountsEnabled ? (
        <Card style={{ marginTop: 20 }}>
          <T v="h3">Sign-in isn't set up in this build</T>
          <T v="muted" style={{ marginTop: 8 }}>
            Progress is saved on this phone. To switch accounts on, add the Clerk and Supabase keys to .env (see the README) and restart Expo.
          </T>
        </Card>
      ) : account.status === 'signed-in' ? (
        <SignedIn />
      ) : account.status === 'loading' ? (
        <T v="muted" style={{ marginTop: 20 }}>
          Checking your account…
        </T>
      ) : (
        <SignIn />
      )}
    </Screen>
  )
}
