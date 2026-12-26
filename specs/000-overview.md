# 000 — Product Overview & Stack

**Status:** draft

## Vision

A fast workout logger for **a family training together**. The core scenario:
a parent works out alongside their kids and logs everyone's sets in the same
session — their own weight/reps/series, then each child's, exercise by
exercise, without friction. Everything else (personal bests, history,
progress charts, comparing family members) exists to make that logging
worth doing.

A feature that doesn't help a small household log quickly or see its own
progress is out of scope until it does. Features aimed at gyms, trainers or
large rosters are out of scope.

## Why this spec exists — a rewrite, not a new product

Top Weight v1.0 exists today as a native iOS app (Swift 6, SwiftUI,
SwiftData, optional Supabase cloud sync). This spec moves it to the same
stack and process as the author's sibling projects, `da2` and `cheap`:

| | Today (Swift) | After this rewrite |
|---|---|---|
| UI | SwiftUI | **Expo (React Native) + TypeScript** |
| Platforms | iOS only | **iOS + web + Android** from one codebase |
| State | SwiftData `@Query` | **Zustand** stores over repositories |
| Data | SwiftData on device; optional Supabase sync | **Firebase**: Auth + Firestore (offline cache) + Storage |
| Accounts | Optional (local-first) | **Required sign-in** (decided 2026-12-26) |
| Charts | Swift Charts | `react-native-svg` (same as `cheap`'s dashboard) |
| Builds | Xcode / XcodeGen | **EAS Build/Submit/Update**; Firebase Hosting for web |
| Tests | none | Jest + RNTL unit/component, Firestore rules on the emulator |
| Process | ad hoc | **Spec-first + test-first** (see `specs/README.md`) |

**What carries over unchanged:** the product, its feature set (specs
003–007 port it feature for feature), the four exercise types and their
"best" definitions, and the family-first UX priorities in the root
`CLAUDE.md`.

**What's retired:** the Swift/XcodeGen project (`TopWeight/`,
`project.yml`, `TopWeight.xcodeproj`, `ExportOptions.plist`) and the
Supabase backend (`supabase/`). Existing Supabase data is carried over
by spec 008 before the Supabase project is shut down. The Swift sources
are deleted in the scaffold PR (decided 2026-12-26: replace in this repo
rather than run both side by side); git history keeps them.

## Target users

One **account** per household (typically the parent who holds the phone),
owning several **profiles** — the people whose workouts get logged
(themselves, their kids, a partner). Profiles are not accounts: kids don't
sign in. This is the same model as today's app, where a "User" is a
profile on the device.

Two adults each with their own account sharing one household's profiles
(as `da2` links two parents) is out of v1 scope — see below.

## Platform strategy

- **Priority order: iOS → web → Android**, matching `da2`.
  - iOS ships via TestFlight first, then the App Store (spec 009).
  - Web on Firebase Hosting (spec 010) — useful for looking at history
    and charts on a bigger screen. Logging stays phone-first.
  - Android builds from the same codebase but has no launch slot in v1.
- Framework: Expo (React Native) + TypeScript, `react-native-web` for web.
  Native modules (`@react-native-firebase/*`, Google Sign-In) mean the app
  needs a custom dev client, not Expo Go — same as `da2`/`cheap`.

## Backend stack (decision)

**Firebase** — Auth, Firestore, Storage. No custom API server.

Rationale:
- Same stack as `da2` and `cheap`: one set of tooling, emulator-based rules
  tests, EAS pipeline and version choices to copy instead of invent.
- Firestore's offline persistence covers the "log at the gym with bad
  signal" case that today's local-first SwiftData design handled: writes
  are queued locally and synced when back online. This replaces the
  hand-written outbox / last-write-wins sync in `SyncService.swift`.
- Profile photos need file storage → Firebase Storage. Today they live only
  on the device and were never synced.

Trade-off accepted: offline-first is weaker than today's. The app works
offline once signed in and once data has loaded, but **first sign-in needs
a connection**. Acceptable for a family app.

## v1 scope

| In | Out (later) |
|----|-------------|
| Sign-in: Google + email/password, account deletion (spec 001) | Sharing a household between two adult accounts |
| Family profiles with photo or preset avatar (spec 003) | Apple Watch / wearables, HealthKit |
| Exercises with four types: strength, distance, reps-only, timed (spec 003) | Workout templates / routines, rest timers |
| Fast record flow that remembers the last profile + exercise (spec 004) | Units other than kg / km (lbs, miles) |
| History by day with edit and delete (spec 005) | Social sharing, leaderboards outside the household |
| Personal bests per profile (spec 006) | Push notifications |
| Evolution chart per profile + exercise, and a Compare chart (spec 007) | Localization (English only in v1) |
| One-time import of existing Supabase data (spec 008) | Importing photos (never synced; see spec 008) |
| iOS (TestFlight → App Store), web (specs 009, 010) | Android store release |
| CI, lint, format (spec 011) | |

## Cross-cutting constraints

- **Speed of switching people is the product.** Any screen that touches
  logging must keep switching profiles a one-tap action and must not make
  the user re-enter shared context (exercise, date) when they switch.
- **Units:** weight in kg (0.5 kg steps), distance in km (0.1 km steps),
  time in seconds. No unit setting in v1.
- **One metric definition.** The per-type "score" of a workout (used for
  personal bests *and* chart values) lives in exactly one pure function
  (spec 006). Today's app duplicates it in `PersonalBest.recompute` and
  `Exercise.chartMetricValue`; the rewrite must not.
- **Privacy:** an account's data is readable and writable only by that
  account (Firestore + Storage rules, tested on the emulator). Kids' data
  is never shared outside the account.
- **Haptics:** selection changes, stepper taps and saves give haptic
  feedback on native (`expo-haptics`), as today. No-op on web.
- **Visual system:** screens are built from the design-system primitives
  and tokens of spec 002 — no raw colors, spacing or type values in screen
  code.
- **Testing:** same TDD discipline as `da2`/`cheap` — a failing test first;
  every change ships with a regression test (root `CLAUDE.md`).
- **Language:** English for v1.

## Open questions (decide on this spec before approving)

1. **Bundle identifier.** Keep `com.topweight.app` so the Expo build ships
   as the next version of the existing App Store Connect record
   (recommended), or move to `com.lalanne.topweight` to match the siblings'
   `com.lalanne.*` scheme, which means a new App Store record.
2. **Android** — confirm it has no launch slot in v1 (recommended, as in
   `da2`).
