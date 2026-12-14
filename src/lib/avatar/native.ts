/**
 * Phone-only helpers for drawing DiceBear avatars with react-native-svg.
 */

// DiceBear copies its definitions with structuredClone, which Hermes may not
// have. Definitions and options are plain JSON, so a JSON copy is the same.
const g = globalThis as { structuredClone?: <T>(value: T) => T }
if (typeof g.structuredClone !== 'function') {
  g.structuredClone = <T,>(value: T): T => (value === undefined ? value : (JSON.parse(JSON.stringify(value)) as T))
}

/**
 * Make DiceBear's SVG friendly to react-native-svg: drop the licence
 * metadata (kept in the editor's credit line instead), and paint alpha masks
 * white so they mask the same way whether or not mask-type is honoured.
 */
export function forNative(svg: string): string {
  return svg
    .replace(/<metadata[\s\S]*?<\/metadata>/g, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<mask([^>]*?)\s*style="mask-type:\s*alpha;?"([^>]*)>([\s\S]*?)<\/mask>/g, (_m, a: string, b: string, body: string) => `<mask${a}${b}>${body.replace(/fill="#[0-9a-fA-F]{3,8}"/g, 'fill="#ffffff"')}</mask>`)
}
