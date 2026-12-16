import { describe, expect, it } from 'vitest'
import { AVATAR_CHARACTERS, AVATAR_COLORS, AVATAR_IDS, AVATAR_PALETTES, avatarColor, avatarFor, avatarSvg, hashSeed, randomAvatar, sanitizeAvatar, swatchSvg } from './avatar'

describe('avatars', () => {
  it('has a small set with unique ids', () => {
    expect(AVATAR_IDS.length).toBe(10)
    expect(new Set(AVATAR_IDS).size).toBe(AVATAR_IDS.length)
  })

  it('draws every face as a plain SVG', () => {
    for (const id of AVATAR_IDS) {
      for (const color of [undefined, ...AVATAR_COLORS]) {
        const svg = avatarSvg({ id, color })
        expect(svg.startsWith('<svg'), id).toBe(true)
        expect(svg.endsWith('</svg>'), id).toBe(true)
        // Nothing react-native-svg can't draw.
        expect(svg, id).not.toMatch(/<filter|<style|NaN|undefined/)
      }
    }
    expect(swatchSvg('#ff3d7f')).toContain('#f6a6c6')
  })

  it('uses the picked colour, or the face’s own', () => {
    expect(avatarSvg({ id: 'beanie', color: '#7be0a0' })).toContain(AVATAR_PALETTES['#7be0a0']![0])
    expect(avatarColor({ id: 'beanie' })).toBe(AVATAR_CHARACTERS.find((c) => c.id === 'beanie')!.color)
    for (const c of AVATAR_CHARACTERS) expect(AVATAR_COLORS, c.id).toContain(c.color)
  })

  it('gives the same random face for the same seed, and a spread across seeds', () => {
    expect(hashSeed('abc')).toBe(hashSeed('abc'))
    expect(randomAvatar('abc')).toEqual(randomAvatar('abc'))
    const ids = new Set(Array.from({ length: 60 }, (_, i) => randomAvatar(`seed${i}`).id))
    expect(ids.size).toBeGreaterThan(7)
  })

  it('throws away anything it cannot draw safely', () => {
    expect(sanitizeAvatar(null)).toBeUndefined()
    expect(sanitizeAvatar({ id: 'fox' })).toBeUndefined()
    // Older choices: Winkfold and DiceBear.
    expect(sanitizeAvatar({ id: 'blocks/sunny-grin', color: '#4cc9f0' })).toBeUndefined()
    expect(sanitizeAvatar({ style: 'critters', seed: 'x' })).toBeUndefined()
    expect(sanitizeAvatar({ id: 'curls', color: 'red"/><x' })).toEqual({ id: 'curls' })
    expect(sanitizeAvatar({ id: 'curls', color: '#123456' })).toEqual({ id: 'curls' })
    expect(sanitizeAvatar({ id: 'curls', color: '#FF3D7F' })).toEqual({ id: 'curls', color: '#ff3d7f' })
  })

  it('falls back to a random face from the seed', () => {
    expect(avatarFor(undefined, 'user_2abc')).toEqual(randomAvatar('user_2abc'))
    expect(avatarFor({ id: 'blocks/sunny-grin' }, 'user_2abc')).toEqual(randomAvatar('user_2abc'))
    expect(avatarFor({ id: 'cap' }, 'user_2abc')).toEqual({ id: 'cap' })
  })
})
