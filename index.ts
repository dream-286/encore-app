// Entry point: the Expo Router app, plus the Android home screen widget's
// background task (a no-op in Expo Go, iOS and the web).
import 'expo-router/entry'
import { registerWidget } from '@/widget'

registerWidget()
