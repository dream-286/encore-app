/**
 * Learner avatars, drawn by DiceBear (https://www.dicebear.com).
 *
 * Every learner gets a random avatar from a seed until they pick their own.
 * The choice is a small config (a style, a seed, and any parts or colours the
 * learner picked) that is saved with the profile and synced, and the avatar is
 * drawn from it on the device, so no image is ever stored or downloaded.
 *
 * This file is the same in the web app and the phone app.
 */
import { Avatar, Style } from '@dicebear/core/lite'
import bottts from '@dicebear/styles/bottts.json'
import cats from '@dicebear/styles/cats.json'
import critters from '@dicebear/styles/critters.json'
import dogs from '@dicebear/styles/dogs.json'
import moods from '@dicebear/styles/moods.json'
import sprouts from '@dicebear/styles/sprouts.json'

export type AvatarStyleId = 'critters' | 'moods' | 'sprouts' | 'bots' | 'cats' | 'dogs'

export interface AvatarConfig {
  style: AvatarStyleId
  /** Decides every part the learner hasn't picked. A new seed is a new avatar. */
  seed: string
  /** Picked parts, by part key: a variant name, or 'none' for an optional part. */
  parts?: Record<string, string>
  /** Picked colours, by colour key, as #rrggbb. */
  colors?: Record<string, string>
  /** Picked background, as #rrggbb. Styles with a scene have no background. */
  background?: string
}

export interface AvatarPart {
  key: string
  label: string
}

export interface AvatarStyleInfo {
  id: AvatarStyleId
  name: string
  /** The parts learners can swap, in the order the editor shows them. */
  parts: AvatarPart[]
  /** The colours learners can change. */
  colors: AvatarPart[]
  /** Whether the avatar sits on a plain background the learner can colour. */
  background: boolean
  /** Who drew the style and its licence, shown in the editor. */
  credit: string
}

type Definition = { components: Record<string, { probability?: number; variants: Record<string, { tags?: string[] }> }>; colors?: Record<string, { values?: string[] }> }

const DEFINITIONS: Record<AvatarStyleId, Definition> = {
  critters: critters as unknown as Definition,
  moods: moods as unknown as Definition,
  sprouts: sprouts as unknown as Definition,
  bots: bottts as unknown as Definition,
  cats: cats as unknown as Definition,
  dogs: dogs as unknown as Definition,
}

export const AVATAR_STYLES: AvatarStyleInfo[] = [
  {
    id: 'critters',
    name: 'Critters',
    parts: [
      { key: 'body', label: 'Body' },
      { key: 'top', label: 'Top' },
      { key: 'eyes', label: 'Eyes' },
      { key: 'mouth', label: 'Mouth' },
      { key: 'pattern', label: 'Pattern' },
    ],
    colors: [{ key: 'body', label: 'Body' }],
    background: true,
    credit: '“Critters” by DiceBear, CC0 1.0',
  },
  {
    id: 'moods',
    name: 'Moods',
    parts: [
      { key: 'face', label: 'Face' },
      { key: 'eyes', label: 'Eyes' },
      { key: 'mouth', label: 'Mouth' },
      { key: 'cheeks', label: 'Cheeks' },
    ],
    colors: [{ key: 'face', label: 'Face' }],
    background: true,
    credit: '“Moods” by DiceBear, CC0 1.0',
  },
  {
    id: 'sprouts',
    name: 'Sprouts',
    parts: [
      { key: 'plant', label: 'Plant' },
      { key: 'pot', label: 'Pot' },
      { key: 'eyes', label: 'Eyes' },
      { key: 'mouth', label: 'Mouth' },
      { key: 'pattern', label: 'Pattern' },
    ],
    colors: [
      { key: 'pot', label: 'Pot' },
      { key: 'bloom', label: 'Flowers' },
    ],
    background: true,
    credit: '“Sprouts” by DiceBear, CC0 1.0',
  },
  {
    id: 'bots',
    name: 'Bots',
    parts: [
      { key: 'head', label: 'Head' },
      { key: 'top', label: 'Top' },
      { key: 'eyes', label: 'Eyes' },
      { key: 'mouth', label: 'Mouth' },
      { key: 'sides', label: 'Ears' },
    ],
    colors: [{ key: 'base', label: 'Paint' }],
    background: true,
    credit: '“Bottts” by Pablo Stanley, free for personal and commercial use',
  },
  {
    id: 'cats',
    name: 'Cats',
    parts: [
      { key: 'head', label: 'Head' },
      { key: 'eyes', label: 'Eyes' },
      { key: 'mouth', label: 'Mouth' },
      { key: 'pattern', label: 'Pattern' },
      { key: 'collar', label: 'Collar' },
      { key: 'toy', label: 'Toy' },
      { key: 'scene', label: 'Place' },
    ],
    colors: [
      { key: 'fur', label: 'Fur' },
      { key: 'collar', label: 'Collar' },
    ],
    background: false,
    credit: '“Cats” by DiceBear, CC0 1.0',
  },
  {
    id: 'dogs',
    name: 'Dogs',
    parts: [
      { key: 'ears', label: 'Ears' },
      { key: 'eyes', label: 'Eyes' },
      { key: 'mouth', label: 'Mouth' },
      { key: 'muzzle', label: 'Muzzle' },
      { key: 'pattern', label: 'Pattern' },
      { key: 'collar', label: 'Collar' },
      { key: 'toy', label: 'Toy' },
      { key: 'scene', label: 'Place' },
    ],
    colors: [
      { key: 'fur', label: 'Fur' },
      { key: 'collar', label: 'Collar' },
    ],
    background: false,
    credit: '“Dogs” by DiceBear, CC0 1.0',
  },
]

