import { memo, useMemo } from 'react'
import { View, type StyleProp, type ViewStyle } from 'react-native'
import { SvgXml } from 'react-native-svg'
import { avatarSvg, type AvatarConfig } from '@/lib/avatar/avatar'
import { forNative } from '@/lib/avatar/native'
import { useAvatar } from '@/lib/avatar/useAvatar'
import { color } from '@/theme'

/** A Winkfold avatar drawn from its config, in a circle. Still on phones: the animations are CSS, which react-native-svg doesn't run. */
export const AvatarImage = memo(function AvatarImage({ config, size, style }: { config: AvatarConfig; size: number; style?: StyleProp<ViewStyle> }) {
  const key = JSON.stringify(config)
  const xml = useMemo(() => forNative(avatarSvg(config)), [key])
  return (
    <View style={[{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', backgroundColor: color.card }, style]}>
      <SvgXml xml={xml} width={size} height={size} />
    </View>
  )
})

/** The learner's avatar: the one they picked, or their random one. */
export function MyAvatar({ size, style }: { size: number; style?: StyleProp<ViewStyle> }) {
  return <AvatarImage config={useAvatar()} size={size} style={style} />
}
