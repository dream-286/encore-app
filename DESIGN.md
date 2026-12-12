# Encore design system: Stage lights

> Every practice session is a small gig.

This is the design system that Encore's web app ([dream-286/Encore](https://github.com/dream-286/Encore)) and Android app ([dream-286/encore-app](https://github.com/dream-286/encore-app)) share. It describes what the code does today. The code is the source of truth: if this file and the code disagree, fix whichever one is wrong in the same pull request.

| | Web (`Encore`) | App (`encore-app`) |
| --- | --- | --- |
| Tokens | `src/styles.css` (`@theme`, Tailwind v4) | `src/theme.ts` |
| Shared components | `.btn`, `.chip`, `.tag`, `.card`, `.avatar` in `src/styles.css` | `src/components/ui.tsx` |
| Motion | keyframes and utilities in `src/styles.css`, `src/components/Motion.tsx` | `src/components/Motion.tsx`, Reanimated in screens |
| Pip | `src/components/Pip.tsx` | `src/components/Pip.tsx` |
| Icons | `src/components/Icon.tsx` | `src/components/Icon.tsx` |
| Haptics | `src/lib/haptics.ts` (`data-note`) | `src/lib/haptics.ts` (`noteHaptic`) |

The original design reference is the Stage lights mock-up in the project files (`little-uke-club/stage-lights/encore-stage-lights.html`).

## Principles

1. **One dark stage.** Encore is dark only. Colour is light falling on that stage, so it is used sparingly and always means something.
2. **Colour has a job.** Pink is "now and go", amber is "done and correct", cyan is "goals and try again". Nothing is ever red, and a wrong answer never looks like an error.
3. **Big, loud titles; calm reading text.** Anton shouts the headline, Space Grotesk does the teaching.
4. **Feel the note before you hear it.** Anything that plays a sound reacts on touch-down, with a buzz and a pressed look.
5. **Motion is on the way to something.** Things rise into place, numbers count up, bars fill, the current thing breathes. With reduce motion on, everything just sits in its final state.
6. **Pip is a guest, not a narrator.** Small, at key moments, at most once per screen.

## Colour

All tokens are named for what they mean, and the names match across both platforms (`ink-2` on the web is `ink2` in the app).

### Surfaces and text

| Token | Value | Use |
| --- | --- | --- |
| `stage` | `#0B0910` | Page background, tab bar, text on filled buttons, splash and app icon background |
| `card` | `#17121D` | Card background (app). The web card is translucent instead, see Cards |
| `ink` | `#F4EEE6` | Main text and icons, Pip's outline |
| `ink-2` | `#A79FB1` | Secondary text, inactive tab |
| `line` | `rgba(255,255,255,0.11)` | Card borders, dividers, unselected options |
| `line-strong` | `rgba(255,255,255,0.20)` | Outline buttons, hairline dividers, empty checkboxes |
| `raised` (app) | `rgba(255,255,255,0.03)` | Option and chip fill at rest |

### Lights

| Token | Value | Tint | Meaning |
| --- | --- | --- | --- |
| `spot` | `#FF3D7F` | `spot-tint` `rgba(255,61,127,0.15)` | Now and go: primary buttons, active tab, the current lesson, selected chips, focus ring, avatar |
| `spot-soft` | `#FF6B9C` | | Text on a spot tint (tags) |
| `amber` | `#FFB13D` | `amber-tint` `rgba(255,177,61,0.11)` | Done and correct: right answers, ticked checkboxes, section labels, the pressed look of a note |
| `gel` | `#4CC9F0` | `gel-tint` `rgba(76,201,240,0.13)` | Goals, tips and try again: wrong answers, hints |
| `gel-soft` | `#7FDBF7` | | Text on a gel tint (tags) |

Tinted cards and callouts pair the tint with a border of the same light at 30% (`rgba(255,61,127,0.3)`, `rgba(255,177,61,0.3)`, `rgba(76,201,240,0.3)`).

### Answer states

| State | Border | Fill | Icon |
| --- | --- | --- | --- |
| Rest | `line` | `raised` | none |
| Picked | `ink` | `rgba(255,255,255,0.06)` | none |
| Right | `amber` | `amber-tint` | `check` in amber |
| Wrong | `gel` | `gel-tint` | `close` in gel |

