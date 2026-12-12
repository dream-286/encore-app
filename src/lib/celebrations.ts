/**
 * The queue of celebrations waiting to be shown. The provider adds to it when
 * progress changes; <CelebrationHost> in the root layout shows the first one.
 *
 * A screen with its own big moment (Lesson complete) holds the queue while it
 * is up, so the streak pops after the learner moves on, not on top of it.
 */
import { useSyncExternalStore } from 'react'
import { mergeCelebrations, type Celebration } from '@/lib/progress/celebrate'

export type QueuedCelebration = Celebration & { id: number }

let queue: QueuedCelebration[] = []
let nextId = 1
let holds = 0
let shown: QueuedCelebration | null = null
const listeners = new Set<() => void>()
const emit = () => {
  shown = holds === 0 ? (queue[0] ?? null) : null
  listeners.forEach((l) => l())
}

export function celebrate(c: Celebration) {
  const last = queue[queue.length - 1]
  // Not on screen yet: fold it into the waiting one so there's a single pop.
  if (last && last !== shown) queue = [...queue.slice(0, -1), { ...mergeCelebrations(last, c), id: last.id }]
  else queue = [...queue, { ...c, id: nextId++ }]
  emit()
}

export function dismissCelebration() {
  queue = queue.slice(1)
  emit()
}

/** Hold the queue; call the returned function to let it go. */
export function holdCelebrations(): () => void {
  holds++
  emit()
  let released = false
  return () => {
    if (released) return
    released = true
    holds--
    emit()
  }
}

export function useCelebration(): QueuedCelebration | null {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => shown,
    () => null,
  )
}
