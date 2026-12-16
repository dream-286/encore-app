import { describe, expect, it } from 'vitest'
import { AVATAR_CHARACTERS, AVATAR_COLORS, AVATAR_IDS, avatarBackground, avatarFor, avatarSvg, hashSeed, randomAvatar, sanitizeAvatar } from './avatar'

describe('avatars', () => {
  it('has a small cast with unique ids', () => {
    expect(AVATAR_IDS.length).toBe(12)
    expect(new Set(AVATAR_IDS).size).toBe(AVATAR_IDS.length)
  })

  it('draws every character as a plain SVG', () => {
    for (const id of AVATAR_IDS) {
      const svg = avatarSvg({ id })
      expect(svg.startsWith('<svg'), id).toBe(true)
      expect(svg.endsWith('</svg>'), id).toBe(true)
      // Nothing react-native-svg can't draw, and nothing that clashes on a page.
      expect(svg, id).not.toMatch(/<filter|<style|<defs|id="|NaN|undefined/)
    }
  })

  it('uses the picked background colour, or the character’s own', () => {
    expect(avatarSvg({ id: 'ukulele', color: '#7be0a0' })).toContain('fill="#7be0a0"')
    expect(avatarBackground({ id: 'ukulele' })).toBe(AVATAR_CHARACTERS.find((c) => c.id === 'ukulele')!.bg)
    for (const c of AVATAR_CHARACTERS) expect(AVATAR_COLORS, c.id).toContain(c.bg)
  })

  it('gives the same random character for the same seed, and a spread across seeds', () => {
    expect(hashSeed('abc')).toBe(hashSeed('abc'))
    expect(randomAvatar('abc')).toEqual(randomAvatar('abc'))
    const ids = new Set(Array.from({ length: 60 }, (_, i) => randomAvatar(`seed${i}`).id))
    expect(ids.size).toBeGreaterThan(8)
  })

  it('throws away anything it cannot draw safely', () => {
    expect(sanitizeAvatar(null)).toBeUndefined()
    expect(sanitizeAvatar({ id: 'fox' })).toBeUndefined()
    // Older choices: Winkfold and DiceBear.
    expect(sanitizeAvatar({ id: 'blocks/sunny-grin', color: '#4cc9f0' })).toBeUndefined()
    expect(sanitizeAvatar({ style: 'critters', seed: 'x' })).toBeUndefined()
    expect(sanitizeAvatar({ id: 'drum', color: 'red"/><x' })).toEqual({ id: 'drum' })
    expect(sanitizeAvatar({ id: 'drum', color: '#FF3D7F' })).toEqual({ id: 'drum', color: '#ff3d7f' })
  })

  it('falls back to a random character from the seed', () => {
    expect(avatarFor(undefined, 'user_2abc')).toEqual(randomAvatar('user_2abc'))
    expect(avatarFor({ id: 'blocks/sunny-grin' }, 'user_2abc')).toEqual(randomAvatar('user_2abc'))
    expect(avatarFor({ id: 'mic' }, 'user_2abc')).toEqual({ id: 'mic' })
  })
})
