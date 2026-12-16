/**
 * The widget's picture, drawn as one SVG string: the stage, a spotlight and
 * Pip, whose face follows the learner's day. Text sits on top of it as real
 * widget text so it stays sharp and readable at any size.
 *
 * Pip is drawn the same way as components/Pip.tsx (a note with a quiet face
 * and its flag, viewBox 100 x 120), plus a worried face that only the widget uses.
 */
import { color } from '@/theme'
import type { WidgetMood } from './state'

const INK = color.pipInk
const LINE = color.ink
const line = `fill="none" stroke="${INK}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"`

/** An eye with a catchlight, tipped to match the head. */
const eye = (x: number, y: number, look = 0) =>
  `<ellipse cx="${x}" cy="${y}" rx="2.5" ry="3.3" transform="rotate(-20 ${x} ${y})" fill="${INK}"/><circle cx="${x + 0.9 + look}" cy="${y - 1.3 - look}" r="1" fill="#fff"/>`

function face(mood: WidgetMood): string {
  switch (mood) {
    case 'done':
      // Happy closed eyes and an open smile, as in Pip's cheer.
      return `<path d="M27 86q4-5 8 0M42 82q4-5 8 0" ${line}/>
        <path d="M33 91.5L46 87.5Q47 96 40 97.5Q34 98.5 33 91.5Z" fill="${INK}" stroke="${INK}" stroke-width="1.2" stroke-linejoin="round"/>
        <ellipse cx="40.5" cy="94.5" rx="3" ry="1.8" transform="rotate(-20 40.5 94.5)" fill="#F07A8A"/>`
    case 'atRisk':
      // Worried: brows tipped up, a wobbly little frown and a sweat drop.
      return `${eye(31, 86)}${eye(46, 82)}
        <path d="M26 80.5L33 77.5M41 73.5L48 74" ${line} stroke-width="1.6"/>
        <path d="M34 95.5q2.5-2.5 5-0.5q2.5 2 5-1" ${line} stroke-width="1.6"/>
        <path d="M60 60Q55 68 57 72Q60 75 63 72Q65 68 60 60Z" fill="${color.gelSoft}"/>`
    case 'rescue':
      // Thinking it over.
      return `${eye(31, 86, 0.7)}${eye(46, 82, 0.7)}
        <path d="M41 72.5L48 72" ${line} stroke-width="1.6"/><path d="M35 95L43 92.5" ${line} stroke-width="1.7"/>`
    default:
      return `${eye(31, 86)}${eye(46, 82)}<path d="M34 94q6 4.5 11-1" ${line}/>`
  }
}

/** The flag is always there so Pip reads as a note: it bounces when done and droops when worried. */
const FLAG: Record<WidgetMood, string> = {
  done: 'M64 12c4 10 18 14 16 30',
  atRisk: 'M64 12c5 6 12 10 10 24',
  rescue: 'M64 12c4 10 17 13 15 28',
  fresh: 'M64 12c4 10 17 13 15 28',
  new: 'M64 12c4 10 17 13 15 28',
}

const hand = (x: number, y: number) =>
  `<ellipse cx="${x}" cy="${y}" rx="4.6" ry="3.8" transform="rotate(10 ${x} ${y})" fill="url(#pipHand)" stroke="${LINE}" stroke-width="1.5"/>`

/** Pip in its own 100 x 120 box. */
export function pip(mood: WidgetMood): string {
  // A worried Pip leans on its stem and holds on.
  const lean = mood === 'atRisk' ? 6 : mood === 'done' ? -4 : 0
  const hands = mood === 'done' ? hand(61, 68) : mood === 'atRisk' ? hand(61, 74) + hand(56, 80) : ''
  return `<defs>
      <radialGradient id="pipHead" cx="0.32" cy="0.28" r="0.85"><stop offset="0" stop-color="#FFF7E4"/><stop offset="0.55" stop-color="${color.pip}"/><stop offset="1" stop-color="#D9B37A"/></radialGradient>
      <radialGradient id="pipHand" cx="0.35" cy="0.3" r="0.8"><stop offset="0" stop-color="#FFF7E4"/><stop offset="1" stop-color="#E5C590"/></radialGradient>
      <clipPath id="pipClip"><ellipse cx="40" cy="88" rx="26" ry="18.5" transform="rotate(-20 40 88)"/></clipPath>
    </defs>
    <ellipse cx="40" cy="112" rx="24" ry="3.5" fill="#000" opacity="0.35"/>
    <g transform="rotate(${lean} 40 100)">
    <path d="M64 84V12" stroke="${LINE}" stroke-width="2.6" stroke-linecap="round"/>
    <path d="${FLAG[mood]}" fill="none" stroke="${LINE}" stroke-width="2.6" stroke-linecap="round"/>
    <ellipse cx="40" cy="88" rx="26" ry="18.5" transform="rotate(-20 40 88)" fill="url(#pipHead)"/>
    <g clip-path="url(#pipClip)"><ellipse cx="48" cy="104" rx="30" ry="10" transform="rotate(-20 48 104)" fill="#B88A50" opacity="0.25"/></g>
    <ellipse cx="40" cy="88" rx="26" ry="18.5" transform="rotate(-20 40 88)" fill="none" stroke="${LINE}" stroke-width="2.2"/>
    <ellipse cx="27" cy="78.5" rx="7.5" ry="3" transform="rotate(-24 27 78.5)" fill="#fff" opacity="0.75"/>
    <circle cx="36.5" cy="74.5" r="1.4" fill="#fff" opacity="0.75"/>
    <ellipse cx="25.5" cy="93" rx="4.6" ry="2.7" fill="#EE9E92" opacity="0.75"/>
    <ellipse cx="54.5" cy="85.5" rx="4.6" ry="2.7" fill="#EE9E92" opacity="0.75"/>
    ${face(mood)}${hands}
    </g>`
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
