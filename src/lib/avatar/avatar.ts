/**
 * Learner avatars: a small set of simple music icons (a ukulele, a drum,
 * headphones...), drawn as plain SVG right here (no library, no images to
 * download).
 *
 * Every learner gets a random icon from a seed until they pick their
 * own. The choice is tiny (an icon id and an optional background colour),
 * is saved with the profile and synced, and the avatar is drawn from it on
 * the device.
 *
 * The SVG uses only basic shapes (no filters, gradients, ids or styles), so
 * the browser and react-native-svg draw it the same way.
 *
 * This file is the same in the web app and the phone app.
 */

export interface AvatarConfig {
  /** One of Encore's music icons, like 'ukulele'. */
  id: string
  /** The background colour, as #rrggbb. Missing means the icon's own. */
  color?: string
}

/** Background colours from the Stage lights palette. */
export const AVATAR_COLORS = ['#ff3d7f', '#ffb13d', '#ffd166', '#7be0a0', '#4cc9f0', '#3a86ff', '#b79cff', '#8b5cf6', '#f4ddb0', '#2b2440']

const INK = '#2b2440'
const CREAM = '#fff7e6'

/**
 * Draws an icon in two colours: `m` for the main shapes and `d` for the
 * details. On light backgrounds the two swap, so it always stands out.
 */
type Draw = (m: string, d: string) => string

interface Character {
  id: string
  name: string
  /** The icon's own background colour. */
  bg: string
  draw: Draw
}

const rect = (x: number, y: number, w: number, h: number, fill: string, r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}"${r ? ` rx="${r}"` : ''} fill="${fill}"/>`
const circ = (cx: number, cy: number, r: number, fill: string) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"/>`
const ell = (cx: number, cy: number, rx: number, ry: number, fill: string, rot = 0) =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}"${rot ? ` transform="rotate(${rot} ${cx} ${cy})"` : ''}/>`
const path = (d: string, fill: string) => `<path d="${d}" fill="${fill}"/>`
const line = (d: string, stroke: string, w: number) => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
const turn = (deg: number, body: string, scale = 1) => `<g transform="rotate(${deg} 50 50) translate(50 50) scale(${scale}) translate(-50 -50)">${body}</g>`

/**
 * The set: twelve simple, flat music icons. Keep the list short, and keep
 * each one to a few bold shapes so it reads at 32px.
 */
export const AVATAR_CHARACTERS: Character[] = [
  {
    id: 'notes',
    name: 'Notes',
    bg: '#ff3d7f',
    draw: (m) => ell(37, 70, 10, 7.5, m, -20) + ell(67, 63, 10, 7.5, m, -20) + rect(42, 32, 5.5, 38, m) + rect(72, 25, 5.5, 38, m) + path('M42 30L77.5 22.5V32L42 39.5Z', m),
  },
  {
    id: 'ukulele',
    name: 'Ukulele',
    bg: '#4cc9f0',
    draw: (m, d) =>
      turn(
        40,
        rect(46, 14, 8, 36, m) +
          rect(43.5, 8, 13, 11, d, 3) +
          circ(50, 69, 16, m) +
          circ(50, 51, 12, m) +
          circ(50, 56, 5, d) +
          rect(43, 72, 14, 4, d, 1.5) +
          line('M48 18V74M52 18V74', d, 0.9),
        1.05,
      ),
  },
  {
    id: 'piano',
    name: 'Piano keys',
    bg: '#8b5cf6',
    draw: (m, d) =>
      rect(20, 30, 60, 40, m, 6) +
      line('M35 31V69M50 31V69M65 31V69', d, 1.6) +
      rect(31, 30, 8, 23, d, 1.5) +
      rect(46, 30, 8, 23, d, 1.5) +
      rect(61, 30, 8, 23, d, 1.5),
  },
  {
    id: 'drum',
    name: 'Drum',
    bg: '#ffb13d',
    draw: (m, d) =>
      line('M28 18L52 40M72 18L48 40', m, 4) +
      circ(28, 18, 3.5, m) +
      circ(72, 18, 3.5, m) +
      rect(24, 46, 52, 26, m) +
      ell(50, 72, 26, 8, m) +
      line('M24 50L32 68L41 50L50 68L59 50L68 68L76 50', d, 2) +
      ell(50, 46, 26, 8, m) +
      ell(50, 46, 22, 5.5, d),
  },
  {
    id: 'headphones',
    name: 'Headphones',
    bg: '#7be0a0',
    draw: (m, d) => line('M27 60A23 23 0 0 1 73 60', m, 7) + rect(19, 52, 15, 26, m, 6) + rect(66, 52, 15, 26, m, 6) + rect(29, 57, 5, 16, d, 2) + rect(66, 57, 5, 16, d, 2),
  },
  {
    id: 'mic',
    name: 'Microphone',
    bg: '#3a86ff',
    draw: (m, d) =>
      path('M42 52H58L54 82H46Z', m) +
      circ(50, 36, 16, m) +
      line('M37 31H63M35.5 37H64.5M37 43H63', d, 1.6) +
      rect(41, 51, 18, 5, d, 2),
  },
  {
    id: 'trumpet',
    name: 'Trumpet',
    bg: '#b79cff',
    draw: (m, d) =>
      `<g transform="translate(3 0)">` +
      line('M30 52V60H62V52', m, 4.5) +
      rect(18, 44, 48, 8, m, 2) +
      path('M62 42L84 30V66L62 54Z', m) +
      rect(13, 42, 7, 12, m, 2) +
      rect(33, 32, 5, 12, m) +
      rect(41, 32, 5, 12, m) +
      rect(49, 32, 5, 12, m) +
      rect(31.5, 29, 8, 4, d, 1.5) +
      rect(39.5, 29, 8, 4, d, 1.5) +
      rect(47.5, 29, 8, 4, d, 1.5) +
      `</g>`,
  },
  {
    id: 'record',
    name: 'Record',
    bg: '#ffd166',
    draw: (m, d) => circ(50, 50, 29, m) + `<circle cx="50" cy="50" r="21" fill="none" stroke="${d}" stroke-width="1.2" opacity="0.5"/>` + `<circle cx="50" cy="50" r="15" fill="none" stroke="${d}" stroke-width="1.2" opacity="0.5"/>` + circ(50, 50, 9, '#ff3d7f') + circ(50, 50, 2.2, m),
  },
  {
    id: 'metronome',
    name: 'Metronome',
    bg: '#4cc9f0',
    draw: (m, d) => path('M41 20H59L72 80H28Z', m) + rect(37, 58, 26, 16, d, 3) + line('M50 66L60 27', d, 3) + rect(53, 37, 9, 6, d, 1.5) + circ(50, 66, 2.6, m) + rect(24, 78, 52, 6, m, 3),
  },
  {
    id: 'maracas',
    name: 'Maracas',
    bg: '#ff3d7f',
    draw: (m, d) =>
      line('M44 48L60 80', m, 5) +
      ell(38, 36, 12, 16, m, -25) +
      line('M57 52L42 82', m, 5) +
      ell(63, 39, 12, 16, m, 25) +
      circ(34, 32, 2, d) +
      circ(41, 39, 2, d) +
      circ(60, 35, 2, d) +
      circ(66, 42, 2, d),
  },
  {
    id: 'pick',
    name: 'Guitar pick',
    bg: '#8b5cf6',
    draw: (m, d) => path('M50 82C30 64 22 46 25 35C28 24 72 24 75 35C78 46 70 64 50 82Z', m) + ell(46, 54, 5.5, 4.2, d, -20) + rect(49.5, 34, 3.5, 20, d) + line('M51 35q7 3 7 10', d, 3.2),
  },
  {
    id: 'cassette',
    name: 'Cassette',
    bg: '#7be0a0',
    draw: (m, d) => rect(18, 30, 64, 42, m, 5) + rect(30, 38, 40, 16, d, 4) + circ(40, 46, 4.5, m) + circ(60, 46, 4.5, m) + path('M32 72L36 62H64L68 72Z', d),
  },
]

