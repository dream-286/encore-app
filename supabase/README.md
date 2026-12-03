# Accounts: Clerk sign-in, Supabase data

Clerk signs learners in. Supabase holds their progress and lesson audio, and trusts Clerk's sign-in through its third-party auth integration. The app works without any of this: with no Clerk or Supabase settings it keeps progress on the device, as before.

## How it fits together

- **Each learner has their own account.** They sign in at `/account` with Google, or their email with either a password or a one-time emailed code, on Clerk's sign-in screen styled to match Encore. Signing in is optional: the app works fully without an account.
- **Learner ids are Clerk user ids** (`user_…`). Supabase reads them from the `sub` claim of Clerk's session token (`public.requesting_user_id()`), and every policy uses that.
- **Anything practised before signing in comes along.** On first sign-in on a device, that device's progress is merged into the account.
- **Progress is offline-first.** It saves on the device and syncs in the background: on open, 2 seconds after a change, when the connection returns, when the app comes back to the front, and every 5 minutes. Merging never loses work: practice minutes per day keep the larger value; lessons, rest days used and badges are unions; the profile and rest days still available follow the newest edit. The database applies the same rules in `merge_instrument_progress`, so two devices can't overwrite each other.
- **Row-level security** is on for every table. A learner can only read or change their own rows. The badge and quest catalogue is read-only.
- **Lesson audio** lives in the public `lesson-audio` bucket. Anyone can read it (it's course content), only the service role can upload. The service worker caches each file after its first play.

| Table / view | What it holds |
| --- | --- |
| `profiles` | One row per learner, created by the app on their first sign-in: name, instrument, level, goals, daily minutes. |
| `instrument_progress` | Per learner and instrument: lessons done, rest days available. |
| `practice_days` | Minutes per day, and days a rest day covered. Streaks come from these. |
| `badges`, `quests` | The shared catalogue (seeded with a starter set). |
| `user_badges`, `user_quests` | What each learner has earned and how far along each quest they are. |
| `learner_streaks` (view) | Current and longest streak per learner and instrument. |

Functions the app calls: `merge_instrument_progress` and `delete_my_account` (deletes all the learner's progress; the app then deletes their Clerk user).

## Setting up

### 1. Clerk (sign-in)

1. Create an application at [clerk.com](https://dashboard.clerk.com) named **Encore**. Under sign-in options turn on **Google**, **Email** and **Password**.
2. *Configure → Email, phone, username*: require an email address and use **Email verification code** to verify it (so learners can type the code in the installed app). Then turn on both sign-in options for email: **Password** and **Email verification code**. With both on, Clerk's sign-in screen asks for the password and offers **Use another method → Email code**, so learners choose either way. **Forgot password?** emails a reset code. If your dashboard has a setting to make the password optional at sign-up, turn it on so people can sign up without one too.
3. *Configure → Customization → Branding*: add the Encore logo. Clerk's emails then come from Encore, not a generic sender.
4. *Configure → Restrictions* (or *User & authentication → Account deletion*, depending on dashboard version): allow users to **delete their own accounts**, so "Delete my account" works.
5. *Configure → API keys*: copy the **Publishable key** (`pk_test_…` or `pk_live_…`). The secret key is never needed in this app.
6. *Integrations → Supabase*: activate it and copy the **Clerk domain** it shows. This adds the `role: authenticated` claim Supabase needs to Clerk's session tokens.

A development instance (`pk_test_…`) works on localhost and on preview URLs straight away. For the real launch, make a production instance: it needs your own domain and your own Google OAuth client (Clerk walks you through both), and gives a `pk_live_…` key.

### 2. Supabase (data)

1. Create a project at [supabase.com](https://supabase.com/dashboard), if you haven't already.
2. **Run the migrations** in filename order from `supabase/migrations/`. Either paste each file into the SQL Editor and run it, or use the Supabase CLI:
   ```bash
   npx supabase init        # once, creates supabase/config.toml
   npx supabase link --project-ref <your-project-ref>
   npx supabase db push
   ```
   Already ran the earlier ones? Just run `20261201000000_clerk_sign_in.sql`. It moves sign-in to Clerk; accounts made with the old email links can't sign in any more (their rows stay, unreachable).
3. *Authentication → Sign In / Providers → Third-party auth*: **Add provider → Clerk**, and paste the Clerk domain from step 1.6. Supabase's own email sign-in isn't used any more, so its emails and redirect URLs no longer matter.

### 3. The app

Copy `.env.example` to `.env.local` and fill in `VITE_CLERK_PUBLISHABLE_KEY`, `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (from Supabase *Project Settings → API*; newer projects call it the publishable key, `sb_publishable_…`, and you can set it as `VITE_SUPABASE_PUBLISHABLE_KEY` instead). Restart `npm run dev` after changing them. They're read at build time, so on a host set them in its environment settings and redeploy. On Vercel: *Project → Settings → Environment Variables*, add all three for Production and Preview, then redeploy. Never put the Supabase `service_role` / secret key or the Clerk secret key in the app.

If the welcome screen has no "Sign in or create an account" button, the app can't see these settings.

### Lesson audio

Upload files to the `lesson-audio` bucket from Supabase *Storage*, as `<instrument>/<lesson-id>/<name>.mp3`. In code, `lessonAudioUrl('ukulele/smooth-changes-c-am/demo.mp3')` gives the URL.

## The sign-in flow

1. **Signing in or up.** On the welcome screen, tap *Sign in or create an account*, or later use *Sign in* in the sidebar, the avatar menu on phones, or Profile. Continue with Google, or type an email and password. Learners who'd rather not use a password pick *Use another method → Email code* and type the 6-digit code Clerk emails them. New learners tap *Sign up* (`/account?mode=signup`) and confirm their email with a code. *Forgot password?* on the sign-in screen emails a code to set a new one.
2. **Your name:** onboarding asks "What should Pip call you?" If you leave it blank and signed in with Google, your first name from Google fills in. Change it any time on the Account screen or *Profile → Settings → Name*. The sidebar and Profile show your name; your email only appears on the Account screen.
3. **Staying signed in:** Clerk keeps the session and refreshes it. Offline, the app opens on the device copy of whoever was signed in last and syncs when the connection is back.
4. **Another device:** open Encore there and sign in the same way. Your progress downloads and from then on syncs both ways.
5. **Signing out:** from the sidebar corner, the phone avatar menu, Profile or the Account screen. Last changes are sent first, then this device's copy of your progress is removed and the app goes back to the welcome screen.
6. **Without signing in:** "Continue without an account" keeps everything on the device. Signing in later brings that progress into the account.

## Tests

`npm run test:db` applies the migrations to a scratch database on plain Postgres, with small stand-ins for Supabase's `auth` and `storage` schemas (including `auth.jwt()`, which carries Clerk's token claims). It then checks first sign-in, row-level security between learners, merging and account deletion. It needs `psql` and a Postgres you can create databases on, set with the usual `PGHOST`, `PGUSER` and `PGPASSWORD`. CI runs it on every pull request.
