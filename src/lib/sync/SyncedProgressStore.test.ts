import { describe, expect, it, vi } from 'vitest'
import { defaultProgress, emptyInstrumentProgress } from '@/lib/progress/defaults'
import { mergeProgress } from '@/lib/progress/merge'
import { LocalProgressStore } from '@/lib/progress/store'
import type { ProgressState } from '@/lib/progress/types'
import { SyncedProgressStore, type RemoteProgress, type SyncStatus } from './SyncedProgressStore'

function memoryStorage() {
  const m = new Map<string, string>()
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) }
}

function withPractice(log: Record<string, number>, name = 'Mia'): ProgressState {
  const s = defaultProgress(new Date(2026, 10, 1))
  return {
    ...s,
    profile: { ...s.profile, name, onboarded: true, updatedAt: '2026-11-01T00:00:00Z' },
    byInstrument: { ukulele: { ...emptyInstrumentProgress(), practiceLog: log } },
  }
}

/** A pretend server that merges pushes the way the database does. */
function fakeServer(initial: ProgressState | null) {
  let data = initial
  const remote: RemoteProgress & { data(): ProgressState | null; pushes: number } = {
    pushes: 0,
    data: () => data,
    pull: vi.fn(async () => (data ? structuredClone(data) : null)),
    push: vi.fn(async (state: ProgressState) => {
      remote.pushes++
      data = data ? mergeProgress(data, state) : structuredClone(state)
    }),
  }
  return remote
}

function setup(local: ProgressState | null, server: ProgressState | null, online = true) {
  const localStore = new LocalProgressStore(memoryStorage(), 'test')
  if (local) void localStore.save(local)
  const remote = fakeServer(server)
  const statuses: SyncStatus['kind'][] = []
  const store = new SyncedProgressStore({
    local: localStore,
    remote,
    debounceMs: 10,
    firstLoadTimeoutMs: 50,
    isOnline: () => online,
    onStatus: (s) => statuses.push(s.kind),
  })
  return { store, remote, localStore, statuses }
}

describe('SyncedProgressStore', () => {
  it('opens on the device copy straight away, then merges in the server copy', async () => {
    const { store, remote, statuses } = setup(withPractice({ '2026-11-27': 10 }), withPractice({ '2026-11-26': 5 }))
    const seen: ProgressState[] = []
    store.subscribe((s) => seen.push(s))
    const loaded = await store.load()
    expect(loaded!.byInstrument.ukulele!.practiceLog).toEqual({ '2026-11-27': 10 })
    await store.sync()
    expect(seen.at(-1)!.byInstrument.ukulele!.practiceLog).toEqual({ '2026-11-26': 5, '2026-11-27': 10 })
    expect(remote.data()!.byInstrument.ukulele!.practiceLog).toEqual({ '2026-11-26': 5, '2026-11-27': 10 })
    expect(statuses).toContain('idle')
  })

  it('on a new device, waits for the server before opening', async () => {
    const { store } = setup(null, withPractice({ '2026-11-26': 5 }))
    const loaded = await store.load()
    expect(loaded!.profile.name).toBe('Mia')
    expect(loaded!.byInstrument.ukulele!.practiceLog).toEqual({ '2026-11-26': 5 })
  })

  it('keeps working offline and pushes once back online', async () => {
    let online = false
    const localStore = new LocalProgressStore(memoryStorage(), 'test')
    const remote = fakeServer(withPractice({}))
    const statuses: string[] = []
    const store = new SyncedProgressStore({ local: localStore, remote, debounceMs: 5, isOnline: () => online, onStatus: (s) => statuses.push(s.kind) })
    await store.save(withPractice({ '2026-11-28': 15 }))
    await store.sync()
    expect(statuses.at(-1)).toBe('offline')
    expect(remote.pushes).toBe(0)
    expect((await localStore.load())!.byInstrument.ukulele!.practiceLog).toEqual({ '2026-11-28': 15 })
    online = true
    await store.sync()
    expect(remote.data()!.byInstrument.ukulele!.practiceLog).toEqual({ '2026-11-28': 15 })
  })

  it('does not push when nothing changed', async () => {
    const same = withPractice({ '2026-11-28': 15 })
    const { store, remote } = setup(same, same)
    await store.load()
    await store.sync()
    expect(remote.pushes).toBe(0)
  })

  it('debounces a burst of saves into one sync', async () => {
    const { store, remote } = setup(withPractice({}), withPractice({}))
    for (let m = 1; m <= 5; m++) await store.save(withPractice({ '2026-11-28': m }))
    await new Promise((r) => setTimeout(r, 40))
    await store.sync()
    expect(remote.pushes).toBe(1)
    expect(remote.data()!.byInstrument.ukulele!.practiceLog).toEqual({ '2026-11-28': 5 })
  })

  it('reports a profile deleted elsewhere instead of recreating it', async () => {
    const { store, remote, statuses } = setup(withPractice({ '2026-11-28': 5 }), null)
    await store.load()
    await store.sync()
    expect(statuses.at(-1)).toBe('gone')
    expect(remote.pushes).toBe(0)
  })

  it('reports errors and keeps the device copy', async () => {
    const { store, remote, localStore, statuses } = setup(withPractice({ '2026-11-28': 5 }), withPractice({}))
    vi.mocked(remote.pull).mockRejectedValueOnce(new Error('boom'))
    await store.sync()
    expect(statuses.at(-1)).toBe('error')
    expect((await localStore.load())!.byInstrument.ukulele!.practiceLog).toEqual({ '2026-11-28': 5 })
  })
})
