/**
 * Learner avatars: a small set of friendly faces drawn in a loose line style
 * on a soft gradient, each with a music touch (headphones, a note, a mic...).
 * Drawn as plain SVG right here (no library, no images to download).
 *
 * Every learner gets a random face from a seed until they pick their own.
 * The choice is tiny (a face id and an optional colour), is saved with the
 * profile and synced, and the avatar is drawn from it on the device.
 *
 * The SVG uses only shapes, strokes and gradients (no filters or styles), so
 * the browser and react-native-svg draw it the same way. Each avatar is its
 * own SVG document, so its gradient ids can't clash with another's.
 *
 * This file is the same in the web app and the phone app.
 */

export interface AvatarConfig {
  /** One of Encore's faces, like 'headphones'. */
  id: string
  /** The face's colour, as one of the AVATAR_COLORS keys. Missing means its own. */
  color?: string
}

/**
 * Each colour is a soft three-tone gradient: top, bottom, and a glow that
 * blooms from one side. The key is the colour the picker shows.
 */
export const AVATAR_PALETTES: Record<string, [string, string, string]> = {
  '#ff3d7f': ['#f6a6c6', '#f29a7a', '#ffe28c'],
  '#ffb13d': ['#f6c770', '#ee9469', '#9fd8c8'],
  '#ffd166': ['#ece27c', '#a9cf86', '#62d4c8'],
  '#7be0a0': ['#8bdc86', '#5fcfa8', '#ddd6f7'],
  '#4cc9f0': ['#6cc6ee', '#e79ae6', '#d9e9a6'],
  '#3a86ff': ['#94b6ff', '#6b78ee', '#f2a7d8'],
  '#b79cff': ['#e8bdf1', '#a3a4f6', '#9ac8f7'],
  '#8b5cf6': ['#bb9bf7', '#78d6cf', '#a8eecb'],
  '#f4ddb0': ['#f6cfd8', '#f19f8e', '#f2b35b'],
  '#2b2440': ['#7c70b4', '#3b3467', '#e690ba'],
}

/** The colours the picker offers, in order. */
export const AVATAR_COLORS = Object.keys(AVATAR_PALETTES)

const INK = '#211c1c'
const PAPER = '#f7f4ee'
const BLUSH = '#ff8fab'

interface Character {
  id: string
  name: string
  /** The face's own colour (a key of AVATAR_PALETTES). */
  color: string
  /** Line drawing on and around the face. */
  art: string
}

// The face sits in the middle of a 100 x 100 square: a circle of radius 28 at (50, 56).
const stroke = (d: string, w = 2.4) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
const fill = (d: string, c = INK) => `<path d="${d}" fill="${c}"/>`
const dot = (x: number, y: number, rx = 2.3, ry = 2.9) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${INK}"/>`