### Finger colours

Used on every chord diagram, fretboard and keyboard, for ukulele, guitar and piano alike. Fretted instruments count 1 index to 4 little; piano counts 1 thumb to 5 little.

| Finger | Colour |
| --- | --- |
| 1 | `#4CC9F0` (gel) |
| 2 | `#FF3D7F` (spot) |
| 3 | `#FFB13D` (amber) |
| 4 | `#7BE0A0` (green) |
| 5 | `#B79CFF` (violet) |

Web: `--color-finger-1` … `--color-finger-5`. App: `fingerColor[1]` … `fingerColor[5]` (index 0 is "none").

### Pip

| Token | Value | Use |
| --- | --- | --- |
| `pip` | `#F4DDB0` | Pip's head |
| `pip-ink` | `#2A2320` | Pip's face |

Pip's cheeks are `#E3A99A` at 80%, and the cheer mouth is filled `#C58B7A`.

### Atmosphere (web)

The web page has two soft radial glows fixed behind everything (pink from the top right at `#ff3d7f30`, amber from the bottom left at `#ffb13d22`), plus two blurred "stage lights" (`body::before` and `::after`) that drift slowly with `enc-beam` over 22s and 28s. Glows: `--shadow-glow` `0 0 32px #ff3d7f66`, `--shadow-glow-strong` `0 0 44px #ff3d7f99`, `--shadow-glow-amber` `0 0 28px #ffb13d44`.

The launch intro's level meter runs amber at the edges through `#FF8A5C` and `#FF6B6B` to spot at the peak.

## Typography

Two Google fonts, loaded from Google Fonts on the web and `@expo-google-fonts` in the app.

- **Anton** (display): titles, numbers, the wordmark, avatar initials. `h1` is uppercase. Chord names keep their case.
- **Space Grotesk** 400, 500, 600 and 700 (reading): body text, buttons in the app, chips, labels, tabs.

### App type scale (`T` in `ui.tsx`)

| Variant | Font | Size / line height | Colour | Notes |
| --- | --- | --- | --- | --- |
| `h1` | Anton | 40 / 44 | ink | Uppercase. Screen titles |
| `h2` | Anton | 30 / 34 | ink | Uppercase |
| `h3` | Anton | 21 / 26 | ink | Uppercase. Pushed screen titles |
| `display` | Anton | 30 / 34 | ink | Keeps case (chord names) |
| `num` | Anton | 32 / 38 | ink | Stats and counters |
| `label` | Space Grotesk 600 | 12, tracking 1.4 | amber | Uppercase section label |
| `lead` | Space Grotesk 400 | 18 / 27 | ink-2 | Intro paragraph |
| `body` | Space Grotesk 400 | 16 / 24 | ink | Default |
| `muted` | Space Grotesk 400 | 15 / 22 | ink-2 | Subtitles |
| `small` | Space Grotesk 400 | 13 / 18 | ink-2 | Footnotes, "Up next" |

Tab labels are Space Grotesk 500 at 11. Lesson text supports `**bold**` only (`Rich`), drawn in Space Grotesk 700 in `ink`, for the words that matter.

### Web type scale

| Element | Style |
| --- | --- |
| `body` | Space Grotesk 16 / 1.6 |
| `h1` | Anton, uppercase, `clamp(44px, 6vw, 76px)`, line height 0.95, tracking 0.005em, balanced |
| `h2` | Anton, `clamp(24px, 2.6vw, 30px)`, line height 1.06 |
| `h3` | The small amber label: 600, 13px, tracking 0.18em, uppercase |
| `.label` | 600, 11.5px, tracking 0.16em, uppercase, amber |
| `.num` | Anton, tabular numbers |

## Spacing, layout and radii

- **Gutter:** 18 on both platforms (`space.gutter`, `px-[18px]`). Desktop web widens to `clamp(18px, 4vw, 56px)` with a max content width of 1180px.
- **Rhythm:** the app mostly uses 4, 6, 8, 10, 12, 14, 18, 20 and 28. Gaps inside a group are 8 to 12; space between sections is 18 to 30 (`marginTop: 20` is the most common).
- **Card padding:** 20.
- **Screens (app):** `Screen` scrolls on `stage`, with the safe-area inset plus 12 on top and 40 at the bottom.
- **Breakpoints (web):** `md` 900px (sidebar of 240px replaces the bottom tab bar), `lg` 1100px.
- **Touch targets:** at least 42 (small buttons and chips), 44 for icon buttons, 52 for main buttons.

