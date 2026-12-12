/**
 * The character at the centre of the streak and goal celebrations. Kept in
 * its own file so a new mascot can replace Pip here without touching the
 * choreography: it gets a size (the width; height may be up to 1.2x) and
 * should cheer on its own when mounted, and sit still with reduce motion.
 */
import { Pip } from '@/components/Pip'

export const MASCOT_SIZE = 124

export function CelebrationMascot({ size = MASCOT_SIZE }: { size?: number }) {
  return <Pip mood="cheer" size={size} />
}
