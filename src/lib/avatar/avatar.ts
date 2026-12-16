/**
 * Learner avatars: Encore's own small cast of round animal friends, drawn as
 * plain SVG right here (no library, no images to download).
 *
 * Every learner gets a random character from a seed until they pick their
 * own. The choice is tiny (a character id and an optional background colour),
 * is saved with the profile and synced, and the avatar is drawn from it on
 * the device.
 *
 * The SVG uses only basic shapes (no filters, gradients, ids or styles), so
 * the browser and react-native-svg draw it the same way.
 *
 * This file is the same in the web app and the phone app.
 */

export interface AvatarConfig {
  /** One of Encore's characters, like 'fox'. */
  id: string
  /** The background colour, as #rrggbb. Missing means the character's own. */
  color?: string
}

/** Background colours from the Stage lights palette. */
export const AVATAR_COLORS = ['#ff3d7f', '#ffb13d', '#ffd166', '#7be0a0', '#4cc9f0', '#3a86ff', '#b79cff', '#8b5cf6', '#f4ddb0', '#2b2440']

const INK = '#2b2440'
const CREAM = '#fdf3dc'
const BLUSH = '#ff8fab'
const BEAK = '#ffb13d'

interface Face {
  /** Eye centres: x offset from the middle, and height. */
  eyeDx?: number
  eyeY?: number
  /** Where the little smile sits; null for no mouth (a beak instead). */
  mouthY?: number | null
  cheekY?: number
  /** White eyes with dark pupils, for dark eye patches. */
  lightEyes?: boolean
}

interface Character {
  id: string
  name: string
  /** The character's own background colour. */
  bg: string
  /** Main fur, feather or skin colour, used for the head and shoulders. */
  body: string
  /** Shapes drawn behind the head (ears, tufts, wool). */
  back?: string
  /** Shapes drawn on the face, before the eyes. */
  front?: string
  face?: Face
  /** Draws its own eyes (the frog's sit on top of its head). */
  ownEyes?: boolean
  /** Shapes drawn last, on top of everything. */
  top?: string
}

const mirror = (shape: (x: number, flip: number) => string) => shape(0, 1) + shape(100, -1)
const tri = (pts: string, fill: string) => `<path d="M${pts}Z" fill="${fill}"/>`
const ell = (cx: number, cy: number, rx: number, ry: number, fill: string, rot = 0) =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}"${rot ? ` transform="rotate(${rot} ${cx} ${cy})"` : ''}/>`
const circ = (cx: number, cy: number, r: number, fill: string) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"/>`
const eye = (x: number, y: number, r = 3.6) => circ(x, y, r, INK) + circ(x + r * 0.35, y - r * 0.35, r * 0.33, '#ffffff')
const lightEye = (x: number, y: number) => circ(x, y, 3.4, '#ffffff') + circ(x + 0.6, y - 0.2, 1.9, INK)
/** Mirror a point list across the middle: 'x y x y' -> the same on the other side. */
const flipPts = (pts: string) =>
  pts
    .trim()
    .split(/\s+/)
    .map((n, i) => (i % 2 === 0 ? String(100 - Number(n)) : n))
    .join(' ')
const pair = (pts: string, fill: string) => tri(pts, fill) + tri(flipPts(pts), fill)

/**
 * The cast. Each one is a round head on little shoulders, with one or two
 * shapes that make it who it is. Keep the list short and friendly.
 */