| Radius | Value | Use |
| --- | --- | --- |
| `card` | 20 | Cards |
| `opt` | 14 in the app, 18 on the web | Answer options |
| callouts | 16 | Tip boxes in lessons |
| checkbox | 6 | `CheckBox` |
| `pill` | 999 | Buttons, chips, tags, avatar |

## Components

### Button

Pill shaped, 52 tall (42 when `small`), 22 side padding in the app and 28 on the web.

| Kind | Look |
| --- | --- |
| `primary` | Spot fill, stage text. The one main action on a screen |
| `glow` | Primary plus a pink glow. Web: it breathes (`enc-breathe` 2.8s). Used for "Next lesson" and the current lesson |
| `outline` | Transparent with a 1.5 `line-strong` border, ink text |
| `quiet` | App: faint white fill. Web: transparent, underlined text |

All buttons shrink to 97% while pressed. Disabled buttons drop to 40% opacity. On the web the primary button is set in Anton, uppercase, 18px with 0.05em tracking, and a light sheen crosses it on hover; in the app it is Space Grotesk 600 at 16. Icons sit 8 before the label at 18.

### Card

Radius 20, 1px border, padding 20. App: solid `card` with a `line` border. Web: translucent white at 3% with a 9% border and a 6px backdrop blur. Optional `tint` of `spot`, `amber` or `gel`. Cards that open something use `.lift` on the web: they rise 3px with a pink border and shadow on hover, and press to 98%.

### Chip

Pill, 42 tall in the app and 44 on the web, Space Grotesk 500 at 15. Selected in the app: spot border on a spot tint. Selected on the web (`aria-pressed`): solid spot with stage text and a soft glow. Chips press to 96%.

### Tag

Small pill, 10 side padding, Space Grotesk 600 at 12 (11 and uppercase on the web). Tones: spot (`spot-tint` and `spot-soft`), amber, gel (`gel-tint` and `gel-soft`).

### Other pieces

- **Header:** `h1` title with an optional `muted` line above it, and the avatar on the right.
- **Avatar:** 40 round, Anton initial. App: spot border on a spot tint. Web: a spot radial gradient with stage text.
- **BackHeader:** a 44 round back button with a faint fill, then an `h3`.
- **CheckBox:** 24 square, radius 6. Ticked is solid amber with a stage tick.
- **Divider:** hairline in `line-strong`.
- **Tab bar (app):** Today, Path, Chords, Songs, Studio on `stage`, active in spot, inactive in `ink-2`, icons at 22. The web uses the same five on phones and a sidebar on desktop.
- **Focus (web):** 2px spot outline, 3px offset, radius 8.

### Icons

Line icons on a 24px grid, stroke 1.6 (2.2 for the checkbox tick), round caps and joins, drawn in `ink` unless they carry meaning. The set lives in `ICONS` in `Icon.tsx`: today, path, theory, reference, songs, studio, journal, check, play, stop, ear, tuner, metronome, user, flame, star, chevron, back, close, signin, signout, cloud, clock, moon, note, plus, trash. Add new icons there in the same style instead of pulling in an icon library.

### Music drawings

Chord diagrams, the fretboard, the keyboard, note strips and pattern strips are drawn with SVG (`react-native-svg` in the app) and share the finger colours above. A tapped note lights up in amber, see Haptics.

## Motion

Short, springy, and always heading somewhere. The app uses Reanimated; the web uses CSS keyframes prefixed `enc-`.

### Easing

| Name | Curve | Use |
| --- | --- | --- |
| `ease-out` | `cubic-bezier(0.23, 1, 0.32, 1)` | Default for entrances and hovers (app: `Easing.out(Easing.cubic)`) |
| `ease-spring` | `cubic-bezier(0.34, 1.56, 0.64, 1)` | Pops and bars filling up (app: `Easing.out(Easing.back(1.6))` or `withSpring`) |
| `ease-drawer` | `cubic-bezier(0.32, 0.72, 0, 1)` | Sheets and drawers |

