import { dismissCelebration, useCelebration } from '@/lib/celebrations'
import { Celebration } from './Celebration'

/** Shows the waiting streak or goal celebration over whatever screen is up. */
export function CelebrationHost() {
  const c = useCelebration()
  if (!c) return null
  return <Celebration key={c.id} data={c} onDone={dismissCelebration} />
}
