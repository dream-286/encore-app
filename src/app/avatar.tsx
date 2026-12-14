/**
 * Pick or edit your avatar: choose a style (critters, moods, sprouts, bots,
 * cats or dogs), roll a new random one, then swap parts and colours. Every
 * choice is a little preview of your own avatar, so you see what you'll get.
 * Opens as a sheet from the profile.
 */
import * as Haptics from 'expo-haptics'
import { router } from 'expo-router'
import { memo, useMemo, useState } from 'react'
import { Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native'
import Animated, { ZoomIn } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { AvatarImage } from '@/components/Avatar'
import { Icon } from '@/components/Icon'
import { Button, Chip, T } from '@/components/ui'
import { AVATAR_BACKGROUNDS, AVATAR_STYLES, NONE, colorChoices, partChoices, randomSeed, resolveAvatar, styleInfo, type AvatarConfig, type AvatarStyleId } from '@/lib/avatar/avatar'
import { useAvatar } from '@/lib/avatar/useAvatar'
import { useProgress } from '@/lib/progress'
import { color, font, space } from '@/theme'

const COLOURS = 'colours'
const tick = () => void Haptics.selectionAsync().catch(() => {})

export default function AvatarEditor() {
  const insets = useSafeAreaInsets()
  const { width } = useWindowDimensions()
  const { updateProfile } = useProgress()
  const current = useAvatar()
  const [draft, setDraft] = useState<AvatarConfig>(current)
  const info = styleInfo(draft.style)
  const [tab, setTab] = useState<string>(info.parts[0]!.key)
  const resolved = useMemo(() => resolveAvatar(draft), [draft])

  const inner = Math.min(width, 560) - space.gutter * 2
  const styleTile = Math.floor((inner - 5 * 8) / 6)
  const thumb = Math.floor((inner - 3 * 10) / 4)

  const close = () => (router.canGoBack() ? router.back() : router.replace('/profile'))
  const pickStyle = (id: AvatarStyleId) => {
    if (id === draft.style) return
    tick()
    // Parts and colours belong to a style, so a new style starts from the seed.
    setDraft({ style: id, seed: draft.seed })
    setTab(styleInfo(id).parts[0]!.key)
  }
  const roll = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {})
    setDraft({ style: draft.style, seed: randomSeed() })
  }
  const setPart = (key: string, value: string) => {
    tick()
    setDraft((d) => ({ ...d, parts: { ...d.parts, [key]: value } }))
  }
  const setColor = (key: string, value: string) => {
    tick()
    setDraft((d) => ({ ...d, colors: { ...d.colors, [key]: value } }))
  }
  const setBackground = (value: string) => {
    tick()
    setDraft((d) => ({ ...d, background: value }))
  }
  const save = () => {
    updateProfile({ avatar: draft })
    close()
  }

  const part = info.parts.find((p) => p.key === tab)

  return (
    <View style={{ flex: 1, backgroundColor: color.stage }}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 10, paddingBottom: 24, paddingHorizontal: space.gutter, width: '100%', maxWidth: 560, alignSelf: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <T v="label">Your avatar</T>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close"
            onPress={close}
            style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: color.line, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}
          >
            <Icon name="close" />
          </Pressable>
        </View>

        <View style={{ alignItems: 'center', marginTop: 4 }}>
          <View style={{ width: 152, height: 152, borderRadius: 76, borderWidth: 3, borderColor: color.spot, alignItems: 'center', justifyContent: 'center', shadowColor: color.spot, shadowOpacity: 0.7, shadowRadius: 24, shadowOffset: { width: 0, height: 0 }, elevation: 10, backgroundColor: color.stage }}>
            <Animated.View key={JSON.stringify(draft)} entering={ZoomIn.springify().damping(13).stiffness(240)}>
              <AvatarImage config={draft} size={138} />
            </Animated.View>
          </View>
          <Button label="Surprise me" icon="dice" kind="outline" small onPress={roll} style={{ marginTop: 16 }} />
        </View>

        <T v="label" style={{ marginTop: 22 }}>
          Style
        </T>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
          {AVATAR_STYLES.map((s) => {
            const on = s.id === draft.style
            return (
              <Pressable
                key={s.id}
                accessibilityRole="button"
                accessibilityLabel={`${s.name} style`}
                accessibilityState={{ selected: on }}
                onPress={() => pickStyle(s.id)}
                style={({ pressed }) => ({ width: styleTile, alignItems: 'center', gap: 3, paddingTop: 5, paddingBottom: 4, borderRadius: 14, borderWidth: 1, borderColor: on ? color.spot : color.line, backgroundColor: on ? color.spotTint : 'transparent', transform: [{ scale: pressed ? 0.95 : 1 }] })}
              >
                <Thumb config={{ style: s.id, seed: draft.seed }} size={styleTile - 12} />
                <Text numberOfLines={1} style={{ fontFamily: font.medium, fontSize: 10.5, color: on ? color.ink : color.ink2 }}>
                  {s.name}
                </Text>
              </Pressable>
            )
          })}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 18, marginHorizontal: -space.gutter }} contentContainerStyle={{ gap: 8, paddingHorizontal: space.gutter }}>
          {[...info.parts, { key: COLOURS, label: 'Colours' }].map((t) => (
            <Chip key={t.key} label={t.label} selected={tab === t.key} onPress={() => setTab(t.key)} />
          ))}
        </ScrollView>

        {part ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 14 }}>
            {partChoices(draft.style, part.key).map((choice) => {
              const on = resolved.parts[part.key] === choice
              return (
                <Pressable
                  key={choice}
                  accessibilityRole="button"
                  accessibilityLabel={choice === NONE ? `No ${part.label.toLowerCase()}` : `${part.label}: ${words(choice)}`}
                  accessibilityState={{ selected: on }}
                  onPress={() => setPart(part.key, choice)}
                  style={({ pressed }) => ({ width: thumb, height: thumb, borderRadius: 18, borderWidth: on ? 2 : 1, borderColor: on ? color.spot : color.line, alignItems: 'center', justifyContent: 'center', transform: [{ scale: pressed ? 0.94 : 1 }] })}
                >
                  <Thumb config={{ ...draft, parts: { ...draft.parts, [part.key]: choice } }} size={thumb - 14} />
                  {choice === NONE && (
                    <View style={{ position: 'absolute', right: 4, bottom: 4, borderRadius: 99, backgroundColor: color.stage, paddingHorizontal: 6 }}>
                      <Text style={{ fontFamily: font.medium, fontSize: 10.5, color: color.ink2 }}>None</Text>
                    </View>
                  )}
                </Pressable>
              )
            })}
          </View>
        ) : (
          <View style={{ gap: 20, marginTop: 16 }}>
            {info.colors.map((c) => (
              <Swatches key={c.key} label={c.label} values={colorChoices(draft.style, c.key)} current={resolved.colors[c.key]} onPick={(v) => setColor(c.key, v)} />
            ))}
            {info.background ? (
              <Swatches label="Background" values={AVATAR_BACKGROUNDS} current={resolved.background} onPick={setBackground} />
            ) : (
              <T v="muted">Pick a place in the Place tab to change what's behind your {info.name.toLowerCase().replace(/s$/, '')}.</T>
            )}
          </View>
        )}
      </ScrollView>

      <View style={{ borderTopWidth: 1, borderTopColor: color.line, paddingHorizontal: space.gutter, paddingTop: 12, paddingBottom: insets.bottom + 12, gap: 8 }}>
        <Button label="Save avatar" kind="glow" onPress={save} />
        <T v="small" style={{ textAlign: 'center', fontSize: 11.5 }}>
          Art: {info.credit} · Made with DiceBear
        </T>
      </View>
    </View>
  )
}

