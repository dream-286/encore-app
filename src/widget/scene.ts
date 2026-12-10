/**
 * The widget's picture, drawn as one SVG string: the stage, a spotlight and
 * Pip, whose face follows the learner's day. Text sits on top of it as real
 * widget text so it stays sharp and readable at any size.
 *
 * Pip is drawn the same way as components/Pip.tsx (a half note with a quiet
 * face, viewBox 100 x 120), plus a worried face that only the widget uses.
 */
import { color } from '@/theme'
import type { WidgetMood } from './state'

const INK = color.pipInk

function face(mood: WidgetMood): string {
  switch (mood) {
    case 'done':
      // Happy closed eyes and an open smile, as in Pip's cheer.
      return `<path d="M27 86q4-5 8 0M42 82q4-5 8 0" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M33 92q7 9 13-1z" fill="#C58B7A" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>`
    case 'atRisk':
      // Worried: brows tipped up, wide eyes, a wobbly little frown and a sweat drop.
      return `<path d="M25 79l8-2.5M41 75.5l8 1" fill="none" stroke="${INK}" stroke-width="1.7" stroke-linecap="round"/>
        <circle cx="31" cy="86" r="3.1" fill="${INK}"/><circle cx="32" cy="85" r="1" fill="#fff"/>
        <circle cx="46" cy="82" r="3.1" fill="${INK}"/><circle cx="47" cy="81" r="1" fill="#fff"/>
        <path d="M34 96q2.5-3 5 0t5 0" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M60 70q-3.5 5-1 7.5a3 3 0 0 0 4-1q1-3-3-6.5z" fill="${color.gelSoft}" stroke="${INK}" stroke-width="1"/>`
    case 'rescue':
      // Thinking it over.
      return `<circle cx="31" cy="86" r="2.6" fill="${INK}"/><circle cx="46" cy="82" r="2.6" fill="${INK}"/>
        <path d="M35 95h9" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>`
    default:
      return `<circle cx="31" cy="86" r="2.6" fill="${INK}"/><circle cx="46" cy="82" r="2.6" fill="${INK}"/>
        <path d="M34 94q6 4 11-1" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>`
  }
}

/** Pip in its own 100 x 120 box. */
export function pip(mood: WidgetMood): string {
  const flag = mood === 'done' ? `<path d="M64 12c4 10 18 14 16 30" fill="none" stroke="${color.ink}" stroke-width="2.4" stroke-linecap="round"/>` : ''
  // A sad Pip droops a little: its stem leans and the body tips further.
  const tilt = mood === 'atRisk' ? -27 : -20
  return `<ellipse cx="40" cy="112" rx="24" ry="3.5" fill="#000" opacity="0.35"/>
    <path d="M64 84V12" stroke="${color.ink}" stroke-width="2.4" stroke-linecap="round"/>${flag}
    <ellipse cx="40" cy="88" rx="26" ry="18.5" transform="rotate(${tilt} 40 88)" fill="${color.pip}" stroke="${color.ink}" stroke-width="2.2"/>
    <ellipse cx="26" cy="93" rx="4.5" ry="2.6" fill="#E3A99A" opacity="0.8"/>
    <ellipse cx="54" cy="86" rx="4.5" ry="2.6" fill="#E3A99A" opacity="0.8"/>
    ${face(mood)}`
}

/** Spotlight colour and strength for each mood: lit and warm when done, a dim blue gel when at risk. */
const LIGHT: Record<WidgetMood, { tint: string; strength: number }> = {
  done: { tint: color.amber, strength: 0.42 },
  atRisk: { tint: color.gel, strength: 0.16 },
  rescue: { tint: color.gel, strength: 0.26 },
  fresh: { tint: color.spot, strength: 0.28 },
  new: { tint: color.spot, strength: 0.32 },
}

const sparkle = (x: number, y: number, r: number, fill: string) =>
  `<path d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}z" fill="${fill}"/>`

export type WidgetLayout = 'tall' | 'wide'

export function layoutFor(width: number, height: number): WidgetLayout {
  return width >= height * 1.35 && width >= 200 ? 'wide' : 'tall'
}

/** Where Pip stands, in widget dp. Shared with the text layout so nothing overlaps. */
export function pipBox(width: number, height: number) {
  if (layoutFor(width, height) === 'wide') {
    const h = Math.min(height * 0.84, width * 0.5)
    const w = (h * 100) / 120
    return { x: width - w - Math.max(10, width * 0.05), y: height - h - 2, w, h }
  }
  // Tall: Pip peeks up from the bottom edge, below the text.
  const w = Math.min(width * 0.58, height * 0.48)
  const h = (w * 120) / 100
  return { x: (width - w) / 2 + w * 0.1, y: height - h * 0.9, w, h }
}

export function scene(width: number, height: number, mood: WidgetMood): string {
  const { tint, strength } = LIGHT[mood]
  const p = pipBox(width, height)
  const s = p.w / 100
  // Pip's body centre and floor, in widget coordinates.
  const cx = p.x + 40 * s
  const floor = p.y + 112 * s
  const spread = 44 * s
  const top = Math.max(10, width * 0.06)
  const sparkles =
    mood === 'done'
      ? sparkle(p.x + 88 * s, p.y + 52 * s, 6 * s, color.amber) + sparkle(p.x + 2 * s, p.y + 60 * s, 4.5 * s, color.spotSoft) + sparkle(p.x + 92 * s, p.y + 80 * s, 3.5 * s, color.ink)
      : ''
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${color.card}"/><stop offset="1" stop-color="${color.stage}"/>
    </linearGradient>
    <linearGradient id="beam" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${tint}" stop-opacity="${strength * 0.25}"/>
      <stop offset="1" stop-color="${tint}" stop-opacity="${strength}"/>
    </linearGradient>
    <radialGradient id="pool" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="${tint}" stop-opacity="${strength * 1.3}"/>
      <stop offset="1" stop-color="${tint}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="${width}" height="${height}" fill="url(#bg)"/>
  <path d="M${cx - top * 0.5} 0L${cx + top * 0.5} 0L${cx + spread} ${floor}L${cx - spread} ${floor}z" fill="url(#beam)"/>
  <ellipse cx="${cx}" cy="${floor}" rx="${spread * 1.25}" ry="${Math.max(6, 9 * s)}" fill="url(#pool)"/>
  ${sparkles}
  <g transform="translate(${p.x} ${p.y}) scale(${s})">${pip(mood)}</g>
</svg>`
}

/** The streak flame (same shape as the app's flame icon), lit or dimmed. */
export function flame(lit: boolean, size: number): string {
  const fill = lit ? 'url(#f)' : '#3A3342'
  const stroke = lit ? color.spot : color.ink2
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24">
  <defs><linearGradient id="f" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${color.spot}"/><stop offset="1" stop-color="${color.amber}"/></linearGradient></defs>
  <path d="M12 3c1 3 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5c0 2 1 3 2 3c0-3-1-5 1-8.5z" fill="${fill}" stroke="${stroke}" stroke-width="1.6" stroke-linejoin="round"/>
</svg>`
}
