import { useState } from 'react'
import { Linking, Pressable, Switch, Text, View } from 'react-native'
import { Icon } from '@/components/Icon'
import { Button, T } from '@/components/ui'
import { formatReminderTime, setReminderSettings, shiftReminderTime, useReminderSettings } from '@/lib/reminders'
import { color, font } from '@/theme'

function Step({ delta, onPress }: { delta: number; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${delta > 0 ? 'Later' : 'Earlier'} by ${Math.abs(delta)} minutes`}
      onPress={onPress}
      style={({ pressed }) => ({ width: 48, height: 44, borderRadius: 12, borderWidth: 1, borderColor: color.line, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? 'rgba(255,255,255,0.08)' : color.raised })}
    >
      <Text style={{ fontFamily: font.semibold, fontSize: 18, color: color.ink }}>{delta > 0 ? '+' : '−'}</Text>
    </Pressable>
  )
}

/**
 * Daily practice reminder: on or off, and the time it comes. Skipped on days
 * the learner has already practised.
 */
export function ReminderSetting({ bordered = true }: { bordered?: boolean }) {
  const settings = useReminderSettings()
  const [problem, setProblem] = useState<'denied' | 'unavailable' | null>(null)
  const time = formatReminderTime(settings)

  const toggle = async (on: boolean) => {
    const result = await setReminderSettings({ ...settings, enabled: on })
    setProblem(result === 'denied' || result === 'unavailable' ? result : null)
  }

  return (
    <View style={bordered ? { borderTopWidth: 1, borderTopColor: color.line } : undefined}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60 }}>
        <Icon name="bell" size={20} color={color.amber} />
        <View style={{ flex: 1 }}>
          <T>Daily reminder</T>
          <T v="small">{settings.enabled ? `${time}, unless you've already practised` : 'Off'}</T>
        </View>
        <Switch
          accessibilityLabel="Daily practice reminder"
          value={settings.enabled}
          onValueChange={(on) => void toggle(on)}
          trackColor={{ true: color.spot, false: color.line }}
          thumbColor={color.ink}
        />
      </View>
      {settings.enabled && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingBottom: 14 }}>
          <Step delta={-15} onPress={() => void setReminderSettings(shiftReminderTime(settings, -15))} />
          <View style={{ flex: 1, alignItems: 'center' }} accessible accessibilityLabel={`Reminder time ${time}`} accessibilityLiveRegion="polite">
            <T v="num" style={{ fontSize: 26, lineHeight: 32 }}>
              {time}
            </T>
          </View>
          <Step delta={15} onPress={() => void setReminderSettings(shiftReminderTime(settings, 15))} />
        </View>
      )}
      {problem && (
        <View style={{ paddingBottom: 14, gap: 8 }}>
          <T v="small">{problem === 'denied' ? 'Notifications are off for Encore. Turn them on in Settings to get a daily reminder.' : "This phone can't show Encore's reminders here. They work in the installed app."}</T>
          {problem === 'denied' && <Button small kind="quiet" label="Open Settings" onPress={() => void Linking.openSettings()} style={{ alignSelf: 'flex-start' }} />}
        </View>
      )}
    </View>
  )
}
