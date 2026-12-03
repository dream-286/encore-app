import type { Song } from '@/data/types'

/** Each chord a song uses, in order of first appearance. */
export const songChords = (s: Song) => [...new Set(s.sections.flatMap((sec) => sec.bars))]
