import { useAuth, useClerk, useUser } from '@clerk/expo'
import { AppState } from 'react-native'
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { clearActivity, setActivityOwner } from '@/lib/progress/activity'
import { ProgressProvider, useProgress } from '@/lib/progress/ProgressProvider'
import { GUEST_PROGRESS_KEY, LocalProgressStore, safeLocalStorage, userProgressKey, type ProgressStore } from '@/lib/progress/store'
import type { ProgressState } from '@/lib/progress/types'
import { getSupabase, setSupabaseToken } from '@/lib/supabase/client'
import { pullLearner, pushLearner } from '@/lib/sync/remote'
import { SyncedProgressStore, type SyncStatus } from '@/lib/sync/SyncedProgressStore'
import { accountsEnabled } from './config'

export type AccountStatus = 'off' | 'loading' | 'signed-out' | 'signed-in'

interface AccountContextValue {
  /** 'off' when this build has no Clerk and Supabase settings: everything stays on the device. */
  status: AccountStatus
  /** The signed-in learner's id, or null. Seeds their random avatar. */
  userId: string | null
  /** Shown only on the Account screen. Everywhere else shows the learner's name. */
  email: string | null
  /** First name from the sign-in (e.g. their Google account), used to suggest a name. */
  firstName: string | null
  sync: SyncStatus | null
  signOut(): Promise<void>
  deleteAccount(): Promise<void>
  syncNow(): void
}

const AccountContext = createContext<AccountContextValue | null>(null)
const storage = safeLocalStorage()

/** Who was signed in last, so the app opens on their progress even when Clerk can't load (offline). */
const LAST_USER_KEY = 'encore.lastUser'
type LastUser = { id: string; email: string | null; firstName: string | null }

function readLastUser(): LastUser | null {
  try {
    const raw = storage?.getItem(LAST_USER_KEY)
    return raw ? (JSON.parse(raw) as LastUser) : null
  } catch {
    return null
  }
}

function writeLastUser(user: LastUser | null) {
  try {
    if (user) storage?.setItem(LAST_USER_KEY, JSON.stringify(user))
    else storage?.removeItem(LAST_USER_KEY)
  } catch {
    /* storage blocked: Clerk's own session still works online */
  }
}

/**
 * On first sign-in on this device, carry over what was practised before
 * signing in. Sync then merges it with anything already in the account.
 */
function adoptGuestProgress(userId: string) {
  try {
    const key = userProgressKey(userId)
    const guest = storage?.getItem(GUEST_PROGRESS_KEY)
    if (!guest || storage?.getItem(key)) return
    const state = JSON.parse(guest) as ProgressState
    const practised = Object.values(state.byInstrument).some((p) => p && (p.completedLessons.length > 0 || Object.keys(p.practiceLog).length > 0))
    if (state.profile.onboarded || practised) {
      // A profile set up here wins over the blank one made at sign-up. A blank
      // guest profile is left undated so an existing account's profile wins.
      if (state.profile.onboarded) state.profile.updatedAt = new Date().toISOString()
      storage?.setItem(key, JSON.stringify(state))
    }
    storage?.removeItem(GUEST_PROGRESS_KEY)
  } catch {
    /* storage blocked: the account's own progress loads instead */
  }
}

function forgetOnDevice(userId: string) {
  void new LocalProgressStore(storage, userProgressKey(userId)).clear()
}

/**
 * Fills in the learner's name from their sign-in when they finished
 * onboarding without one, so Profile says "Mia" rather than "You".
 * Waits for onboarding so a blank profile on a new device can't win over the
 * account's real one.
 */
function NameFromSignIn({ firstName }: { firstName: string | null }) {
  const { profile, updateProfile } = useProgress()
  const missing = profile.onboarded && !profile.name.trim()
  useEffect(() => {
    if (missing && firstName?.trim()) updateProfile({ name: firstName.trim().slice(0, 40) })
  }, [missing, firstName, updateProfile])
  return null
}

interface Identity {
  status: AccountStatus
  userId: string | null
  email: string | null
  firstName: string | null
  /** Clerk's sign-out (this device only), or a no-op when Clerk isn't loaded. */
  endSession(): Promise<void>
  /** Delete the Clerk user, after their progress is gone. */
  deleteUser(): Promise<void>
}

