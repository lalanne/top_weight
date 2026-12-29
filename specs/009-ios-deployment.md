# 009 — iOS Deployment (TestFlight → App Store)

**Status:** implemented (2026-12-27; amended 2026-12-28 to match `cheap`); criteria 1–2 verified 2026-12-29; criteria 3–5 need the Apple and EAS accounts and are checked by hand
**Depends on:** 001 (and 004–007 for a release that replaces the Swift app)

## Decisions

- Managed workflow: **EAS Build + EAS Submit + EAS Update**, no hand-kept
  `ios/` folder. Same `eas.json` shape as `cheap`: `development` (dev
  client) and `preview` (store distribution, `preview` channel) profiles,
  plus `production` for App Store releases.
- Apple Developer team `XS3AAHNCSL` (already used by the Swift app and by
  `cheap`).
- **Bundle identifier: `com.topweight.app`** (spec 000, decided
  2026-12-26). The Expo build is uploaded as a new build of the existing
  App Store Connect app, so `buildNumber` must be higher than the Swift
  app's last build (currently `2`). The Sign in with Apple capability is
  enabled on this App ID (spec 001).
- `GoogleService-Info.plist` is gitignored. Locally it's on disk; on EAS
  it comes from a file environment variable via `app.config.js`, exactly
  as in `cheap`.
