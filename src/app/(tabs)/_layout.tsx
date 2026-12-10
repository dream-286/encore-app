import { Tabs } from 'expo-router/tabs'
import { Icon, type IconName } from '@/components/Icon'
import { SignInToast } from '@/components/SignInNudge'
import { color, font } from '@/theme'

const TABS: Array<{ name: string; title: string; icon: IconName }> = [
  { name: 'today', title: 'Today', icon: 'today' },
  { name: 'path', title: 'Path', icon: 'path' },
  { name: 'chords', title: 'Chords', icon: 'reference' },
  { name: 'songs', title: 'Songs', icon: 'songs' },
  { name: 'studio', title: 'Studio', icon: 'studio' },
]

export default function TabLayout() {
  return (
    <>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: color.spot,
          tabBarInactiveTintColor: color.ink2,
          tabBarStyle: { backgroundColor: color.stage, borderTopColor: color.line },
          tabBarLabelStyle: { fontFamily: font.medium, fontSize: 11 },
          sceneStyle: { backgroundColor: color.stage },
        }}
      >
        {TABS.map((t) => (
          <Tabs.Screen key={t.name} name={t.name} options={{ title: t.title, tabBarIcon: ({ color: c }) => <Icon name={t.icon} size={22} color={String(c)} /> }} />
        ))}
      </Tabs>
      <SignInToast />
    </>
  )
}