### Patterns

| Pattern | Web | App |
| --- | --- | --- |
| Rise into place | `.rise` / `.stagger`: 14px up, 0.5 to 0.55s, 55 to 70ms stagger | `FadeInDown`, 240 to 400ms, 40 to 80ms stagger |
| Page title | `enc-title` wipes `main h1` up into the light, 0.7s | |
| Onboarding steps | | `FadeInRight` / `FadeInLeft`, 280ms, by direction |
| Count up | `CountUp` in `Motion.tsx` | `CountUp`, 700ms ease-out cubic, staggered 0.1s per stat |
| Progress fill | `.fill-x` 0.9s, `.fill-y` 0.6s spring, after a short delay | `withSpring` (damping 16, stiffness 120) |
| You are here | `.ring-now`: a pink ring leaves the dot every 1.8s | |
| Streak flame | `.flicker`, 1.6s loop | |
| Wrong answer | `.shake` 0.4s | Shake −6, 6, −4, 0 at 60ms each |
| Right answer | | Scale to 1.03, settle at 1.02 |
| Press | Scale 0.95 to 0.98 | Scale 0.97 or opacity 0.7 to 0.8 |
| Lesson complete | Confetti burst 1.3s | Pip zooms in with a spring (damping 9), 46 confetti pieces in spot, amber, gel, green and violet over 1.6 to 2.5s, stats fade in at 350ms, buttons at 600ms |
| Sign-in toast | | `FadeInDown` / `FadeOutDown`, 300ms |
| Streak and goal celebration | | Full-screen pop-up (`components/celebration`) on the first practice of the day and when today's goal is reached. A pink spotlight flickers on, Pip springs in (damping 9) over turning amber rays, and at 1.05s the streak number rolls digit by digit from yesterday's count to today's with a heavy haptic, a punch to 114%, two rings of light and a burst of sparks. Today's dot then pops on the week strip with a success haptic, and the copy and buttons rise in. Goal only: an amber ring fills around Pip while the minutes count up. Held while Lesson complete is on screen, shown when the learner moves on |

### Launch intro (app)

`LaunchIntro.tsx` starts as an exact copy of the native splash (Pip, 120 wide, centred on `stage`) so the hand-off can't be seen. Pip hops, a spotlight warms up, the ENCORE wordmark rises letter by letter (360ms each, back easing), and a symmetric level meter fills. It holds until the app is ready (at most 6s), then fades out over 320ms. Tap to skip. With reduce motion on, it only fades.

### Reduce motion

Both platforms honour the system setting. The web switches off every animation and transition under `prefers-reduced-motion` and hides confetti; nothing may be hidden by an animation that doesn't bring it back. The app checks `useReducedMotion()`: Pip stays still, confetti is skipped, counters show their final value, and the intro only fades.

## Haptics and touch feedback