/** Every character a learner can have. */
export const AVATAR_IDS: string[] = AVATAR_CHARACTERS.map((c) => c.id)

const HEX = /^#[0-9a-f]{6}$/

export function characterOf(id: string): Character {
  return AVATAR_CHARACTERS.find((c) => c.id === id) ?? AVATAR_CHARACTERS[0]!
}

/** A small, stable hash (FNV-1a) of a seed. */
export function hashSeed(seed: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

/** A random seed, without needing crypto (phones may not have it). */
export function randomSeed(): string {
  return Math.random().toString(36).slice(2, 12).padEnd(6, '0')
}

/** The random character a seed gives. The same seed always gives the same one. */
export function randomAvatar(seed = randomSeed()): AvatarConfig {
  return { id: AVATAR_IDS[hashSeed(seed) % AVATAR_IDS.length]! }
}

/**
 * Keep only what this app can draw: a character it knows and a #rrggbb
 * colour. Anything else (an older app's choice, like a Winkfold or DiceBear
 * one, or a row edited by hand) falls back safely instead of reaching the SVG.
 */
export function sanitizeAvatar(value: unknown): AvatarConfig | undefined {
  if (!value || typeof value !== 'object') return undefined
  const v = value as Record<string, unknown>
  if (typeof v.id !== 'string' || !AVATAR_IDS.includes(v.id)) return undefined
  const out: AvatarConfig = { id: v.id }
  if (typeof v.color === 'string' && HEX.test(v.color.toLowerCase())) out.color = v.color.toLowerCase()
  return out
}

/** The learner's avatar: the one they picked, or a random one that stays the same for them. */
export function avatarFor(picked: AvatarConfig | undefined, fallbackSeed: string): AvatarConfig {
  return sanitizeAvatar(picked) ?? randomAvatar(fallbackSeed || 'encore')
}

/** The background an avatar shows: the picked colour, or the character's own. */
export function avatarBackground(config: AvatarConfig): string {
  const safe = sanitizeAvatar(config) ?? randomAvatar('encore')
  return safe.color ?? characterOf(safe.id).bg
}

/** Whether a background is light enough to want a dark icon. */
function isLight(hex: string): boolean {
  const n = parseInt(hex.slice(1), 16)
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255]
  return 0.299 * r + 0.587 * g + 0.114 * b > 186
}

function draw(c: Character, bg: string): string {
  const [m, d] = isLight(bg) ? [INK, CREAM] : [CREAM, INK]
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100"><rect width="100" height="100" fill="${bg}"/>${c.draw(m, d)}</svg>`
}

const svgCache = new Map<string, string>()

/** An avatar as a square SVG document. Show it in a circle. Cached. */
export function avatarSvg(config: AvatarConfig): string {
  const safe = sanitizeAvatar(config) ?? randomAvatar('encore')
  const key = `${safe.id}:${safe.color ?? ''}`
  let svg = svgCache.get(key)
  if (svg === undefined) {
    svg = draw(characterOf(safe.id), avatarBackground(safe))
    svgCache.set(key, svg)
  }
  return svg
}
