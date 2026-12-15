import '@/lib/storage'
import { Anton_400Regular } from '@expo-google-fonts/anton'
import { SpaceGrotesk_400Regular, SpaceGrotesk_500Medium, SpaceGrotesk_600SemiBold, SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk'
import { ClerkProvider } from '@clerk/expo'
import { tokenCache } from '@clerk/expo/token-cache'
import { useFonts } from 'expo-font'
import { DarkTheme, router, ThemeProvider, type Href } from 'expo-router'
import { Stack } from 'expo-router/stack'
import * as SplashScreen from 'expo-splash-screen'
import { StatusBar } from 'expo-status-bar'
import { useEffect, useState, type ReactNode } from 'react'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { CelebrationHost } from '@/components/celebration/CelebrationHost'
import { LaunchIntro } from '@/components/LaunchIntro'
import { AccountProvider } from '@/lib/account/AccountProvider'
import { accountsEnabled, clerkPublishableKey } from '@/lib/account/config'
import { markAppReady } from '@/lib/launch'
import { onReminderTap } from '@/lib/reminders'
import { color } from '@/theme'

void SplashScreen.preventAutoHideAsync()
// The launch intro takes over from the splash on its first frame, so a quick fade is enough.
SplashScreen.setOptions({ duration: 200, fade: true })

const theme = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, background: color.stage, card: color.stage, text: color.ink, border: color.line, primary: color.spot },
}

/** Renders only once accounts and progress have loaded, and tells the launch intro. */
function AppReady() {
  useEffect(markAppReady, [])
  // Tapping a practice reminder opens Today.
  useEffect(() => onReminderTap((url) => router.navigate(url as Href)), [])
  return null
}

function Accounts({ children }: { children: ReactNode }) {
  if (!accountsEnabled) return <AccountProvider>{children}</AccountProvider>
  return (
    <ClerkProvider publishableKey={clerkPublishableKey} tokenCache={tokenCache}>
      <AccountProvider>{children}</AccountProvider>
    </ClerkProvider>
  )
}

export default function RootLayout() {
  const [loaded, fontError] = useFonts({ Anton_400Regular, SpaceGrotesk_400Regular, SpaceGrotesk_500Medium, SpaceGrotesk_600SemiBold, SpaceGrotesk_700Bold })
  const [intro, setIntro] = useState(true)
  // Backstop: the intro hides the splash on its first frame, but never leave it up for good.
  useEffect(() => {
    if (!loaded && !fontError) return
    const t = setTimeout(() => void SplashScreen.hideAsync().catch(() => {}), 1500)
    return () => clearTimeout(t)
  }, [loaded, fontError])
  // The native splash stays up until the intro's first frame hides it.
  if (!loaded && !fontError) return null

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: color.stage }}>
      <SafeAreaProvider>
        <ThemeProvider value={theme}>
          <StatusBar style="light" />
          <Accounts>
            <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.stage }, animation: 'slide_from_right' }}>
              <Stack.Screen name="(tabs)" />
              <Stack.Screen name="welcome" options={{ animation: 'fade' }} />
              <Stack.Screen name="lesson/[id]" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
              <Stack.Screen name="avatar" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
            </Stack>
            <AppReady />
            <CelebrationHost />
          </Accounts>
          {intro && <LaunchIntro onDone={() => setIntro(false)} />}
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  )
}
