import { mergeProgress, sameProgress } from '@/lib/progress/merge'
import { LocalProgressStore, type ProgressStore } from '@/lib/progress/store'
import type { ProgressState } from '@/lib/progress/types'

export type SyncStatus =
  | { kind: 'idle'; lastSyncedAt: string | null }
  | { kind: 'syncing'; lastSyncedAt: string | null }
  | { kind: 'offline'; lastSyncedAt: string | null }
  | { kind: 'error'; lastSyncedAt: string | null; message: string }
  /** The account was deleted on another device. */
  | { kind: 'gone'; lastSyncedAt: string | null }

export interface RemoteProgress {
  pull(): Promise<ProgressState | null>
  push(state: ProgressState, remote: ProgressState | null): Promise<void>
}

interface Options {
  local: LocalProgressStore
  remote: RemoteProgress
  onStatus?: (status: SyncStatus) => void
  isOnline?: () => boolean
  /** Wait this long after the last change before pushing. */
  debounceMs?: number
  /** On a device with no local copy yet, wait this long for the server before starting fresh. */
  firstLoadTimeoutMs?: number
}

/**
 * Offline-first progress for a signed-in learner.
 *
 * The device copy is always the one the app reads and writes, so practice
 * works with no connection. In the background the store pulls the server
 * copy, merges it with the device copy (no side loses work), saves the result
 * locally, tells the app if anything changed, and pushes what the server lacks.
 */
export class SyncedProgressStore implements ProgressStore {
  private listeners = new Set<(state: ProgressState) => void>()
  private running: Promise<void> | null = null
  private again = false
  private timer: ReturnType<typeof setTimeout> | null = null
  private lastSynced: ProgressState | null = null
  private lastSyncedAt: string | null = null
  private current: SyncStatus = { kind: 'idle', lastSyncedAt: null }
  private readonly isOnline: () => boolean
  private readonly debounceMs: number
  private readonly firstLoadTimeoutMs: number

  constructor(private readonly opts: Options) {
    this.isOnline = opts.isOnline ?? (() => typeof navigator === 'undefined' || navigator.onLine !== false)
    this.debounceMs = opts.debounceMs ?? 2000
    this.firstLoadTimeoutMs = opts.firstLoadTimeoutMs ?? 5000
  }

  async load(): Promise<ProgressState | null> {
    const local = await this.opts.local.load()
    if (local) {
      void this.sync()
      return local
    }
    // First sign-in on this device: give the server a moment so the app opens on
    // your real progress, not a blank profile.
    const first = this.sync()
    await Promise.race([first, new Promise((r) => setTimeout(r, this.firstLoadTimeoutMs))])
    return this.opts.local.load()
  }

  async save(state: ProgressState): Promise<void> {
    await this.opts.local.save(state)
    if (this.lastSynced && sameProgress(state, this.lastSynced)) return
    this.schedule()
  }

  async clear(): Promise<void> {
    if (this.timer) clearTimeout(this.timer)
    await this.opts.local.clear()
  }

  subscribe(listener: (state: ProgressState) => void): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  /** Push soon, collapsing a burst of changes into one sync. */
  schedule(): void {
    if (this.timer) clearTimeout(this.timer)
    this.timer = setTimeout(() => {
      this.timer = null
      void this.sync()
    }, this.debounceMs)
  }

  /** Stop timers; call when the learner signs out. */
  dispose(): void {
    if (this.timer) clearTimeout(this.timer)
    this.listeners.clear()
  }

  /** Pull, merge, save and push. Calls made while one is running are folded into one more run. */
  sync(): Promise<void> {
    if (this.running) {
      this.again = true
      return this.running
    }
    this.running = (async () => {
      try {
        do {
          this.again = false
          await this.syncOnce()
        } while (this.again)
      } finally {
        this.running = null
      }
    })()
    return this.running
  }

  /** The latest sync status. */
  get syncStatus(): SyncStatus {
    return this.current
  }

  private status(s: SyncStatus) {
    this.current = s
    this.opts.onStatus?.(s)
  }

  private async syncOnce(): Promise<void> {
    if (!this.isOnline()) {
      this.status({ kind: 'offline', lastSyncedAt: this.lastSyncedAt })
      return
    }
    this.status({ kind: 'syncing', lastSyncedAt: this.lastSyncedAt })
    try {
      const remote = await this.opts.remote.pull()
      if (!remote) {
        // pull() makes the profile on first sign-in, so a missing one means
        // it couldn't be made: the account is gone.
        this.status({ kind: 'gone', lastSyncedAt: this.lastSyncedAt })
        return
      }
      const local = await this.opts.local.load()
      const merged = local ? mergeProgress(local, remote) : remote
      if (!local || !sameProgress(local, merged)) {
        await this.opts.local.save(merged)
        for (const l of this.listeners) l(merged)
      }
      if (!sameProgress(remote, merged)) {
        await this.opts.remote.push(merged, remote)
      }
      this.lastSynced = merged
      this.lastSyncedAt = new Date().toISOString()
      this.status({ kind: 'idle', lastSyncedAt: this.lastSyncedAt })
    } catch (err) {
      const offline = !this.isOnline()
      this.status(
        offline
          ? { kind: 'offline', lastSyncedAt: this.lastSyncedAt }
          : { kind: 'error', lastSyncedAt: this.lastSyncedAt, message: err instanceof Error ? err.message : String(err) },
      )
    }
  }
}
