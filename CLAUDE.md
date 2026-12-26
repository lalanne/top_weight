# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Top Weight is a fitness logger for multiple people: pick a profile and exercise, enter a session, save. Personal bests, history, evolution charts, and a compare-profiles chart.

**Target audience / product focus:** families training together, not general multi-tenant fitness tracking. The core scenario is a parent working out alongside their kids and logging everyone's sets in the same session — e.g. a dad doing a workout with his three children needs to quickly register his own weight/reps/series and then each child's, exercise by exercise, without friction. This is why the app is built around fast profile-switching (Record remembers the last profile/exercise but makes changing profile a one-tap action that keeps the exercise) and per-profile personal bests/history/evolution rather than a single-profile design. Favor UX decisions that keep switching between a small household's worth of profiles fast (few taps, no re-entering shared context like the exercise) over features aimed at gyms, trainers, or large rosters.

## Status: mid-rewrite (Swift → Expo + Firebase)

v1.0 shipped as a native Swift/SwiftUI/SwiftData app with optional Supabase sync. It is being rebuilt on the same stack and process as the author's sibling projects `lalanne/da2` and `lalanne/cheap`. The Swift sources were deleted in the scaffold commit and remain in git history (last Swift commit: `83dd5eb`) — read them there to check how the old app behaved. `supabase/` stays until the data migration (spec 008) has run.

Read `specs/README.md` (index, build order, decisions) and `specs/000-overview.md` first.

## Spec-Driven Development — the core rule

**No feature code without an approved spec.** Specs in `specs/` are the source of truth — edit the spec first when requirements change, and discuss scope on the spec, not in chat or code. Each spec has Given/When/Then acceptance criteria and a Verification plan mapping each criterion to a test. Lifecycle `draft → approved → implemented → verified`, tracked in the `specs/README.md` index (keep it updated). Implement one spec at a time, in the build order in `specs/README.md`.

## Test-first — how every change is made

No implementation code without a test that fails first and covers it — features, bug fixes, cosmetic fixes alike. Use whichever layer actually exercises the change:

1. **Unit / component** (`src/**/__tests__/`) — Jest + `jest-expo` + React Native Testing Library, Firebase mocked. In RNTL 14 `render` is async: `await render(...)`. When a bug lives in how a third-party SDK is called, assert the *exact* call arguments, on both the native and web implementation.
2. **Rules** (`firebase/tests/`) — Firestore/Storage security rules via `@firebase/rules-unit-testing` against the local emulator under the `demo-top-weight` project id, never a real project.
3. **E2E** — not set up. Add it only when a spec's Verification plan genuinely needs it.

When you can show a regression test would have caught the bug (temporarily revert the fix, watch it fail), do it and say so — never leave the revert in.

## Commands

```bash
npm start              # Expo dev server (needs a custom dev client, not Expo Go: native Firebase modules)
npm run web            # web in the browser
npm run typecheck      # tsc --noEmit (tests excluded)
npm test               # Jest unit/component; one file: npm test -- src/__tests__/App.test.tsx
npm run test:rules     # Firestore/Storage rules on the emulator (needs a JDK 21+)
npm run lint           # ESLint, zero warnings allowed
npm run format         # Prettier write; format:check in CI
npx expo export -p web # web bundle into dist/
```

A Husky pre-commit hook runs lint-staged (ESLint fix + Prettier) on staged files.

CI (`.github/workflows/ci.yml`, spec 011): typecheck, lint, format-check and web export in parallel → unit tests with coverage → rules tests on the emulator. No secrets, no real Firebase project.

## Architecture (target — see specs 001–007)

- **Expo (React Native) + TypeScript**, one codebase for iOS, web (`react-native-web`) and Android. Platform-specific code uses `*.native.ts` / `*.web.ts` pairs (tsconfig `moduleSuffixes` resolves `.native` first for type-checking).
- **Firebase**: Auth (Google, Apple, email/password; no email verification), Firestore with offline persistence, Storage for profile photos. Native uses `@react-native-firebase/*`; web uses the `firebase` JS SDK (`src/firebase/firebaseApp.ts`, configured from `EXPO_PUBLIC_FIREBASE_*` env vars and degrading to `null` when they're unset).
- All of an account's data lives under `users/{uid}/` — `profiles`, `exercises`, `workouts`. Rules: owner-only.
- **State:** Zustand stores over repository interfaces (`subscribe/create/update/delete`), with native and web repository implementations, following `cheap`'s `src/<feature>/{store.ts, providers/}` layout.
- **Personal bests are derived, not stored** (spec 006). `workoutScore` in `src/workouts/metrics.ts` is the *only* place a per-exercise-type score is computed; Tops and the charts both use it. Don't reintroduce a cached personal-best collection or a second copy of the metric.
- **Design system** (spec 002): screens use tokens from `src/theme/tokens.ts` and primitives from `src/components/` only — no raw colors or sizes in screen code. Haptics go through `src/haptics.ts` (no-op on web). Selection changes, stepper taps and saves have haptic feedback.
- Native config: `app.json` + `app.config.js`. `GoogleService-Info.plist` / `google-services.json` are gitignored; on EAS they come from file env vars (`GOOGLE_SERVICE_INFO_PLIST`, `GOOGLE_SERVICES_JSON`). Bundle id `com.topweight.app` (the existing App Store record).

## Other folders

- `site/`, `legal/` — marketing page and privacy policy (hand-written HTML, excluded from Prettier).
- `screenshots/`, `research/` — App Store screenshots of the Swift app and a competitor matrix.
- `supabase/` — legacy backend schema, kept until spec 008's cut-over.
- `.claude/agents/app-store-publisher.md` — written for the Swift/Xcode project; needs rewriting for EAS before it's useful again.

## Git

Work on a branch, never commit to `main` directly.
