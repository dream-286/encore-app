import * as Haptics from 'expo-haptics'
import { Fragment, type ReactNode } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type TextProps, type TextStyle, type ViewProps, type ViewStyle } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { color, font, radius, space } from '@/theme'
import { Icon, type IconName } from './Icon'
import { noteHaptic } from '@/lib/haptics'

type Variant = 'h1' | 'h2' | 'h3' | 'label' | 'body' | 'lead' | 'muted' | 'small' | 'num' | 'display'

const text = StyleSheet.create({
  h1: { fontFamily: font.display, fontSize: 40, lineHeight: 44, color: color.ink, textTransform: 'uppercase' },
  h2: { fontFamily: font.display, fontSize: 30, lineHeight: 34, color: color.ink, textTransform: 'uppercase' },
  h3: { fontFamily: font.display, fontSize: 21, lineHeight: 26, color: color.ink, textTransform: 'uppercase' },
  display: { fontFamily: font.display, fontSize: 30, lineHeight: 34, color: color.ink },
  label: { fontFamily: font.semibold, fontSize: 12, letterSpacing: 1.4, color: color.amber, textTransform: 'uppercase' },
  body: { fontFamily: font.regular, fontSize: 16, lineHeight: 24, color: color.ink },
  lead: { fontFamily: font.regular, fontSize: 18, lineHeight: 27, color: color.ink2 },
  muted: { fontFamily: font.regular, fontSize: 15, lineHeight: 22, color: color.ink2 },
  small: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: color.ink2 },
  num: { fontFamily: font.display, fontSize: 32, lineHeight: 38, color: color.ink },
})

const HEADINGS = new Set<Variant>(['h1', 'h2', 'h3'])

export function T({ v = 'body', style, ...props }: TextProps & { v?: Variant; style?: StyleProp<TextStyle> }) {
  // Headings are announced as headings, so screen reader users can jump between sections.
  return <Text accessibilityRole={HEADINGS.has(v) ? 'header' : undefined} {...props} style={[text[v], style]} />
}

/** Lesson text with **bold** for the words that matter. Nothing else is parsed. */
export function Rich({ text: value, v = 'body', style }: { text: string; v?: Variant; style?: StyleProp<TextStyle> }) {
  const parts = value.split(/(\*\*[^*]+\*\*)/g)
  return (
    <T v={v} style={style}>
      {parts.map((p, i) =>
        p.startsWith('**') && p.endsWith('**') ? (
          <Text key={i} style={{ fontFamily: font.bold, color: color.ink }}>
            {p.slice(2, -2)}
          </Text>
        ) : (
          <Fragment key={i}>{p}</Fragment>
        ),
      )}
    </T>
  )
}

/** A scrolling screen on the stage background, padded clear of the notch. */
export function Screen({ children, top = true, contentStyle }: { children: ReactNode; top?: boolean; contentStyle?: StyleProp<ViewStyle> }) {
  const insets = useSafeAreaInsets()
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: color.stage }}
      contentContainerStyle={[{ paddingTop: top ? insets.top + 12 : 12, paddingBottom: 40, paddingHorizontal: space.gutter }, contentStyle]}
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  )
}

type ButtonKind = 'primary' | 'glow' | 'outline' | 'quiet'

export function Button({
  label,
  onPress,
  kind = 'primary',
  icon,
  disabled,
  style,
  small,
  note,
}: {
  label: string
  onPress: () => void
  /** Plays a sound: buzz on touch-down so the press is felt before the audio. */
  note?: boolean
  kind?: ButtonKind
  icon?: IconName
  disabled?: boolean
  style?: StyleProp<ViewStyle>
  small?: boolean
}) {
  const filled = kind === 'primary' || kind === 'glow'
  const fg = filled ? color.stage : color.ink
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPressIn={note ? noteHaptic : undefined}
      onPress={() => {
        if (filled && !note) void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {})
        onPress()
      }}
      style={({ pressed }) => [
        btn.base,
        small && btn.small,
        filled && btn.filled,
        kind === 'glow' && btn.glow,
        kind === 'outline' && btn.outline,
        kind === 'quiet' && btn.quiet,
        disabled && { opacity: 0.4 },
        pressed && { transform: [{ scale: 0.97 }] },
        style,
      ]}
    >
      {icon && <Icon name={icon} size={18} color={fg} />}
      <Text style={[btn.text, small && { fontSize: 14 }, { color: fg }]}>{label}</Text>
    </Pressable>
  )
}

