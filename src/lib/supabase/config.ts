/**
 * Supabase settings come from EXPO_PUBLIC_ env vars (see .env.example), which
 * Expo inlines at build time. Use the same project as the web app so progress
 * syncs between web and phone. Without them, progress stays on the device.
 */
const url = (process.env.EXPO_PUBLIC_SUPABASE_URL ?? '').trim().replace(/\/+$/, '')
const anonKey = (process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '').trim()

export const supabaseConfig = { url, anonKey }
export const isSupabaseConfigured = Boolean(url && anonKey)