- `ios.config.usesNonExemptEncryption: false`.
- **Same pipeline as `cheap` (amended 2026-12-28, author: "TestFlight the
  same as cheap"):** the EAS project lives under the same Expo account,
  `orcla` (`owner` in `app.json`); builds go to **TestFlight Internal
  Testing** first, which needs no Beta App Review; and the app shows a
  version stamp (`v1.1.0 (3)`) on the Account screen, so a phone shows
  which build and version it runs (`cheap`'s `VersionStamp`).
- The `EXPO_PUBLIC_*` values (Firebase web config, Google web client id)
  reach EAS builds and updates through EAS environment variables
  (`eas env:push preview --path .env`), not the gitignored `.env`:
  `cheap`'s build 2 shipped without them and Google sign-in showed
  "not set up".
- The existing privacy policy (`site/privacy-policy.html`) is updated for
  Firebase (Google as processor) replacing Supabase before App Store
  submission.

## Decided while building

- **Build numbers live on EAS** (`appVersionSource: remote`) and
  `preview`/`production` builds auto-increment, so every TestFlight upload
  is higher than the last without a commit. Before the first build, set
  the starting point once with `eas build:version:set` (3, above the
  Swift app's 2), if EAS doesn't take it from `app.json`.
- `eas.json` submit profiles name the Apple team `XS3AAHNCSL` and the
  App Store Connect app id `6791816138` (the existing Top Weight app,
  found on the first `eas submit`).
- **Privacy policy** (both `site/` and `legal/` copies): rewritten for the
  Expo + Firebase app — sign-in required (Google, Apple, email), Firebase
  as Google-run processor, profile photos stored with the account, the
  offline copy, and `Account → Delete account`. Version 1.1. The
  bracketed placeholders (contact email, legal name) and the children's
  section's legal review are still for the author to fill in.
- Config already in place from the scaffold and now tested: bundle id,
  build number above 2, `usesNonExemptEncryption: false`, OTA runtime
  version per app version, Firebase config files from EAS file env vars.

## First release, step by step (author)

1. `eas login`, then `eas init` (links the project and adds
   `extra.eas.projectId` and `updates.url` to the app config — commit it).
2. `eas env:create` file variables `GOOGLE_SERVICE_INFO_PLIST` and
   `GOOGLE_SERVICES_JSON` from the Firebase project (README, Firebase
   setup), and `eas env:push preview --path .env` (and `production`) for
   the `EXPO_PUBLIC_*` values.
3. Fill in the privacy policy placeholders and publish it where the App
   Store listing points.
4. Commit first: EAS builds the last commit, not the working tree
   (`cheap` lost two builds to this). Then
   `eas build --profile preview --platform ios` and
   `eas submit --platform ios --profile preview --latest`. In App Store
   Connect, add yourself to an internal testing group.
5. Test on a real iPhone (criterion 3), push a JS-only change with
   `eas update --channel preview` (criterion 4), then record the build
   ids, device and iOS version under Verification results.

## Two deployment paths

- **OTA (JS-only change):** `npm test && eas update --channel preview --message "…"`
- **New binary (native change, or first build):**
  `eas build --profile preview --platform ios` then
  `eas submit --platform ios --profile preview --latest`

## Acceptance criteria

1. **Given** `eas build --profile preview --platform ios`, **then** the
   build succeeds on EAS with no local Xcode project in the repo.
2. **Given** `eas submit`, **then** the build appears in App Store Connect
   / TestFlight under the chosen bundle id.
3. **Given** the TestFlight build on a real iPhone, **then** sign-in (all
   three providers) and a full record → history → tops → evolution → compare
   pass work.
4. **Given** a JS-only change published with `eas update` to `preview`,
   **then** the installed TestFlight build picks it up on its next launch.
5. **Given** App Store submission, **then** account deletion (spec 001),
   the updated privacy policy URL and Sign in with Apple are in place.
6. **Given** the Account screen, **then** it shows the app version and the
   native build number (`v1.1.0 (3)`; version only on web).

## Verification plan

Criteria 1–5: manual, recorded in this spec's Verification results (build
ids, device model, iOS version), as in `cheap`'s spec 004. Criterion 6:
component tests (`VersionStamp.test.tsx`, `AccountScreen.test.tsx`), then
seen on the device. `appConfig.test.ts` checks the `orcla` owner.

## Verification results

Repo side (2026-12-27): `appConfig.test.ts` checks the bundle id, Sign
in with Apple, build number above 2, encryption flag, runtime version,
EAS file env vars, the three `eas.json` profiles and channels,
auto-increment and the Apple team. `privacyPolicy.test.ts` checks both
policy copies name Firebase/Google (not Supabase), the three sign-in
methods, photos, and the delete path.

| Criterion | Result |
|-----------|--------|
| 1 | ✅ 2026-12-29: `eas build --profile preview --platform ios` succeeded on EAS (project `orcla/top-weight`), after a first attempt failed with `GoogleService-Info.plist` missing (the file variable wasn't in the `preview` environment; each profile now names its environment). |
| 2 | ✅ 2026-12-29: `eas submit` uploaded it to the existing App Store Connect app (`ascAppId` 6791816138, now in `eas.json`), reusing the team's EAS Submit API key. Apple's processing and the TestFlight listing still to be seen. |
| 3–5 | ⏳ Build 5 (1.1.0) installed from TestFlight internal testing but crashed at launch (see below); rebuild with the fix, then check on the iPhone. App Store submission later. |

**Build 5 crashed at launch (2026-12-29), found from the device's crash
log.** dyld stopped the app before any JavaScript ran: `Symbol not found:
…ExpoModulesCore…AnyModule…_classTypes`, referenced from
`ExpoFont.framework`. `@expo/vector-icons` only peer-depends on `expo-font
>=14.0.4`, so npm put SDK 58's `expo-font@58.0.12` at the top of
`node_modules` (Expo's own 57.0.4 was nested under `expo/`), and iOS
autolinking compiled the SDK 58 module against SDK 57's
`expo-modules-core`. Fixed by making `expo-font ~57.0.4` a direct
dependency (as `cheap` has it), installed with npm 10.9.8; autolinking now
resolves 57.0.4. `nativeModuleVersions.test.ts` checks every Expo-bundled
native package in the lockfile against the installed SDK, and failed on
`expo-font` before the fix. Lesson: a native module from a different
Expo SDK passes every JS test and the EAS build, and only fails on the
device — keep `expo install --check` clean and the test green.
| 6 | ✅ `VersionStamp.test.tsx` (`v1.1.0 (3)`, version only without a native build) and `AccountScreen.test.tsx` (the stamp is on the screen; fails with it removed). Seen on a device with criterion 3. |

2026-12-28: the lockfile installs with `npm ci` under npm 10.9.8, the
version EAS's builder uses (`cheap`'s first build failed on a lockfile
written by a newer npm). `expo-constants` was added with that npm.
