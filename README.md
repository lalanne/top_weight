# Top Weight

A fast workout logger for **families training together**: pick a person and an exercise, enter the set, save, switch to the next person. Personal bests, history, and progress charts per person, plus a chart comparing the family.

> **Status: being rewritten.** v1.0 shipped as a native iOS app (Swift, SwiftUI, SwiftData, optional Supabase sync). It is being rebuilt with **Expo (React Native) + TypeScript + Firebase** for iOS, web and Android, the same stack as the sibling projects `da2` and `cheap`. Plan and progress: [`specs/README.md`](specs/README.md). The feature list below describes v1.0, which the rewrite ports feature for feature. The Swift sources are in git history (last Swift commit `83dd5eb`).

---

## Features

### Recording

- **Quick record flow:** Choose user and exercise from menus, adjust values with steppers, tap Save. Remembers **last selected user and exercise** across launches (`UserDefaults`).
- **Four exercise types** (set when you create or edit an exercise):
  - **Strength** — weight (kg, 0.5 kg steps), reps, series.
  - **Distance** — distance in km, **indoor vs outdoor**.
  - **Reps only** — reps and series (no weight).
  - **Timed** — seconds per set and series (e.g. hangs, planks).
- **Stepper fields:** Tap the number to type a value; plus/minus with light haptics.
- **Save feedback:** Medium haptic, brief **“Saved!”** overlay; alert if save fails.

### Users

- **Multiple profiles** with name, optional **camera/photo library** picture, or **preset SF Symbol** avatar.
- **User manager sheet:** add, edit, delete; avatars shown in Record, History, Tops, and Evolution.

### Exercises

- **Exercise manager sheet:** add exercises with a **type** (strength / distance / reps only / timed), edit, delete.
- Record screen **adapts inputs** to the selected exercise type.

### History

- **Chronological list** grouped by day (**Today**, **Yesterday**, formatted dates).
- Rows show **avatar**, user, exercise, summary line, and time.
- **Tap a row** or **swipe → Edit** to change a workout; **swipe → Delete** removes it and **recomputes** that user’s personal best for that exercise.

### Tops (personal bests)

- **Per user**, list of exercises with **best performance** derived from all records:
  - Strength: best **training volume** (kg × reps × series) with breakdown and volume line.
  - Distance: longest **km**.
  - Reps only: highest **total reps** (reps × series).
  - Timed: best **total time** (seconds × series).
- Shows **date** of the qualifying record when available.
- **Migration:** opening Tops can **backfill or repair** `PersonalBest` rows from existing `WorkoutRecord` data.

### Evolution

- **Swift Charts** line chart for one **user + exercise** over time.
- Y-axis metric matches exercise type: **volume (kg)**, **km**, **total seconds**, or **total reps**.
- Pickers limited to users/exercises that already have data.

### Experience and UI

- **Haptic feedback** on selection, steppers, and save.
- **Frosted panels** via `.ultraThinMaterial` (and a `glassBackground` helper); Liquid Glass (`.glassEffect()`) remains an easy swap on iOS 26+ where available.
- **Empty states** on History, Tops, and Evolution with clear copy.
- **Accessibility:** labels and hints on key controls.

---

## Stack

| Item | Detail |
|------|--------|
| App | **Expo 57** (React Native 0.86) + **TypeScript**, `react-native-web` for web |
| Backend | **Firebase**: Auth, Firestore (offline cache), Storage |
| State | **Zustand** |
| Tests | Jest + React Native Testing Library; security rules on the Firebase emulator |
| Builds | **EAS Build / Submit / Update** for iOS; Firebase Hosting for web |
| CI | GitHub Actions: typecheck, ESLint, Prettier, web export, unit, rules |

---

## Getting started

Requires Node 22+ (CI uses 26) and, for the rules tests, a JDK 21+.

```bash
npm install
npm test             # unit/component tests
npm run test:rules   # Firestore/Storage rules on the local emulator
npm run web          # run in the browser
```

The app uses native Firebase modules, so on iOS/Android it needs a **custom dev client** (`eas build --profile development`), not Expo Go.

### Firebase project (one-time)

The project is **`top-weight`** (Blaze plan; `.firebaserc` points the CLI at it). Done on 2026-12-29: steps 1–5. Still to do: step 6 (EAS) and step 7 (web hosting). For a new machine, put `GoogleService-Info.plist` and `.env` back in the repo root (both gitignored).

1. Create a Firebase project, enable **Authentication** (Google, Apple, Email/Password), **Firestore** and **Storage**.
2. Add an iOS app with bundle id `com.topweight.app` and save `GoogleService-Info.plist` in the repo root (gitignored). Same for Android (`google-services.json`) when needed.
3. For web, put the web app's config in `.env` as `EXPO_PUBLIC_FIREBASE_API_KEY`, `…_AUTH_DOMAIN`, `…_PROJECT_ID`, `…_STORAGE_BUCKET`, `…_MESSAGING_SENDER_ID`, `…_APP_ID` (gitignored).
4. Sign-in setup (spec 001):
   - **Google:** in `.env`, set `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` to the *Web* OAuth client ID Firebase created when Google sign-in was enabled (Google Cloud console → Credentials). Native Google Sign-In needs it, even on iOS.
   - **Apple:** in the Apple Developer account, turn on *Sign in with Apple* for `com.topweight.app`. For web, also create a Services ID and a key, and enter them in Firebase's Apple provider settings, with `<project>.firebaseapp.com/__/auth/handler` as the return URL.
   - **Password reset** links on native point at `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN`, so set it for native builds too.
5. `firebase deploy --only firestore:rules,storage` after any rules change. New projects need the Blaze plan before Storage can be set up, and Storage must be set up (console → Storage → Get started) before this deploy works.
6. `eas init` to link an EAS project, and register the plist as a file environment variable (`GOOGLE_SERVICE_INFO_PLIST`) for EAS builds.
7. Web app hosting (spec 010): create its own Hosting site, separate from the marketing page, and point the `app` target at it. Then add `<site-id>.web.app` to Firebase Authentication → Settings → Authorized domains:

   ```bash
   firebase hosting:sites:create <site-id>
   ```

   ```bash
   firebase target:apply hosting app <site-id>
   ```

   After that, `npm run deploy:web` builds `dist/` with the `.env` config and deploys it.

### Migrating v1.0 data from Supabase (spec 008)

A one-off developer script; nothing in it ships in the app. Set
`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `FIREBASE_PROJECT_ID` and
`GOOGLE_APPLICATION_CREDENTIALS` (a Firebase Admin service-account key;
never commit it), then:

```bash
npm run migrate:supabase
```

```bash
npm run migrate:supabase -- --apply
```

The first command is a dry run: it prints per-account counts and writes
nothing. The second writes and then verifies, exiting non-zero on any
mismatch. Follow the cut-over order in `specs/008-data-migration.md`.

---

## Repository layout

```
App.tsx, index.ts        # app entry
src/                     # app code (features, components, theme) + __tests__
firebase/tests/          # security rules + integration tests (emulator)
scripts/                 # developer scripts (Supabase migration)
firestore.rules, storage.rules
specs/                   # numbered specs: the source of truth for features
site/, legal/            # marketing page and privacy policy
screenshots/, research/  # App Store screenshots (v1.0), competitor matrix
supabase/                # legacy v1.0 backend, removed after the data migration (spec 008)
```