const eyes = {
  dots: dot(40, 52) + dot(60, 52),
  happy: stroke('M35 54q4.5-5 9 0M56 54q4.5-5 9 0'),
  closed: stroke('M35 51q4.5 4.5 9 0M56 51q4.5 4.5 9 0'),
  wink: stroke('M35 52q4.5-4 9 0') + dot(61, 52),
  winkLeft: stroke('M56 51q4.5 4 9 0') + dot(40, 52),
}
const nose = stroke('M50 54v5.5q0 2-2.4 1.4', 2.2)
const mouths = {
  smile: stroke('M43 65q7 6 14 0'),
  grin: stroke('M41 64q9 9 18 0'),
  o: `<ellipse cx="50" cy="67" rx="3.2" ry="4.2" fill="${INK}"/>`,
  w: stroke('M41 65l4.5 3.5 4.5-3.5 4.5 3.5 4.5-3.5'),
  tongue: stroke('M42 64q8 7 16 0') + fill('M47 67q3 6 6 0Z', BLUSH) + stroke('M47 67q3 6 6 0', 1.8),
}
const cheeks = `<g fill="${BLUSH}" opacity="0.55"><ellipse cx="34" cy="62" rx="4" ry="2.4"/><ellipse cx="66" cy="62" rx="4" ry="2.4"/></g>`
/** A filled eighth note with its head at (x, y). */
const note = (x: number, y: number, s = 1) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><ellipse rx="3.4" ry="2.6" transform="rotate(-20)" fill="${INK}"/>${stroke('M3 -1V-13q4 1.5 5 6', 2)}</g>`
const headphones = (lift = 0) =>
  stroke(`M20 ${60 - lift}C18 ${26 - lift} 82 ${26 - lift} 80 ${60 - lift}`, 3.2) +
  `<rect x="13" y="${50 - lift}" width="11" height="19" rx="5" fill="${INK}"/><rect x="76" y="${50 - lift}" width="11" height="19" rx="5" fill="${INK}"/>` +
  `<rect x="16.5" y="${54 - lift}" width="4" height="11" rx="2" fill="${BLUSH}"/><rect x="79.5" y="${54 - lift}" width="4" height="11" rx="2" fill="${BLUSH}"/>`

/**
 * The faces. Keep the list short, and keep each one to a few strokes so it
 * reads at 32px.
 */
export const AVATAR_CHARACTERS: Character[] = [
  {
    id: 'headphones',
    name: 'Spiky hair and headphones',
    color: '#ffd166',
    art: stroke('M25 40L28 27L35 34L39 20L46 30L51 17L56 29L62 20L65 33L72 27L75 40') + headphones() + eyes.happy + nose + mouths.w,
  },
  {
    id: 'curls',
    name: 'Curly hair, humming',
    color: '#ff3d7f',
    art:
      stroke('M25 54q-7-6-1-13q-2-10 8-12q4-9 13-6q6-7 14-1q9-3 12 6q9 3 6 12q6 6 0 14') +
      eyes.dots +
      nose +
      mouths.tongue +
      note(82, 30, 0.9),
  },
  {
    id: 'beanie',
    name: 'Beanie with a note',
    color: '#f4ddb0',
    art: stroke('M23 45Q24 22 50 21Q76 22 77 45') + stroke('M21 45Q50 37 79 45') + `<circle cx="50" cy="18" r="3.2" fill="${INK}"/>` + note(66, 34, 0.65) + eyes.wink + nose + mouths.grin,
  },
  {
    id: 'note',
    name: 'Note on top',
    color: '#4cc9f0',
    art: `<ellipse cx="47" cy="27" rx="5" ry="3.8" transform="rotate(-20 47 27)" fill="${INK}"/>` + stroke('M51.5 26V12q7 2 8 10', 2.6) + eyes.wink + nose + mouths.smile,
  },
  {
    id: 'singer',
    name: 'Singer with a mic',
    color: '#ffb13d',
    art:
      stroke('M36 31L40 16L46 27L52 14L58 27L64 16L66 31') +
      dot(40, 51) +
      dot(60, 51) +
      nose +
      mouths.o +
      stroke('M72 79L65 90', 4) +
      `<circle cx="75" cy="76" r="6" fill="${INK}"/>` +
      note(20, 34, 0.8),
  },
  {
    id: 'loops',
    name: 'Loopy curls and a bow tie',
    color: '#b79cff',
    art:
      stroke('M30 38q-3-6 2-6q4 1 0 7M38 31q-3-6 2-6q4 1 0 7M46 27q-3-6 2-6q4 1 0 7M54 27q-3-6 2-6q4 1 0 7M62 31q-3-6 2-6q4 1 0 7M70 38q-3-6 2-6q4 1 0 7', 2.2) +
      eyes.happy +
      mouths.smile +
      fill('M41 86L50 90L41 94ZM59 86L50 90L59 94Z') +
      `<circle cx="50" cy="90" r="2.4" fill="${INK}"/>`,
  },
  {
    id: 'fuzzy',
    name: 'Fuzzy hair and big headphones',
    color: '#8b5cf6',
    art: stroke('M22 50L17 46L22 42L18 36L25 35L23 28L30 30L31 23L37 27L40 20L45 25L50 19L55 25L60 20L63 27L69 23L70 30L77 28L75 35L82 36L78 42L83 46L78 50') + headphones(2) + eyes.happy + mouths.grin,
  },
  {
    id: 'beret',
    name: 'Beret and a tune',
    color: '#ff3d7f',
    art: stroke('M22 39Q30 22 56 24Q78 26 78 36Q66 34 52 35Q36 36 22 39Z') + stroke('M54 24l2-6', 2.6) + note(76, 22, 0.7) + note(84, 34, 0.55) + eyes.winkLeft + nose + mouths.grin,
  },
  {
    id: 'swoop',
    name: 'Side swoop and earbuds',
    color: '#7be0a0',
    art:
      stroke('M24 47Q26 26 50 26Q70 26 78 40Q66 32 52 36') +
      `<circle cx="22" cy="57" r="3.2" fill="${INK}"/><circle cx="78" cy="57" r="3.2" fill="${INK}"/>` +
      stroke('M22 60Q22 80 42 90M78 60Q78 80 58 90', 1.6) +
      eyes.closed +
      nose +
      mouths.o,
  },
  {
    id: 'cap',
    name: 'Cap and headphones round the neck',
    color: '#3a86ff',
    art:
      stroke('M25 42Q30 25 50 25Q70 25 75 42') +
      stroke('M22 43Q50 36 78 43') +
      stroke('M22 43l-9 3') +
      `<circle cx="50" cy="23" r="2.4" fill="${INK}"/>` +
      stroke('M28 84Q50 98 72 84', 3) +
      `<rect x="20" y="78" width="10" height="13" rx="4.5" fill="${INK}"/><rect x="70" y="78" width="10" height="13" rx="4.5" fill="${INK}"/>` +
      eyes.dots +
      nose +
      mouths.smile,
  },
]

/** Every character a learner can have. */
export const AVATAR_IDS: string[] = AVATAR_CHARACTERS.map((c) => c.id)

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
 * colour from the picker. Anything else (an older app's choice, like a Winkfold or DiceBear
 * one, or a row edited by hand) falls back safely instead of reaching the SVG.
 */
export function sanitizeAvatar(value: unknown): AvatarConfig | undefined {
  if (!value || typeof value !== 'object') return undefined
  const v = value as Record<string, unknown>
  if (typeof v.id !== 'string' || !AVATAR_IDS.includes(v.id)) return undefined
  const out: AvatarConfig = { id: v.id }
  if (typeof v.color === 'string' && v.color.toLowerCase() in AVATAR_PALETTES) out.color = v.color.toLowerCase()
  return out
}

/** The learner's avatar: the one they picked, or a random one that stays the same for them. */
export function avatarFor(picked: AvatarConfig | undefined, fallbackSeed: string): AvatarConfig {
  return sanitizeAvatar(picked) ?? randomAvatar(fallbackSeed || 'encore')
}

/** The colour an avatar shows: the picked one, or the face's own. */
export function avatarColor(config: AvatarConfig): string {
  const safe = sanitizeAvatar(config) ?? randomAvatar('encore')
  return safe.color ?? characterOf(safe.id).color
}

/** A colour's gradient as a small round swatch, for the colour picker. */
export function swatchSvg(color: string): string {
  const key = color in AVATAR_PALETTES ? color : AVATAR_COLORS[0]!
  const [top, bottom, glow] = AVATAR_PALETTES[key]!
  const [b, g] = [gid('b', key), gid('g', key)]
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" width="40" height="40"><defs>` +
    `<linearGradient id="${b}" x1="0.3" y1="0" x2="0.7" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient>` +
    `<radialGradient id="${g}" cx="0.25" cy="0.85" r="0.7"><stop offset="0" stop-color="${glow}" stop-opacity="0.95"/><stop offset="1" stop-color="${glow}" stop-opacity="0"/></radialGradient>` +
    `</defs><circle cx="20" cy="20" r="20" fill="url(#${b})"/><circle cx="20" cy="20" r="20" fill="url(#${g})"/></svg>`
  )
}

