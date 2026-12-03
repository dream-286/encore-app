import { router } from 'expo-router'
import { useAccount } from '@/lib/account/AccountProvider'
import { accountsEnabled } from '@/lib/account/config'
import { useProgress } from '@/lib/progress'
import { Button, Card, T } from './ui'

/** After the first lesson, a gentle card suggesting an account so progress is safe. */
export function SignInNudge() {
  const account = useAccount()
  const { progress } = useProgress()
  if (!accountsEnabled || account.status !== 'signed-out' || progress.completedLessons.length === 0) return null
  return (
    <Card style={{ marginTop: 18 }}>
      <T v="h3">Keep your progress safe</T>
      <T v="muted" style={{ marginTop: 6 }}>
        Sign in to back up your streak and lessons, and pick up on the web or another phone.
      </T>
      <Button kind="outline" icon="signin" label="Sign in or create an account" style={{ marginTop: 14 }} onPress={() => router.push('/account')} />
    </Card>
  )
}
