/**
 * Phone-only helper for drawing Winkfold avatars with react-native-svg.
 */

/**
 * react-native-svg can't draw SVG filters, so drop Bloom's film-grain overlay
 * (a faint noise texture) and its filter. Everything else draws as is.
 */
export function forNative(svg: string): string {
  return svg.replace(/<filter[\s\S]*?<\/filter>/g, '').replace(/<[a-zA-Z]+[^>]*\sfilter="url\([^"]*\)"[^>]*\/>/g, '')
}
