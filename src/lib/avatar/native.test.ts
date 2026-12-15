import { describe, expect, it } from 'vitest'
import { AVATAR_IDS, avatarSvg } from './avatar'
import { forNative } from './native'

describe('forNative', () => {
  it('leaves no filters for react-native-svg to trip on', () => {
    for (const id of AVATAR_IDS) {
      const svg = forNative(avatarSvg({ id }))
      expect(svg, id).not.toMatch(/<filter|filter="/)
      expect(svg.startsWith('<svg') && svg.endsWith('</svg>'), id).toBe(true)
    }
  })

  it('keeps the rest of a Bloom face', () => {
    const before = avatarSvg({ id: 'bloom/giddy' })
    const after = forNative(before)
    expect(after.length).toBeGreaterThan(before.length * 0.6)
    expect(after).toContain('radialGradient')
  })
})
