import { describe, expect, it } from 'vitest'
import { AVATAR_STYLES, avatarSvg } from './avatar'
import { forNative } from './native'

describe('forNative', () => {
  it('drops metadata and whitens alpha masks', () => {
    for (const s of AVATAR_STYLES) {
      const svg = forNative(avatarSvg({ style: s.id, seed: 'pip' }))
      expect(svg).not.toContain('<metadata')
      expect(svg).not.toContain('mask-type')
      expect(svg.startsWith('<svg')).toBe(true)
    }
  })

  it('leaves luminance masks alone', () => {
    expect(forNative('<svg><mask id="a"><path fill="#123456"/></mask></svg>')).toBe('<svg><mask id="a"><path fill="#123456"/></mask></svg>')
    expect(forNative('<svg><mask id="a" style="mask-type:alpha"><path fill="#123456"/></mask></svg>')).toBe('<svg><mask id="a"><path fill="#ffffff"/></mask></svg>')
  })
})
