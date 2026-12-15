# Encore for Android (Expo)

The phone app for [Encore](https://github.com/dream-286/Encore): short lessons, real practice on your own instrument, and the theory behind it, with Pip for company. Ukulele, guitar and piano each have their full six-level path (79 lessons), the same as the web app.

It uses the **same Clerk sign-in and the same Supabase database** as the website, so a learner's streak, lessons and badges sync between the web and their phone.

## Stack

| Part | Choice |
| --- | --- |
| App | Expo SDK 58, React Native 0.88, TypeScript |
| Screens | Expo Router (file-based routes in `src/app`) |
| Sign-in | `@clerk/expo`: Google, or email with a password or one-time code |
| Progress | `@supabase/supabase-js` against the web app's database, offline first |
| On-device storage | `expo-sqlite`'s `localStorage`, so the web app's progress code runs unchanged |
| Sound | `expo-audio`: pre-rendered pluck, piano and click samples; live microphone stream for the tuner and listening checks |
| Reminders | `expo-notifications`: local notifications only, no push server |
| Drawing | `react-native-svg` (chord diagrams, piano keys, fretboard, Pip) |
| Motion | Reanimated (Pip, confetti, step transitions), haptics on answers |
| Builds | EAS Build and EAS Submit |

## Run it on your phone

```bash
npm install
cp .env.example .env      # optional: add Clerk + Supabase keys to switch sign-in on
npx expo start
```

**Expo Go (quickest).** Install Expo Go from the Play Store and scan the QR code. Lessons, diagrams, sounds, metronome, songs and progress all work there. Two parts are only reliable in a development build:

- **Google and email sign-in.** The sign-in browser hands back to the app through Encore's own link (`encore://`), which Expo Go doesn't own.
- **The microphone tuner**, on some phones.

**Development build (the real app, with hot reload).** Build it once in the cloud, install the APK, then keep using `npx expo start`:

```bash
npm install -g eas-cli
eas login
eas init                      # links the project to your Expo account (first time only)
eas build --profile development --platform android
npx expo start --dev-client
```

Without the keys in `.env`, the app runs with progress saved on the phone only, like the web app does.

## Home screen widget (Android)

Encore has an Android home screen widget, **Encore streak**: the streak count with Pip under a spotlight. Pip cheers once today's practice is done ("Encore tomorrow!"), looks worried while the streak is waiting on today, and gets more insistent after 8 PM. If yesterday was missed but a rest day can bridge it, the widget says so. Tapping it opens the app.

- Code is in `src/widget/`. `state.ts` decides what the widget says (unit tested), `scene.ts` draws the stage and Pip as SVG, `StreakWidget.tsx` lays it out with [react-native-android-widget](https://github.com/sAleksovski/react-native-android-widget).
- The app saves a small snapshot of the streak whenever progress changes (a lesson, a drill, a sync from the web) and redraws the widget. Android also wakes the widget every 30 minutes so it flips to the next day's mood after midnight.
- The widget needs a **development or store build**. Expo Go can't add widgets; the app runs there as before, with the widget code switched off.

To try it: `eas build --profile development --platform android`, install the APK, open Encore once, then long-press the home screen, choose *Widgets*, find *Encore* and drag *Encore streak* out. It starts at 2×2 and can be stretched to 4×2 for the wide layout. Finish a lesson and the widget turns happy straight away.

## Turning on sign-in and sync

Use the same Clerk and Supabase projects as the website.

1. In `.env`, set `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY`, `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` (the same values as the web app's `VITE_` ones).
2. In the **Clerk dashboard**, open *Native applications* and add the Android app with package name `app.encore.learn`. Under allowed redirect URLs, add `encore://account`. Keep Google and email sign-in switched on as they are for the web.
3. **Supabase** needs no changes: it already trusts Clerk's sign-in (third-party auth) and row-level security keeps each learner to their own rows. The schema and migrations are in `supabase/` for reference (the web repo is the source of truth).
4. For EAS builds, add the same three values as EAS environment variables (`eas env:create`) for the `development`, `preview` and `production` environments, since `.env` isn't uploaded.

## Ship to the Play Store

1. Create a Google Play developer account (one-time $25).
2. `eas build --profile production --platform android` makes a signed `.aab`. EAS creates and keeps the upload key for you.
3. Create the app in the Play Console (package `app.encore.learn`) and upload the first `.aab` by hand once.
4. After that, `eas submit --platform android --latest` sends new builds to the internal testing track. You'll need a Google service account key for this; the [EAS Submit docs](https://docs.expo.dev/submit/android/) walk through it.
5. New personal developer accounts must run a **closed test with at least 12 testers for 14 days** before they can publish to everyone, so start that early.
6. The store listing needs a privacy policy URL and the data safety form. Encore stores the learner's name, email (via Clerk) and practice progress (via Supabase). The microphone is used only while the tuner or a listening check is on, and audio never leaves the phone.

## Commands

```bash
npm start             # Expo dev server
npm test              # unit tests: streaks, badges, sync merging, chord fingerings, every lesson's content
npm run typecheck     # TypeScript
npm run gen:lessons   # after adding a lesson file
npm run gen:sounds    # rebuild the instrument samples in assets/sounds
npm run check:shared -- ../Encore   # shared code still matches the web app
```

## How it relates to the web app

Shared with the web app, copied as-is:

- `src/data`: instruments, chords, curricula, all lesson files, songs, strum patterns, badges, theory topics.
- `src/lib/progress`, `src/lib/music`, `src/lib/sync`: streaks, rest days, badges, daily plan and quests, chord fingering and theory helpers, offline-first sync and merging. Their tests came along too.

Rewritten for phones:

- `src/lib/audio`: the web app synthesises sound with Tone.js. Phones play the same voices from samples rendered by `scripts/gen-sounds.mjs`, and the metronome is a drift-corrected timer.
- `src/components`: every diagram is redrawn with `react-native-svg`. Styling uses the Stage lights tokens in `src/theme.ts` (same colours, Anton and Space Grotesk).
- `src/app`: one file per screen. Tabs are Today, Path, Chords, Songs and Studio. Profile, Journal and Account open from the avatar.

When you add a lesson or chord on the web, copy the JSON into `src/data` here and run `npm run gen:lessons`. The files that must stay identical are listed in `shared-code.json`; the web app's CI fails when they drift.

Not ported yet: the Theory room (note map, intervals, keys) and the custom chord progression builder in the Studio. The Studio has preset progressions instead.

## Project layout

```
src/
  app/              screens (Expo Router)
    (tabs)/           Today, Path, Chords, Songs, Studio
    lesson/[id].tsx   lesson player (focus mode)
    song/[id].tsx     song chart and play-along
    welcome.tsx       onboarding (?step=N edits the plan)
    profile.tsx, journal.tsx, account.tsx
  components/       Pip, icons, UI kit, lesson steps, studio tools
    music/            chord diagrams, piano keys, fretboard, note strip, strum patterns, play-along
  data/             lessons, chords, curricula, songs (shared with web)
  lib/
    audio/            sample playback, metronome pulse, pitch detection
    progress/         streaks, badges, plan, activity log, storage
    sync/             Supabase sync
    account/          Clerk sign-in and sync status
    supabase/         client and table types
  theme.ts          Stage lights colours and fonts
assets/
  sounds/           pluck, piano and metronome samples
  images/           app icon, adaptive icon, splash
supabase/           schema and migrations (reference copy from the web repo)
```
