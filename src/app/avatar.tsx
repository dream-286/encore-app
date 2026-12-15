/**
 * Pick or edit your avatar: browse Winkfold's characters by pack, roll a
 * random one, and give it a new colour. Opens as a sheet from the profile.
 */
import * as Haptics from 'expo-haptics'
import { router } from 'expo-router'
import { memo, useState } from 'react'
import { Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native'
import Animated, { ZoomIn } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { AvatarImage } from '@/components/Avatar'
import { Icon } from '@/components/Icon'
import { Button, Chip, T } from '@/components/ui'
import { AVATAR_COLORS, AVATAR_IDS, AVATAR_PACKS, packOf, randomAvatar, type AvatarConfig, type AvatarPackId } from '@/lib/avatar/avatar'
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
  const [tab, setTab] = useState<AvatarPackId>(packOf(current.id).id)
  const pack = AVATAR_PACKS.find((p) => p.id === tab)!
  const draftPack = packOf(draft.id)

  const inner = Math.min(width, 560) - space.gutter * 2
  const thumb = Math.floor((inner - 3 * 10) / 4)

  const close = () => (router.canGoBack() ? router.back() : router.replace('/profile'))
  const pick = (id: string) => {
    tick()
    setDraft((d) => ({ id, ...(d.color && packOf(id).recolor ? { color: d.color } : {}) }))
  }
  const roll = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {})
    let next = randomAvatar()
    while (next.id === draft.id && AVATAR_IDS.length > 1) next = randomAvatar()
    setDraft(next)
    setTab(packOf(next.id).id)
  }
  const setColor = (color: string | undefined) => {
    tick()
    setDraft((d) => (color ? { id: d.id, color } : { id: d.id }))
  }
  const save = () => {
    updateProfile({ avatar: draft })
    close()
  }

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

        <T v="label" style={{ marginTop: 20 }}>
          Colour
        </T>
        {draftPack.recolor ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 10, marginHorizontal: -space.gutter }} contentContainerStyle={{ gap: 8, paddingHorizontal: space.gutter, alignItems: 'center' }}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Original colour"
              accessibilityState={{ selected: !draft.color }}
              onPress={() => setColor(undefined)}
              style={({ pressed }) => ({ height: 44, paddingHorizontal: 14, borderRadius: 22, borderWidth: 2, borderColor: !draft.color ? color.spot : color.line, justifyContent: 'center', transform: [{ scale: pressed ? 0.92 : 1 }] })}
            >
              <Text style={{ fontFamily: font.medium, fontSize: 13, color: !draft.color ? color.ink : color.ink2 }}>Original</Text>
            </Pressable>
            {AVATAR_COLORS.map((v) => {
              const on = draft.color === v
              return (
                <Pressable
                  key={v}
                  accessibilityRole="button"
                  accessibilityLabel={`Colour ${v}`}
                  accessibilityState={{ selected: on }}
                  onPress={() => setColor(v)}
                  style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, padding: 3, borderWidth: 2, borderColor: on ? color.spot : 'transparent', transform: [{ scale: pressed ? 0.9 : 1 }] })}
                >
                  <View style={{ flex: 1, borderRadius: 20, backgroundColor: v, borderWidth: on ? 2 : 1, borderColor: on ? color.ink : 'rgba(255,255,255,0.15)' }} />
                </Pressable>
              )
            })}
          </ScrollView>
        ) : (
          <T v="muted" style={{ marginTop: 6 }}>
            People keep their own colours.
          </T>
        )}

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 18, marginHorizontal: -space.gutter }} contentContainerStyle={{ gap: 8, paddingHorizontal: space.gutter }}>
          {AVATAR_PACKS.map((p) => (
            <Chip key={p.id} label={p.name} selected={tab === p.id} onPress={() => setTab(p.id)} />
          ))}
        </ScrollView>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 14 }}>
          {pack.characters.map((slug) => {
            const id = `${pack.id}/${slug}`
            const on = draft.id === id
            return (
              <Pressable
                key={id}
                accessibilityRole="button"
                accessibilityLabel={slug.replace(/-/g, ' ')}
                accessibilityState={{ selected: on }}
                onPress={() => pick(id)}
                style={({ pressed }) => ({ width: thumb, height: thumb, borderRadius: 18, borderWidth: on ? 2 : 1, borderColor: on ? color.spot : color.line, backgroundColor: on ? color.spotTint : 'transparent', alignItems: 'center', justifyContent: 'center', transform: [{ scale: pressed ? 0.94 : 1 }] })}
              >
                <Thumb config={{ id, ...(draft.color && pack.recolor ? { color: draft.color } : {}) }} size={thumb - 14} />
              </Pressable>
            )
          })}
        </View>
      </ScrollView>

      <View style={{ borderTopWidth: 1, borderTopColor: color.line, paddingHorizontal: space.gutter, paddingTop: 12, paddingBottom: insets.bottom + 12, gap: 8 }}>
        <Button label="Save avatar" kind="glow" onPress={save} />
        <T v="small" style={{ textAlign: 'center', fontSize: 11.5 }}>
          Characters by Winkfold, MIT licence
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