/** Backgrounds from the Stage lights palette, deepened so faces stand out. */
export const AVATAR_BACKGROUNDS = ['#ff3d7f', '#ffb13d', '#4cc9f0', '#8b5cf6', '#14b8a6', '#2a1f3d', '#be185d', '#1d4ed8']

/** Styles a brand new learner can be given: the most cheerful ones. */
const DEFAULT_STYLES: AvatarStyleId[] = ['critters', 'moods', 'sprouts', 'bots', 'cats', 'dogs']

export const NONE = 'none'
const HEX = /^#[0-9a-f]{6}$/
const SEED = /^[\w.-]{1,64}$/

const styleCache = new Map<AvatarStyleId, Style<unknown>>()
function style(id: AvatarStyleId): Style<unknown> {
  let s = styleCache.get(id)
  if (!s) styleCache.set(id, (s = new Style(DEFINITIONS[id])))
  return s
}

export function styleInfo(id: AvatarStyleId): AvatarStyleInfo {
  return AVATAR_STYLES.find((s) => s.id === id) ?? AVATAR_STYLES[0]!
}

/** A random seed, without needing crypto (phones may not have it). */
export function randomSeed(): string {
  return Math.random().toString(36).slice(2, 12).padEnd(6, '0')
}

/** A brand new, random, happy avatar. */
export function randomAvatar(seed = randomSeed(), styles: AvatarStyleId[] = DEFAULT_STYLES): AvatarConfig {
  // Pick the style from the seed too, so the same seed always gives the same avatar.
  let h = 0
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  const id = styles[h % styles.length]!
  return { style: id, seed }
}

/**
 * The variants a learner can choose for a part: every cheerful one (DiceBear
 * tags frowns and angry eyes as negative, and Encore keeps things upbeat),
 * plus 'none' for parts an avatar can go without.
 */
export function partChoices(id: AvatarStyleId, part: string): string[] {
  const c = DEFINITIONS[id].components[part]
  if (!c) return []
  const names = Object.entries(c.variants)
    .filter(([, v]) => !(v.tags ?? []).some((t) => t.includes('negative')))
    .map(([name]) => name)
  return c.probability !== undefined && c.probability < 100 ? [NONE, ...names] : names
}

/** The colours a learner can choose for a colour key, from the style's own palette. */
export function colorChoices(id: AvatarStyleId, key: string): string[] {
  return (DEFINITIONS[id].colors?.[key]?.values ?? []).map((v) => v.toLowerCase()).filter((v) => HEX.test(v))
}

/**
 * Keep only what this app can draw: a known style, a plain seed, parts the
 * style has and #rrggbb colours. Anything else (an older app's choice, or a
 * row edited by hand) falls back safely instead of reaching the SVG.
 */
