import { isSupabaseConfigured } from '@/lib/supabase/config'

/**
 * Clerk handles sign-in; Supabase keeps the progress. Accounts switch on only
 * when both are set (see .env.example). Without them the app runs on the device only.
 */
export const clerkPublishableKey = (process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY ?? '').trim()

export const accountsEnabled = Boolean(clerkPublishableKey && isSupabaseConfigured)
