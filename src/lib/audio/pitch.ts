/**
 * Pitch detection for the tuner. The maths is a plain function so it can be
 * tested without a microphone; `listenForPitch` wires it to the mic.
 */

/**
 * Fundamental frequency of a buffer of samples, or null when it's too quiet
 * or too noisy to tell. Uses normalised autocorrelation with parabolic
 * interpolation, which is accurate to a few cents for plucked strings.
 */
export function detectPitch(buf: Float32Array, sampleRate: number, { minHz = 60, maxHz = 1200 } = {}): number | null {
  const n = buf.length
  let rms = 0
  for (let i = 0; i < n; i++) rms += buf[i]! * buf[i]!
  rms = Math.sqrt(rms / n)
  if (rms < 0.01) return null

  const minLag = Math.floor(sampleRate / maxHz)
  const maxLag = Math.min(Math.floor(sampleRate / minHz), n - 1)
  const corr = new Float32Array(maxLag + 2)
  for (let lag = minLag; lag <= maxLag + 1 && lag < n; lag++) {
    let sum = 0
    let ea = 0
    let eb = 0
    for (let i = 0; i + lag < n; i++) {
      const a = buf[i]!
      const b = buf[i + lag]!
      sum += a * b
      ea += a * a
      eb += b * b
    }
    corr[lag] = ea && eb ? sum / Math.sqrt(ea * eb) : 0
  }

  // The first peak that comes close to the best one is the fundamental
  // (later peaks are its multiples).
  let best = 0
  for (let lag = minLag; lag <= maxLag; lag++) best = Math.max(best, corr[lag]!)
  if (best < 0.8) return null
  for (let lag = minLag + 1; lag <= maxLag; lag++) {
    const c = corr[lag]!
    if (c >= best * 0.92 && c >= corr[lag - 1]! && c >= corr[lag + 1]!) {
      const a = corr[lag - 1]!
      const b = c
      const d = corr[lag + 1]!
      const shift = (a - d) / (2 * (a - 2 * b + d) || 1)
      return sampleRate / (lag + (Number.isFinite(shift) ? shift : 0))
    }
  }
  return null
}

/** Cents between a frequency and a target (positive = sharp, too high). */
export function centsOff(freq: number, target: number): number {
  return 1200 * Math.log2(freq / target)
}
