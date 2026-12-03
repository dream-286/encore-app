import { describe, expect, it } from 'vitest'
import { centsOff, detectPitch } from './pitch'

function pluck(hz: number, sampleRate = 44100, n = 4096) {
  const buf = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const t = i / sampleRate
    // A fundamental plus two quieter overtones, like a string.
    buf[i] = 0.5 * Math.sin(2 * Math.PI * hz * t) + 0.25 * Math.sin(2 * Math.PI * 2 * hz * t) + 0.12 * Math.sin(2 * Math.PI * 3 * hz * t)
  }
  return buf
}

describe('detectPitch', () => {
  it.each([
    ['G4', 392],
    ['C4', 261.63],
    ['E4', 329.63],
    ['A4', 440],
    ['E2 (guitar low E)', 82.41],
  ])('finds %s within 5 cents', (_, hz) => {
    const found = detectPitch(pluck(hz), 44100)
    expect(found).not.toBeNull()
    expect(Math.abs(centsOff(found!, hz))).toBeLessThan(5)
  })

  it('stays quiet on silence', () => {
    expect(detectPitch(new Float32Array(4096), 44100)).toBeNull()
  })

  it('reports sharp and flat in cents', () => {
    expect(centsOff(445, 440)).toBeCloseTo(19.56, 1)
    expect(centsOff(435, 440)).toBeLessThan(0)
  })
})
