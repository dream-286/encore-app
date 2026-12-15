/**
 * Learner avatars, from Winkfold (https://winkfold.akoder.xyz, MIT): 118
 * hand-drawn characters in six packs, drawn as SVG on the device.
 *
 * Every learner gets a random character from a seed until they pick their
 * own. The choice is tiny (a character id and an optional colour), is saved
 * with the profile and synced, and the avatar is drawn from it on the device,
 * so no image is ever stored or downloaded.
 *
 * This file is the same in the web app and the phone app.
 */
import { hashSeed, renderAvatarSvg } from '@winkfold/avatars/core'

export interface AvatarConfig {
  /** A Winkfold character, like 'blocks/sunny-grin'. */
  id: string
  /** The character's main colour, as #rrggbb. Missing means its own colour. */
  color?: string
}

export type AvatarPackId = 'doodles' | 'blocks' | 'profiles' | 'bloom' | 'stamps' | 'pixels'

export interface AvatarPack {
  id: AvatarPackId
  name: string
  /** Characters learners can pick, in the order the editor shows them. */
  characters: string[]
  /** Whether a new colour suits this pack (people keep their own skin tones). */
  recolor: boolean
}

/**
 * The cheerful characters from each pack. Encore keeps things upbeat, so the
 * frowning, furious and grumbling ones are left out.
 */
export const AVATAR_PACKS: AvatarPack[] = [
  {
    id: 'blocks',
    name: 'Blocks',
    recolor: true,
    characters: ['sunny-grin', 'bright-eyed', 'ecstatic-pop', 'starry-beam', 'wink-swagger', 'cheeky-bleb', 'manic-glee', 'zen-bliss', 'gentle-calm', 'curious-tilt', 'shy-glance', 'mischievous-plot', 'thoughtful-hm', 'unbothered-lids', 'cozy-doze', 'snooze-drift'],
  },
  {
    id: 'doodles',
    name: 'Doodles',
    recolor: true,
    characters: ['beaming', 'winking', 'starry-grin', 'heart-eyes', 'sparkling', 'laughing-tear', 'tongue-out', 'sunglasses', 'blissful', 'smirking', 'shy', 'squealing'],
  },
  {
    id: 'pixels',
    name: 'Pixels',
    recolor: true,
    characters: ['headphones', 'crown', 'sprout', 'blossom', 'cat-ears', 'beret', 'beanie', 'ball-cap', 'bucket-hat', 'shades', 'goggles', 'bow', 'spark', 'side-sweep', 'tilted-nap'],
  },
  {
    id: 'profiles',
    name: 'People',
    recolor: false,
    characters: [
      'tabby-cat', 'floppy-dog', 'flower-bob', 'yellow-bow', 'golden-quiff', 'first-curl', 'scalloped-bob', 'round-frames', 'square-frames', 'blue-boater', 'felt-fedora', 'blue-visor',
      'grey-ball-cap', 'yellow-hard-hat', 'green-helmet', 'hero-yellow-band', 'hero-side-part', 'brush-pompadour', 'rolled-quiff', 'victory-roll', 'chestnut-fringe', 'notched-fringe',
      'combed-side-part', 'copper-side-part', 'charcoal-fade', 'flat-top', 'crown-tuft', 'temple-comb', 'swept-bun', 'silver-bun', 'warm-receding', 'bald-moustache',
    ],
  },
  {
    id: 'stamps',
    name: 'Stamps',
    recolor: true,
    characters: ['beaming', 'delighted', 'wink', 'stifled-laugh', 'shades', 'smirk', 'drowsy'],
  },
  {
    id: 'bloom',
    name: 'Bloom',
    recolor: true,
    characters: ['giddy', 'chuckle', 'wink', 'peeking', 'smirk', 'oops', 'drowsy'],
  },
]

/** Colours from the Stage lights palette, plus a few friends. */
export const AVATAR_COLORS = ['#ff3d7f', '#ff6b9c', '#ffb13d', '#ffd166', '#7be0a0', '#4cc9f0', '#3a86ff', '#b79cff', '#8b5cf6', '#f4ddb0']

/** Every character a learner can have, as full ids like 'blocks/sunny-grin'. */
export const AVATAR_IDS: string[] = AVATAR_PACKS.flatMap((p) => p.characters.map((c) => `${p.id}/${c}`))

const HEX = /^#[0-9a-f]{6}$/

export function packOf(id: string): AvatarPack {
  return AVATAR_PACKS.find((p) => id.startsWith(`${p.id}/`)) ?? AVATAR_PACKS[0]!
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
 * colour on a pack that takes one. Anything else (an older app's choice, or a
 * row edited by hand) falls back safely instead of reaching the SVG.
 */
export function sanitizeAvatar(value: unknown): AvatarConfig | undefined {
  if (!value || typeof value !== 'object') return undefined
  const v = value as Record<string, unknown>
  if (typeof v.id !== 'string' || !AVATAR_IDS.includes(v.id)) return undefined
  const out: AvatarConfig = { id: v.id }
  if (packOf(v.id).recolor && typeof v.color === 'string' && HEX.test(v.color.toLowerCase())) out.color = v.color.toLowerCase()
  return out
}

/** The learner's avatar: the one they picked, or a random one that stays the same for them. */
export function avatarFor(picked: AvatarConfig | undefined, fallbackSeed: string): AvatarConfig {
  return sanitizeAvatar(picked) ?? randomAvatar(fallbackSeed || 'encore')
}

/** Options for Winkfold's renderers: a round avatar in the picked colour. */
export function winkfoldOptions(config: AvatarConfig) {
  const safe = sanitizeAvatar(config) ?? randomAvatar('encore')
  return { avatar: safe.id, shape: 'circle' as const, ...(safe.color ? { colors: [safe.color] } : {}) }
}

const svgCache = new Map<string, string>()

/** A still avatar as an SVG document, with no styles or animation. Cached. */
export function avatarSvg(config: AvatarConfig): string {
  const key = JSON.stringify(sanitizeAvatar(config) ?? null)
  let svg = svgCache.get(key)
  if (svg === undefined) {
    svg = renderAvatarSvg({ ...winkfoldOptions(config), motion: 'off', embedStyles: false, size: 100 })
    if (svgCache.size > 300) svgCache.clear()
    svgCache.set(key, svg)
  }
  return svg
}
