import { useAccount } from './AccountProvider'

function ago(iso: string | null) {
  if (!iso) return ''
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000)
  return mins < 1 ? 'just now' : mins < 60 ? `${mins} min ago` : `${Math.round(mins / 60)} h ago`
}

/** One line on where progress is kept, for Profile and Account. */
export function useSyncNote(): string {
  const { status, sync } = useAccount()
  if (status === 'off') return 'Saved on this phone'
  if (status !== 'signed-in') return 'Saved on this phone. Sign in to back it up'
  if (!sync) return 'Synced to your account'
  switch (sync.kind) {
    case 'syncing':
      return 'Syncing…'
    case 'offline':
      return 'Offline. Saved on this phone, syncs when you’re back online'
    case 'error':
      return 'Couldn’t sync just now. Your progress is safe on this phone'
    case 'gone':
      return 'This account was deleted on another device'
    default:
      return sync.lastSyncedAt ? `Synced ${ago(sync.lastSyncedAt)}` : 'Synced to your account'
  }
}
