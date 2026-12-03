import type { ProgressState } from './types'

/**
 * Where progress lives. The app only talks to this interface, so moving from
 * on-device storage to Supabase means adding a second implementation
 * (for example SupabaseProgressStore) and choosing it in ProgressProvider.
 */
export interface ProgressStore {
  load(): Promise<ProgressState | null>
  save(state: ProgressState): Promise<void>
  clear(): Promise<void>
  /**
   * Optional: stores that sync can report a newer state that arrived from
   * elsewhere (another device). Returns an unsubscribe function.
   */
  subscribe?(listener: (state: ProgressState) => void): () => void
}

/** Progress kept on this device when nobody is signed in. */
export const GUEST_PROGRESS_KEY = 'encore.progress.v1'
/** A signed-in learner's copy on this device, so the app works offline. */
export const userProgressKey = (userId: string) => `encore.progress.v1.user.${userId}`

type KeyValueStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

/** Saves progress in this browser only. Nothing leaves the device. */
export class LocalProgressStore implements ProgressStore {
  constructor(
    private readonly storage: KeyValueStorage | null = safeLocalStorage(),
    private readonly key: string = GUEST_PROGRESS_KEY,
  ) {}

  async load(): Promise<ProgressState | null> {
    try {
      const raw = this.storage?.getItem(this.key)
      if (!raw) return null
      const parsed = JSON.parse(raw) as ProgressState
      return parsed.version === 1 ? parsed : null
    } catch {
      return null
    }
  }

  async save(state: ProgressState): Promise<void> {
    try {
      this.storage?.setItem(this.key, JSON.stringify(state))
    } catch {
      // Private mode or full storage: progress stays in memory for this visit.
    }
  }

  async clear(): Promise<void> {
    try {
      this.storage?.removeItem(this.key)
    } catch {
      /* ignore */
    }
  }
}

export function safeLocalStorage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    return null
  }
}