export const AVATAR_CHARACTERS: Character[] = [
  {
    id: 'cat',
    name: 'Cat',
    bg: '#4cc9f0',
    body: '#f6a04d',
    back: pair('26 48 28 20 48 36', '#f6a04d') + pair('30 42 31 27 42 37', '#ffc9a8'),
    front: tri('47.5 64 52.5 64 50 67', BLUSH),
    face: { mouthY: 68 },
  },
  {
    id: 'pup',
    name: 'Pup',
    bg: '#ffd166',
    body: '#d39a68',
    back: mirror((o, f) => ell(o + f * 25, 58, 9, 17, '#8a5a3a', f * 18)),
    front: ell(50, 72, 12, 9, '#f6e2c8') + ell(50, 67.5, 4, 2.8, INK),
    face: { mouthY: 72, cheekY: 66 },
  },
  {
    id: 'bunny',
    name: 'Bunny',
    bg: '#8b5cf6',
    body: '#f6f0fb',
    back: mirror((o, f) => ell(o + f * 39, 26, 7.5, 19, '#f6f0fb', f * -8) + ell(o + f * 39, 28, 3.6, 13, '#ffb3c7', f * -8)),
    front: tri('48 65 52 65 50 67.5', BLUSH),
    face: { mouthY: 68 },
  },
  {
    id: 'bear',
    name: 'Bear',
    bg: '#7be0a0',
    body: '#9c6b4e',
    back: mirror((o, f) => circ(o + f * 28, 38, 10, '#9c6b4e') + circ(o + f * 28, 38, 5, '#e8c3a0')),
    front: ell(50, 72, 12, 9, '#e8c3a0') + ell(50, 67.5, 4, 2.8, INK),
    face: { mouthY: 72, cheekY: 66 },
  },
  {
    id: 'frog',
    name: 'Frog',
    bg: '#b79cff',
    body: '#6fcf7f',
    back: mirror((o, f) => circ(o + f * 36, 42, 12, '#6fcf7f')),
    ownEyes: true,
    top: mirror((o, f) => circ(o + f * 36, 42, 7, '#ffffff') + eye(o + f * 36, 43, 4)) + `<path d="M38 70q12 9 24 0" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>`,
    face: { mouthY: null, cheekY: 68 },
  },
  {
    id: 'bird',
    name: 'Songbird',
    bg: '#f4ddb0',
    body: '#5aa9f0',
    back: `<path d="M48 36q-5-9 1-15M52 36q4-9 11-11" fill="none" stroke="#5aa9f0" stroke-width="3.2" stroke-linecap="round"/>`,
    front: ell(50, 84, 19, 13, CREAM) + tri('45 65 55 65 50 72', BEAK),
    face: { mouthY: null },
  },
  {
    id: 'owl',
    name: 'Owl',
    bg: '#ffb13d',
    body: '#7e6bd6',
    back: pair('27 46 24 25 43 37', '#7e6bd6'),
    front: mirror((o, f) => circ(o + f * 39, 59, 9.5, CREAM)) + tri('47 66 53 66 50 71', BEAK),
    face: { mouthY: null, eyeDx: 11, eyeY: 59, cheekY: 71 },
  },
  {
    id: 'fox',
    name: 'Fox',
    bg: '#3a86ff',
    body: '#ff7a3d',
    back: pair('25 50 27 19 47 35', '#ff7a3d') + pair('29 43 30 27 41 36', INK),
    front: `<path d="M24 64Q38 64 50 74Q62 64 76 64Q72 90 50 90Q28 90 24 64Z" fill="${CREAM}"/>` + ell(50, 72, 3.2, 2.4, INK),
    face: { mouthY: 76, cheekY: 69 },
  },
  {
    id: 'panda',
    name: 'Panda',
    bg: '#ff3d7f',
    body: '#f7f5ef',
    back: mirror((o, f) => circ(o + f * 28, 38, 9, INK)),
    front: mirror((o, f) => ell(o + f * 39, 61, 7, 8.5, INK, f * -25)) + ell(50, 67, 3.5, 2.5, INK),
    face: { mouthY: 70, cheekY: 70, lightEyes: true },
  },
  {
    id: 'penguin',
    name: 'Penguin',
    bg: '#4cc9f0',
    body: '#2f3c6b',
    front:
      ell(50, 68, 21, 18, CREAM) +
      tri('45 66 55 66 50 72', BEAK) +
      `<path d="M41 92L50 96L59 92L59 100L50 96L41 100Z" fill="#ff3d7f"/>` +
      circ(50, 96, 2.2, '#ff3d7f'),
    face: { mouthY: null, eyeY: 60, cheekY: 68 },
  },
  {
    id: 'mouse',
    name: 'Mouse',
    bg: '#b79cff',
    body: '#c9bcb2',
    back: mirror((o, f) => circ(o + f * 25, 40, 14, '#c9bcb2') + circ(o + f * 25, 40, 8.5, '#ffb3c7')),
    front: circ(50, 66, 2.6, BLUSH),
    face: { mouthY: 69 },
  },
  {
    id: 'sheep',
    name: 'Sheep',
    bg: '#2b2440',
    body: '#ffffff',
    back: [0, 40, 80, 120, 160, 200, 240, 280, 320]
      .map((a) => circ(50 + 27 * Math.sin((a * Math.PI) / 180), 60 - 27 * Math.cos((a * Math.PI) / 180), 11, '#ffffff'))
      .join(''),
    front: circ(50, 64, 19, '#f9c4d2'),
    face: { eyeDx: 7, eyeY: 62, mouthY: 68, cheekY: 69 },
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

function draw(c: Character, bg: string): string {
  const f = c.face ?? {}
  const dx = f.eyeDx ?? 10
  const ey = f.eyeY ?? 60
  const cy = f.cheekY ?? 67
  const mouthY = f.mouthY === undefined ? 67 : f.mouthY
  const eyes = c.ownEyes ? '' : f.lightEyes ? lightEye(50 - dx, ey) + lightEye(50 + dx, ey) : eye(50 - dx, ey) + eye(50 + dx, ey)
  const cheeks = ell(50 - dx - 6, cy, 4.5, 2.8, BLUSH) + ell(50 + dx + 6, cy, 4.5, 2.8, BLUSH)
  const mouth =
    mouthY === null ? '' : `<path d="M45 ${mouthY}q2.5 3 5 0q2.5 3 5 0" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">` +
    `<rect width="100" height="100" fill="${bg}"/>` +
    (c.back ?? '') +
    ell(50, 108, 32, 20, c.body) +
    circ(50, 62, 28, c.body) +
    (c.front ?? '') +
    `<g opacity="0.55">${cheeks}</g>` +
    eyes +
    mouth +
    (c.top ?? '') +
    `</svg>`
  )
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
