import { useMemo } from 'react'
import { useAccount } from '@/lib/account/AccountProvider'
import { useProgress } from '@/lib/progress'
import { avatarFor, randomSeed, type AvatarConfig } from './avatar'

const GUEST_SEED_KEY = 'encore.avatarSeed.v1'

/** A random seed kept on this device, so a guest's avatar stays the same between visits. */
function guestSeed(): string {
  try {
    const saved = localStorage.getItem(GUEST_SEED_KEY)
    if (saved) return saved
    const seed = randomSeed()
    localStorage.setItem(GUEST_SEED_KEY, seed)
    return seed
  } catch {
    return 'encore-guest'
  }
}

/**
 * The learner's avatar. Until they pick one it's random, seeded by their
 * account (so it's the same on every device they sign in on) or, for a guest,
 * by a seed kept on this device.
 */
export function useAvatar(): AvatarConfig {
  const { profile } = useProgress()
  const { userId } = useAccount()
  return useMemo(() => avatarFor(profile.avatar, userId ?? guestSeed()), [profile.avatar, userId])
}
