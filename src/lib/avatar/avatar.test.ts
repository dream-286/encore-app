import { describe, expect, it } from 'vitest'
import { AVATAR_IDS, AVATAR_PACKS, avatarFor, avatarSvg, packOf, randomAvatar, sanitizeAvatar, winkfoldOptions } from './avatar'

describe('avatars', () => {
  it('draws every character as an SVG', () => {
    for (const id of AVATAR_IDS) {
      const svg = avatarSvg({ id })
      expect(svg.startsWith('<svg'), id).toBe(true)
      expect(svg, id).toContain(`data-wf-id="${id}"`)
    }
    expect(AVATAR_IDS.length).toBeGreaterThan(80)
  })

  it('gives the same random character for the same seed, and a spread across seeds', () => {
    expect(randomAvatar('abc')).toEqual(randomAvatar('abc'))
    const packs = new Set(Array.from({ length: 40 }, (_, i) => packOf(randomAvatar(`seed${i}`).id).id))
    expect(packs.size).toBeGreaterThan(3)
  })

  it('recolours a character', () => {
    expect(avatarSvg({ id: 'blocks/sunny-grin', color: '#4cc9f0' }).toLowerCase()).toContain('#4cc9f0')
    expect(winkfoldOptions({ id: 'blocks/sunny-grin', color: '#4cc9f0' })).toEqual({ avatar: 'blocks/sunny-grin', shape: 'circle', colors: ['#4cc9f0'] })
  })

  it('throws away anything it cannot draw safely', () => {
    expect(sanitizeAvatar(null)).toBeUndefined()
    expect(sanitizeAvatar({ id: 'dragons/fire' })).toBeUndefined()
    expect(sanitizeAvatar({ id: 'doodles/outraged' })).toBeUndefined()
    // The DiceBear shape from the first version of this feature.
    expect(sanitizeAvatar({ style: 'critters', seed: 'x' })).toBeUndefined()
    expect(sanitizeAvatar({ id: 'blocks/sunny-grin', color: 'red"/><x' })).toEqual({ id: 'blocks/sunny-grin' })
    // People keep their own colours.
    expect(sanitizeAvatar({ id: 'profiles/tabby-cat', color: '#ff3d7f' })).toEqual({ id: 'profiles/tabby-cat' })
  })

  it('falls back to a random character from the seed', () => {
    expect(avatarFor(undefined, 'user_2abc')).toEqual(randomAvatar('user_2abc'))
    expect(avatarFor({ id: 'pixels/crown' }, 'user_2abc')).toEqual({ id: 'pixels/crown' })
  })

  it('every pack has characters', () => {
    for (const p of AVATAR_PACKS) expect(p.characters.length, p.id).toBeGreaterThan(5)
  })
})