const btn = StyleSheet.create({
  base: { minHeight: 52, paddingHorizontal: 22, borderRadius: radius.pill, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  small: { minHeight: 42, paddingHorizontal: 16 },
  filled: { backgroundColor: color.spot },
  glow: { shadowColor: color.spot, shadowOpacity: 0.6, shadowRadius: 18, shadowOffset: { width: 0, height: 0 }, elevation: 8 },
  outline: { borderWidth: 1.5, borderColor: color.lineStrong },
  quiet: { backgroundColor: 'rgba(255,255,255,0.06)' },
  text: { fontFamily: font.semibold, fontSize: 16 },
})

export function Card({ children, style, tint }: { children: ReactNode; style?: StyleProp<ViewStyle>; tint?: 'spot' | 'amber' | 'gel' }) {
  const t = tint === 'spot' ? { borderColor: 'rgba(255,61,127,0.3)', backgroundColor: 'rgba(255,61,127,0.09)' } : tint === 'amber' ? { borderColor: 'rgba(255,177,61,0.3)', backgroundColor: color.amberTint } : tint === 'gel' ? { borderColor: 'rgba(76,201,240,0.3)', backgroundColor: color.gelTint } : null
  return <View style={[{ backgroundColor: color.card, borderRadius: radius.card, borderWidth: 1, borderColor: color.line, padding: 20 }, t, style]}>{children}</View>
}

export function Chip({ label, selected, onPress, icon }: { label: string; selected?: boolean; onPress: () => void; icon?: IconName }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [
        { minHeight: 42, paddingHorizontal: 16, borderRadius: radius.pill, borderWidth: 1, borderColor: selected ? color.spot : color.line, backgroundColor: selected ? color.spotTint : color.raised, flexDirection: 'row', alignItems: 'center', gap: 6 },
        pressed && { opacity: 0.8 },
      ]}
    >
      {icon && <Icon name={icon} size={16} />}
      <Text style={{ fontFamily: font.medium, fontSize: 15, color: color.ink }}>{label}</Text>
    </Pressable>
  )
}

export function Tag({ label, tone = 'spot' }: { label: string; tone?: 'spot' | 'amber' | 'gel' }) {
  const bg = tone === 'amber' ? color.amberTint : tone === 'gel' ? color.gelTint : color.spotTint
  const fg = tone === 'amber' ? color.amber : tone === 'gel' ? color.gelSoft : color.spotSoft
  return (
    <View style={{ backgroundColor: bg, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 3, alignSelf: 'flex-start' }}>
      <Text style={{ fontFamily: font.semibold, fontSize: 12, color: fg }}>{label}</Text>
    </View>
  )
}

export function Divider({ style }: { style?: StyleProp<ViewStyle> }) {
  return <View style={[{ height: StyleSheet.hairlineWidth, backgroundColor: color.lineStrong }, style]} />
}

/** A checkbox row used by plans and practice lists. The row around it carries the label and state. */
export function CheckBox({ checked }: { checked: boolean }) {
  return (
    <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={{ width: 24, height: 24, borderRadius: 6, borderWidth: 1.5, borderColor: checked ? color.amber : color.lineStrong, backgroundColor: checked ? color.amber : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
      {checked && <Icon name="check" size={15} color={color.stage} strokeWidth={2.2} />}
    </View>
  )
}

export function Row({ children, style, gap = 10, ...props }: ViewProps & { children: ReactNode; style?: StyleProp<ViewStyle>; gap?: number }) {
  return (
    <View {...props} style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>
      {children}
    </View>
  )
}