/**
 * Gradient ids carry the colour, so wherever two avatars end up sharing one
 * id space (react-native-svg on the web does), the same id is always the
 * same gradient.
 */
const gid = (kind: string, color: string) => `enc-${kind}-${color.slice(1)}`

function draw(c: Character, color: string): string {
  const key = color in AVATAR_PALETTES ? color : c.color
  const [top, bottom, glow] = AVATAR_PALETTES[key]!
  const [b, g, h] = [gid('b', key), gid('g', key), gid('h', key)]
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">` +
    `<defs>` +
    `<linearGradient id="${b}" x1="0.3" y1="0" x2="0.7" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient>` +
    `<radialGradient id="${g}" cx="0.25" cy="0.85" r="0.7"><stop offset="0" stop-color="${glow}" stop-opacity="0.95"/><stop offset="1" stop-color="${glow}" stop-opacity="0"/></radialGradient>` +
    `<radialGradient id="${h}" cx="0.35" cy="0.2" r="0.5"><stop offset="0" stop-color="#ffffff" stop-opacity="0.45"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></radialGradient>` +
    `</defs>` +
    `<rect width="100" height="100" fill="${PAPER}"/>` +
    `<g transform="translate(50 56) scale(1.1) translate(-50 -56)">` +
    `<circle cx="50" cy="56" r="28" fill="url(#${b})"/><circle cx="50" cy="56" r="28" fill="url(#${g})"/><circle cx="50" cy="56" r="28" fill="url(#${h})"/>` +
    cheeks +
    c.art +
    `</g></svg>`
  )
}

const svgCache = new Map<string, string>()

/** An avatar as a square SVG document. Show it in a circle or a rounded square. Cached. */
export function avatarSvg(config: AvatarConfig): string {
  const safe = sanitizeAvatar(config) ?? randomAvatar('encore')
  const key = `${safe.id}:${safe.color ?? ''}`
  let svg = svgCache.get(key)
  if (svg === undefined) {
    svg = draw(characterOf(safe.id), avatarColor(safe))
    svgCache.set(key, svg)
  }
  return svg
}