Anything that plays a note (chord cards, fretboard and keyboard keys, note strips, the tuner's reference notes, buttons marked `note`) gives feedback the moment a finger lands, so the press is felt before the sound starts.

- **App:** `noteHaptic()` on `onPressIn`, never `onPress`. One light impact (`ImpactFeedbackStyle.Light`). Filled buttons that don't play a note give a light impact on press.
- **Celebrations (app):** `cheerHaptic()`: a light tap as the pop-up opens, a heavy impact as the streak rolls over, and a success notification as today lights up. Follows the haptics setting.
- **Lesson answers (app):** a success notification for right, a warning notification for wrong, and a success notification when the lesson completes.
- **Web:** mark the element `data-note`. One document listener vibrates for 10ms where the browser can (Android Chrome, Firefox) and sets `data-pressed`, which scales it to 95% and lights it amber (border and tint on elements, a brighter amber glow on SVG groups). On iOS Safari and desktop, the pressed look is the feedback.
- **Setting:** on by default. Learners can switch it off in Profile, Settings, "Vibrate on note taps". The choice is stored per device under `encore.haptics`.

## Pip

Pip is Encore's mascot: a half note with a quiet face. The note head is a tilted cream oval (`pip`) with an `ink` outline, blush cheeks, and a stem rising on the right, drawn on a 100 × 120 viewBox with a faint shadow underneath. The same drawing is used on both platforms.

### Moods

| Mood | Face | Use |
| --- | --- | --- |
| `hello` (default) | Dot eyes, small smile | Welcome, lesson intros, the start of the path |
| `cheer` | Happy closed eyes, open mouth, and a flag on the stem (it becomes an eighth note) | Lesson complete, finishing onboarding, path complete |
| `calm` | Closed, relaxed eyes, flat mouth | Empty states, the journal, account and sign-in |
| `think` | Dot eyes, flat mouth | Loading or a lesson that can't be found |

### Behaviour

- **Idle:** a slow float (4px over 1.8s each way in the app; 5px with a slight tilt over 3.6s on the web). On the web the eyes also blink every 4.2s.
- **Cheer:** bops a few times (four times in the app, three on the web), then rests. On the web, hovering Pip bops it once.
- **Still:** pass `still` to stop all movement. Reduce motion does the same.
- **Accessibility:** decorative by default and hidden from screen readers. On the web, pass `title` to make it an image with a label.

### Rules

Pip appears only at key moments: onboarding, a lesson intro, milestones, empty states and celebrations. Keep it small (56 to 80 in the app, 110 for the lesson-complete moment, 124 for the streak celebration) and never more than one Pip on a screen. Pip doesn't talk in speech bubbles; the copy around it does the talking.

## Dark theme

Encore has one theme, and it is dark. `app.json` sets `userInterfaceStyle: "dark"`, and the splash, the adaptive icon and the native background are all `#0B0910`. The web has no light mode either. Don't add `prefers-color-scheme` branches; if a light theme is ever wanted, it should be designed as a new set of the same meaning-named tokens, not by inverting these.

## Voice and copy

Encore talks like a friendly teacher who plays too: plain, warm and brief.

- **Second person, present tense, short sentences.** "Have your ukulele nearby, tuned G-C-E-A."
- **Concrete over clever.** Name the finger, the string and the fret: "One finger: your **ring finger** on the A string, 3rd fret."
- **Bold only the words that matter**, at most once or twice per step.
- **Encouraging, never shaming.** Feedback is "Correct", "Not quite", "Nice ear" and "Close", followed by a one-line explanation. Missed days are framed kindly: "If you miss a day, a rest day keeps your streak alive."
- **Sentence case everywhere** except `h1` titles, which are uppercase in Anton. Buttons are short verbs: "Begin", "Check", "I played it", "Next lesson", "Back to today", "Start lesson".
- **Celebrate the work, not the score.** "Nice work. “First chords: C and Am” is done."
- **Honest about what's happening.** "Encore listens through the microphone only while the tuner is open, to hear which note you're playing. Nothing is recorded."
- **Spelling:** British for the verb (practise, practised) and in code (colour); "practice" as the noun.
- **No exclamation marks and no emoji in the interface.** Warmth comes from the words and from Pip.

## Accessibility

- Text colours on `stage`: `ink` for reading, `ink-2` for secondary text only. Don't set body text in `spot`, `amber` or `gel`; keep them for labels, icons, borders and states.
- Meaning never relies on colour alone: right and wrong answers also show a tick or a cross.
- Buttons, chips and back buttons declare `accessibilityRole="button"` with state (`disabled`, `selected`); icon-only buttons carry an `accessibilityLabel`.
- Touch targets are at least 42, and 44 for icon-only buttons.
- Respect reduce motion, see Motion.

## Changing the system

1. Change the token in both `Encore/src/styles.css` and `encore-app/src/theme.ts`, under the same meaning-based name.
2. Prefer adding a meaning (a new token) over reusing a colour for a new job.
3. Update this file in both repositories in the same change.

### Known differences between web and app

These are the places where the two platforms currently disagree. Either align them or keep them on purpose, and update this list.

- Answer option radius: 14 in the app, 18 on the web.
- Primary button label: Space Grotesk 600 at 16 in the app, Anton uppercase 18 on the web.
- Selected chip: spot tint in the app, solid spot on the web.
- Cards: solid `card` in the app, translucent with a blur on the web.
- The web's background glows, drifting stage lights, title wipe, `ring-now`, `flicker` and Pip blink have no app equivalent yet.