/** Previews re-render only when their own config changes. */
const Thumb = memo(
  function Thumb({ config, size }: { config: AvatarConfig; size: number }) {
    return <AvatarImage config={config} size={size} />
  },
  (a, b) => a.size === b.size && JSON.stringify(a.config) === JSON.stringify(b.config),
)

function Swatches({ label, values, current, onPick }: { label: string; values: string[]; current?: string; onPick: (v: string) => void }) {
  return (
    <View>
      <T v="label">{label}</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 10 }}>
        {values.map((v) => {
          const on = current === v
          return (
            <Pressable
              key={v}
              accessibilityRole="button"
              accessibilityLabel={`${label} colour ${v}`}
              accessibilityState={{ selected: on }}
              onPress={() => onPick(v)}
              style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, padding: 3, borderWidth: 2, borderColor: on ? color.spot : 'transparent', transform: [{ scale: pressed ? 0.9 : 1 }] })}
            >
              <View style={{ flex: 1, borderRadius: 20, backgroundColor: v, borderWidth: on ? 2 : 1, borderColor: on ? color.ink : 'rgba(255,255,255,0.15)' }} />
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}

/** 'bigPupils' → 'big pupils', for screen readers. */
function words(name: string): string {
  return name.replace(/([a-z])([A-Z0-9])/g, '$1 $2').toLowerCase()
}
