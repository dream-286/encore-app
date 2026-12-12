/**
 * Loads react-native-android-widget only where its native module exists:
 * Android development and store builds. Expo Go, iOS and the web get null,
 * so the app runs there unchanged.
 */
import { Platform, TurboModuleRegistry } from 'react-native'

type WidgetLib = typeof import('react-native-android-widget')

let lib: WidgetLib | null | undefined

export function widgetLib(): WidgetLib | null {
  if (lib !== undefined) return lib
  lib = null
  if (Platform.OS !== 'android') return lib
  try {
    if (TurboModuleRegistry.get('AndroidWidget')) lib = require('react-native-android-widget') as WidgetLib
  } catch {
    lib = null
  }
  return lib
}
