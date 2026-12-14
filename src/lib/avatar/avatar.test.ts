import { describe, expect, it } from 'vitest'
import { AVATAR_STYLES, NONE, avatarFor, avatarSvg, colorChoices, partChoices, randomAvatar, resolveAvatar, sanitizeAvatar } from './avatar'

describe('avatars', () => {
  it('draws every style as an SVG', () => {
    for (const s of AVATAR_STYLES) {
      const svg = avatarSvg({ style: s.id, seed: 'pip' })
      expect(svg.startsWith('<svg')).toBe(true)
      expect(svg).toContain('</svg>')
    }
  })

  it('gives the same random avatar for the same seed', () => {
    expect(randomAvatar('abc')).toEqual(randomAvatar('abc'))
    expect(avatarSvg(randomAvatar('abc'))).toBe(avatarSvg(randomAvatar('abc')))
    const styles = new Set(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k', 'l'].map((s) => randomAvatar(s).style))
    expect(styles.size).toBeGreaterThan(2)
  })

  it('every editable part and colour exists in its style', () => {
    for (const s of AVATAR_STYLES) {
      for (const p of s.parts) expect(partChoices(s.id, p.key).length, `${s.id} ${p.key}`).toBeGreaterThan(1)
      for (const c of s.colors) expect(colorChoices(s.id, c.key).length, `${s.id} ${c.key}`).toBeGreaterThan(0)
    }
  })

  it('keeps frowns out of the choices', () => {
    expect(partChoices('critters', 'mouth')).not.toContain('frown')
    expect(partChoices('critters', 'top')[0]).toBe(NONE)
    expect(partChoices('critters', 'eyes')).not.toContain(NONE)
  })

  it('draws the picked parts, colours and background', () => {
    const eyes = partChoices('critters', 'eyes')[2]!
    const config = { style: 'critters' as const, seed: 'x', parts: { eyes, top: NONE }, colors: { body: colorChoices('critters', 'body')[0]! }, background: '#4cc9f0' }
    const r = resolveAvatar(config)
    expect(r.parts.eyes).toBe(eyes)
    expect(r.parts.top).toBe(NONE)
    expect(r.colors.body).toBe(config.colors.body)
    expect(r.background).toBe('#4cc9f0')
    expect(avatarSvg(config)).toContain('#4cc9f0')
    const toy = partChoices('cats', 'toy')[1]!
    expect(resolveAvatar({ style: 'cats', seed: 'x', parts: { toy } }).parts.toy).toBe(toy)
  })

  it('throws away anything it cannot draw safely', () => {
    expect(sanitizeAvatar(null)).toBeUndefined()
    expect(sanitizeAvatar({ style: 'dragons', seed: 'a' })).toBeUndefined()
    expect(sanitizeAvatar({ style: 'moods', seed: '"><script>' })).toBeUndefined()
    expect(
      sanitizeAvatar({ style: 'moods', seed: 'a', parts: { eyes: 'nope', mouth: partChoices('moods', 'mouth')[0] }, colors: { face: 'red"/><x' }, background: 'url(x)' }),
    ).toEqual({ style: 'moods', seed: 'a', parts: { mouth: partChoices('moods', 'mouth')[0] } })
    // Scenes are the background for cats, so a background colour is dropped.
    expect(sanitizeAvatar({ style: 'cats', seed: 'a', background: '#ffffff' })).toEqual({ style: 'cats', seed: 'a' })
  })

  it('falls back to a random avatar from the seed', () => {
    expect(avatarFor(undefined, 'user_2abc')).toEqual(randomAvatar('user_2abc'))
    expect(avatarFor({ style: 'bots', seed: 'zz' }, 'user_2abc')).toEqual({ style: 'bots', seed: 'zz' })
  })
})
