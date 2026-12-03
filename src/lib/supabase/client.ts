import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { isSupabaseConfigured, supabaseConfig } from './config'
import type { Database } from './database.types'

export type EncoreClient = SupabaseClient<Database>

let client: EncoreClient | null = null
let tokenGetter: () => Promise<string | null> = async () => null

/**
 * Sign-in is Clerk's job. Each request to Supabase carries the learner's
 * current Clerk session token, which Supabase checks (third-party auth) so
 * row-level security knows who is asking. AccountProvider sets this.
 */
export function setSupabaseToken(getter: () => Promise<string | null>) {
  tokenGetter = getter
}

export async function getSupabase(): Promise<EncoreClient> {
  if (!isSupabaseConfigured) throw new Error('Supabase is not configured')
  client ??= createClient<Database>(supabaseConfig.url, supabaseConfig.anonKey, {
    accessToken: () => tokenGetter(),
    // Clerk owns the session, so Supabase keeps none of its own.
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  })
  return client
}
