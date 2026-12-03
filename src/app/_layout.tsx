import '@/lib/storage'
import { Anton_400Regular } from '@expo-google-fonts/anton'
import { SpaceGrotesk_400Regular, SpaceGrotesk_500Medium, SpaceGrotesk_600SemiBold, SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk'
import { ClerkProvider } from '@clerk/expo'
import { tokenCache } from '@clerk/expo/token-cache'
import { useFonts } from 'expo-font'
import { DarkTheme, ThemeProvider } from 'expo-router'
import { Stack } from 'expo-router/stack'
import * as SplashScreen from 'expo-splash-screen'
import { StatusBar } from 'expo-status-bar'
import { useEffect, type ReactNode } from 'react'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { AccountProvider } from '@/lib/account/AccountProvider'
import { accountsEnabled, clerkPublishableKey } from '@/lib/account/config'
import { color } from '@/theme'

void SplashScreen.preventAutoHideAsync()

const theme = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, background: color.stage, card: color.stage, text: color.ink, border: color.line, primary: color.spot },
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
  const [loaded] = useFonts({ Anton_400Regular, SpaceGrotesk_400Regular, SpaceGrotesk_500Medium, SpaceGrotesk_600SemiBold, SpaceGrotesk_700Bold })
  useEffect(() => {
    if (loaded) void SplashScreen.hideAsync()
  }, [loaded])
  if (!loaded) return null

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
            </Stack>
          </Accounts>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  )
}
