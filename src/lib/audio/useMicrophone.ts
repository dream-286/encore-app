import { requestRecordingPermissionsAsync, setAudioModeAsync, useAudioStream } from 'expo-audio'
import { useEffect, useRef, useState } from 'react'

export type MicProblem = 'denied' | 'failed'

/**
 * The microphone as a stream of sample windows, for the tuner and for
 * listening to drills. Audio is analysed on the phone as it arrives and
 * thrown away; nothing is recorded or sent anywhere.
 *
 * `onWindow` gets the latest `size` samples every `hop` new samples.
 */
export function useMicrophone(onWindow: (samples: Float32Array, sampleRate: number) => void, { size = 4096, hop = 4096 } = {}) {
  const [listening, setListening] = useState(false)
  const [problem, setProblem] = useState<MicProblem | null>(null)
  const ring = useRef(new Float32Array(0))
  const fresh = useRef(0)
  const handler = useRef(onWindow)
  handler.current = onWindow

  const { stream } = useAudioStream({
    sampleRate: 44100,
    channels: 1,
    encoding: 'float32',
    onBuffer: (b) => {
      const samples = new Float32Array(b.data)
      const joined = new Float32Array(Math.min(size, ring.current.length + samples.length))
      const all = new Float32Array(ring.current.length + samples.length)
      all.set(ring.current)
      all.set(samples, ring.current.length)
      joined.set(all.subarray(all.length - joined.length))
      ring.current = joined
      fresh.current += samples.length
      if (joined.length < size || fresh.current < hop) return
      fresh.current = 0
      handler.current(joined, b.sampleRate)
    },
  })

  const stop = () => {
    try {
      stream.stop()
    } catch {
      /* already stopped */
    }
    ring.current = new Float32Array(0)
    fresh.current = 0
    setListening(false)
  }

  useEffect(
    () => () => {
      try {
        stream.stop()
      } catch {
        /* ignore */
      }
    },
    [stream],
  )

  /** Ask for the microphone and start listening. Resolves true once it's on. */
  const start = async (): Promise<boolean> => {
    setProblem(null)
    const perm = await requestRecordingPermissionsAsync()
    if (!perm.granted) {
      setProblem('denied')
      return false
    }
    try {
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true })
      await stream.start()
      setListening(true)
      return true
    } catch {
      setProblem('failed')
      return false
    }
  }

  return { listening, problem, start, stop }
}
