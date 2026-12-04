import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const impactAsync = vi.fn(() => Promise.resolve())
vi.mock('expo-haptics', () => ({ impactAsync, ImpactFeedbackStyle: { Light: 'light' } }))

const { hapticsEnabled, noteHaptic, setHapticsEnabled } = await import('./haptics')

beforeEach(() => {
  const m = new Map<string, string>()
  vi.stubGlobal('localStorage', { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) })
  impactAsync.mockClear()
})
afterEach(() => vi.unstubAllGlobals())

describe('note haptics', () => {
  it('is on by default and taps lightly', () => {
    expect(hapticsEnabled()).toBe(true)
    noteHaptic()
    expect(impactAsync).toHaveBeenCalledWith('light')
  })

  it('stays still once switched off, and comes back on', () => {
    setHapticsEnabled(false)
    noteHaptic()
    expect(impactAsync).not.toHaveBeenCalled()
    setHapticsEnabled(true)
    noteHaptic()
    expect(impactAsync).toHaveBeenCalledTimes(1)
  })

  it('swallows a failed vibration', async () => {
    impactAsync.mockImplementationOnce(() => Promise.reject(new Error('no motor')))
    expect(() => noteHaptic()).not.toThrow()
  })
})
