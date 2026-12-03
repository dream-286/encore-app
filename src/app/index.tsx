import { Redirect } from 'expo-router'
import { useProgress } from '@/lib/progress'

export default function Index() {
  const { profile } = useProgress()
  return <Redirect href={profile.onboarded ? '/today' : '/welcome'} />
}