/** Progress and sync for whoever is signed in (or the guest). Shared by both providers below. */
function AccountCore({ identity, children }: { identity: Identity; children: ReactNode }) {
  const { status, userId, email, firstName } = identity
  const [sync, setSync] = useState<SyncStatus | null>(null)
  const identityRef = useRef(identity)
  identityRef.current = identity

  // Where progress lives: this device only, or the learner's device copy kept
  // in step with their account.
  const store = useMemo<ProgressStore>(() => {
    if (!userId) return new LocalProgressStore()
    adoptGuestProgress(userId)
    return new SyncedProgressStore({
      local: new LocalProgressStore(storage, userProgressKey(userId)),
      remote: {
        pull: async () => pullLearner(await getSupabase(), userId),
        push: async (state, remote) => pushLearner(await getSupabase(), userId, state, remote),
      },
      onStatus: setSync,
    })
  }, [userId])

  const syncedRef = useRef<SyncedProgressStore | null>(null)
  useEffect(() => {
    const synced = store instanceof SyncedProgressStore ? store : null
    syncedRef.current = synced
    setSync(null)
    if (!synced) return
    const kick = () => void synced.sync()
    // Sync when the app comes back to the foreground, and every few minutes while open.
    const sub = AppState.addEventListener('change', (next) => next === 'active' && kick())
    const every = setInterval(kick, 5 * 60_000)
    return () => {
      sub.remove()
      clearInterval(every)
      synced.dispose()
    }
  }, [store])

  const value = useMemo<AccountContextValue>(
    () => ({
      status,
      userId,
      email,
      firstName,
      sync,

      async signOut() {
        // Send any last changes up. Keep the device copy if that fails, so
        // nothing is lost; it syncs next time this account signs in here.
        const current = syncedRef.current
        if (current) {
          await current.sync()
          if (current.syncStatus.kind === 'idle' && userId) forgetOnDevice(userId)
        }
        writeLastUser(null)
        await identityRef.current.endSession()
      },

      async deleteAccount() {
        const client = await getSupabase()
        const { error } = await client.rpc('delete_my_account', {})
        if (error) throw new Error(error.message)
        if (userId) forgetOnDevice(userId)
        clearActivity()
        writeLastUser(null)
        await identityRef.current.deleteUser()
      },

      syncNow: () => void syncedRef.current?.sync(),
    }),
    [status, email, firstName, sync, userId],
  )

  // Journal notes and session detail are kept per learner on this device.
  setActivityOwner(userId ?? null)

  return (
    <AccountContext.Provider value={value}>
      {status !== 'loading' && (
        // A new key remounts progress when someone signs in or out.
        <ProgressProvider key={userId ?? 'guest'} store={store}>
          {userId && <NameFromSignIn firstName={firstName} />}
          {children}
        </ProgressProvider>
      )}
    </AccountContext.Provider>
  )
}

/** How long to wait for Clerk before opening on the last signed-in learner's device copy. */
const CLERK_WAIT_MS = 4000

/** Accounts on: Clerk says who is signed in. Must sit inside <ClerkProvider>. */
function ClerkAccount({ children }: { children: ReactNode }) {
  const { isLoaded, isSignedIn, userId, getToken } = useAuth()
  const { user } = useUser()
  const clerk = useClerk()
  const [lastUser] = useState(readLastUser)
  const [gaveUp, setGaveUp] = useState(false)

  // Clerk checks the session with its servers. Offline (or slow), carry on with
  // the device copy of whoever was signed in last; it syncs once Clerk is back.
  useEffect(() => {
    if (isLoaded) return
    const t = setTimeout(() => setGaveUp(true), CLERK_WAIT_MS)
    return () => clearTimeout(t)
  }, [isLoaded])

  useEffect(() => {
    setSupabaseToken(async () => (isLoaded ? ((await getToken()) ?? null) : null))
  }, [isLoaded, getToken])

  const email = user?.primaryEmailAddress?.emailAddress ?? null
  const firstName = user?.firstName ?? null

  useEffect(() => {
    if (!isLoaded) return
    if (isSignedIn && userId) writeLastUser({ id: userId, email, firstName })
    else writeLastUser(null)
  }, [isLoaded, isSignedIn, userId, email, firstName])

  let identity: Omit<Identity, 'endSession' | 'deleteUser'>
  if (isLoaded) {
    identity = isSignedIn && userId ? { status: 'signed-in', userId, email, firstName } : { status: 'signed-out', userId: null, email: null, firstName: null }
  } else if (gaveUp) {
    identity = lastUser
      ? { status: 'signed-in', userId: lastUser.id, email: lastUser.email, firstName: lastUser.firstName }
      : { status: 'signed-out', userId: null, email: null, firstName: null }
  } else {
    identity = { status: 'loading', userId: null, email: null, firstName: null }
  }

  return (
    <AccountCore
      identity={{
        ...identity,
        endSession: async () => {
          if (clerk.loaded) await clerk.signOut()
        },
        deleteUser: async () => {
          await user?.delete()
          if (clerk.loaded) await clerk.signOut().catch(() => {})
        },
      }}
    >
      {children}
    </AccountCore>
  )
}

const offIdentity: Identity = {
  status: 'off',
  userId: null,
  email: null,
  firstName: null,
  endSession: async () => {},
  deleteUser: async () => {},
}

export function AccountProvider({ children }: { children: ReactNode }) {
  if (accountsEnabled) return <ClerkAccount>{children}</ClerkAccount>
  return <AccountCore identity={offIdentity}>{children}</AccountCore>
}

export function useAccount(): AccountContextValue {
  const ctx = useContext(AccountContext)
  if (!ctx) throw new Error('useAccount must be used inside <AccountProvider>')
  return ctx
}
