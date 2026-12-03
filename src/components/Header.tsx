import { router } from 'expo-router'
import type { ReactNode } from 'react'
import { Pressable, Text, View } from 'react-native'
import { useProgress } from '@/lib/progress'
import { color, font } from '@/theme'
import { Icon } from './Icon'
import { T } from './ui'

/** Avatar in the top corner: opens the profile, like the web app's phone top bar. */
export function Avatar() {
  const { profile } = useProgress()
  const initial = profile.name.trim().charAt(0).toUpperCase()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Your profile"
      onPress={() => router.push('/profile')}
      style={({ pressed }) => ({ width: 40, height: 40, borderRadius: 20, borderWidth: 1.5, borderColor: color.spot, alignItems: 'center', justifyContent: 'center', backgroundColor: color.spotTint, opacity: pressed ? 0.7 : 1 })}
    >
      {initial ? <Text style={{ fontFamily: font.display, fontSize: 18, color: color.ink }}>{initial}</Text> : <Icon name="user" size={20} />}
    </Pressable>
  )
}

/** Screen title with the avatar on the right. */
export function Header({ title, sub, children }: { title: string; sub?: string; children?: ReactNode }) {
  return (
    <View style={{ marginBottom: 18 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
        <View style={{ flex: 1 }}>
          {sub && <T v="muted">{sub}</T>}
          <T v="h1" style={{ marginTop: sub ? 2 : 0 }}>
            {title}
          </T>
        </View>
        <Avatar />
      </View>
      {children}
    </View>
  )
}

/** Back arrow and title for screens pushed on top of the tabs. */
export function BackHeader({ title }: { title?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 14 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Back"
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/today'))}
        style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.04)' })}
      >
        <Icon name="back" size={22} />
      </Pressable>
      {title && <T v="h3">{title}</T>}
    </View>
  )
}