export function sanitizeAvatar(value: unknown): AvatarConfig | undefined {
  if (!value || typeof value !== 'object') return undefined
  const v = value as Record<string, unknown>
  const info = AVATAR_STYLES.find((s) => s.id === v.style)
  if (!info || typeof v.seed !== 'string' || !SEED.test(v.seed)) return undefined
  const out: AvatarConfig = { style: info.id, seed: v.seed }
  if (v.parts && typeof v.parts === 'object') {
    const parts: Record<string, string> = {}
    for (const { key } of info.parts) {
      const p = (v.parts as Record<string, unknown>)[key]
      if (typeof p === 'string' && partChoices(info.id, key).includes(p)) parts[key] = p
    }
    if (Object.keys(parts).length) out.parts = parts
  }
  if (v.colors && typeof v.colors === 'object') {
    const colors: Record<string, string> = {}
    for (const { key } of info.colors) {
      const c = (v.colors as Record<string, unknown>)[key]
      if (typeof c === 'string' && HEX.test(c.toLowerCase())) colors[key] = c.toLowerCase()
    }
    if (Object.keys(colors).length) out.colors = colors
  }
  if (info.background && typeof v.background === 'string' && HEX.test(v.background.toLowerCase())) out.background = v.background.toLowerCase()
  return out
}

function options(config: AvatarConfig, size?: number): Record<string, unknown> {
  const info = styleInfo(config.style)
  // Random ids, so two avatars drawn inline on one page can't borrow each other's masks.
  const o: Record<string, unknown> = { seed: config.seed, tags: 'mood:positive', idRandomization: true }
  if (size) o.size = size
  for (const [key, value] of Object.entries(config.parts ?? {})) {
    if (value === NONE) o[`${key}Probability`] = 0
    else {
      o[`${key}Variant`] = value
      o[`${key}Probability`] = 100
    }
  }
  for (const [key, value] of Object.entries(config.colors ?? {})) o[`${key}Color`] = [value]
  if (info.background) o.backgroundColor = [config.background ?? AVATAR_BACKGROUNDS[hash(config.seed) % AVATAR_BACKGROUNDS.length]!]
  return o
}

function hash(s: string): number {
  let h = 7
  for (const ch of s) h = (h * 33 + ch.charCodeAt(0)) >>> 0
  return h
}

const svgCache = new Map<string, string>()

/** The avatar as an SVG document. Results are cached, so redrawing is cheap. */
export function avatarSvg(config: AvatarConfig): string {
  const safe = sanitizeAvatar(config) ?? randomAvatar('encore')
  const key = JSON.stringify(safe)
  let svg = svgCache.get(key)
  if (svg === undefined) {
    svg = new Avatar(style(safe.style), options(safe) as never).toString()
    if (svgCache.size > 300) svgCache.clear()
    svgCache.set(key, svg)
  }
  return svg
}

/** The avatar as a data: URI, for an <img>. */
export function avatarDataUri(config: AvatarConfig): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(avatarSvg(config))}`
}

/**
 * Which part and colour each piece of the avatar ended up with, whether picked
 * or decided by the seed, so the editor can show the current choice.
 */
export function resolveAvatar(config: AvatarConfig): { parts: Record<string, string>; colors: Record<string, string>; background?: string } {
  const safe = sanitizeAvatar(config) ?? randomAvatar('encore')
  const info = styleInfo(safe.style)
  const resolved = new Avatar(style(safe.style), options(safe) as never).toJSON().options as Record<string, unknown>
  const parts: Record<string, string> = {}
  for (const { key } of info.parts) parts[key] = typeof resolved[`${key}Variant`] === 'string' ? (resolved[`${key}Variant`] as string) : NONE
  const colors: Record<string, string> = {}
  for (const { key } of info.colors) {
    const c = resolved[`${key}Color`]
    if (Array.isArray(c) && typeof c[0] === 'string') colors[key] = c[0].toLowerCase()
  }
  const bg = resolved.backgroundColor
  return { parts, colors, ...(info.background && Array.isArray(bg) && typeof bg[0] === 'string' ? { background: bg[0].toLowerCase() } : {}) }
}

/** The learner's avatar: the one they picked, or a random one that stays the same for them. */
export function avatarFor(picked: AvatarConfig | undefined, fallbackSeed: string): AvatarConfig {
  return sanitizeAvatar(picked) ?? randomAvatar(fallbackSeed.replace(/[^\w.-]/g, '').slice(0, 64) || 'encore')
}
