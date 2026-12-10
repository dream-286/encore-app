/**
 * The "Streak" home screen widget: today's streak with Pip under a spotlight.
 * Pip glows when today's practice is done and looks worried when the streak
 * is waiting on today. Tapping anywhere opens the app.
 *
 * Built from react-native-android-widget primitives, which Android draws as
 * native views (not regular React Native components).
 */
import { FlexWidget, OverlapWidget, SvgWidget, TextWidget } from 'react-native-android-widget'
import { color, font } from '@/theme'
import { flame, layoutFor, pipBox, scene } from './scene'
import type { WidgetView } from './state'

const RADIUS = 24

export function StreakWidget({ view, width, height }: { view: WidgetView; width: number; height: number }) {
  const wide = layoutFor(width, height) === 'wide'
  const pip = pipBox(width, height)
  const countSize = Math.round(Math.min(wide ? 44 : 38, height * (wide ? 0.3 : 0.24)))
  const showDetail = wide ? height >= 100 : height >= 170
  const numberColor = view.lit ? color.ink : color.ink2
  const showCount = view.mood !== 'new' && view.mood !== 'fresh'

  return (
    <OverlapWidget
      clickAction="OPEN_APP"
      accessibilityLabel={view.label}
      style={{ width: 'match_parent', height: 'match_parent', borderRadius: RADIUS, overflow: 'hidden', backgroundColor: color.stage }}
    >
      <SvgWidget svg={scene(width, height, view.mood)} style={{ width, height }} />
      <FlexWidget
        style={{
          width: wide ? Math.max(80, Math.round(pip.x)) : 'match_parent',
          height: wide ? 'match_parent' : Math.max(40, Math.round(pip.y + pip.h * 0.3)),
          flexDirection: 'column',
          alignItems: wide ? 'flex-start' : 'center',
          justifyContent: wide ? 'center' : 'flex-start',
          paddingTop: wide ? 0 : 14,
          paddingLeft: wide ? 18 : 10,
          paddingRight: wide ? 4 : 10,
        }}
      >
        {showCount ? (
          <FlexWidget style={{ flexDirection: 'row', alignItems: 'center' }}>
            <SvgWidget svg={flame(view.lit, Math.round(countSize * 0.8))} style={{ width: Math.round(countSize * 0.8), height: Math.round(countSize * 0.8), marginRight: 4 }} />
            <TextWidget text={String(view.streak)} style={{ fontFamily: font.display, fontSize: countSize, color: numberColor }} />
          </FlexWidget>
        ) : (
          <TextWidget text="ENCORE" style={{ fontFamily: font.display, fontSize: Math.round(countSize * 0.62), letterSpacing: 0.12, color: color.spotSoft }} />
        )}
        <TextWidget
          text={view.headline}
          maxLines={2}
          style={{ fontFamily: font.bold, fontSize: wide ? 17 : 15, color: color.ink, textAlign: wide ? 'left' : 'center', marginTop: 2 }}
        />
        {showDetail ? (
          <TextWidget
            text={view.detail}
            maxLines={2}
            style={{ fontFamily: font.medium, fontSize: 12, color: color.ink2, textAlign: wide ? 'left' : 'center', marginTop: 3 }}
          />
        ) : null}
      </FlexWidget>
    </OverlapWidget>
  )
}
