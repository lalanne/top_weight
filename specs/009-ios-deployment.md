# 009 — iOS Deployment (TestFlight → App Store)

**Status:** implemented in the repo (2026-12-27); criteria 1–5 need the Apple and EAS accounts and are checked by hand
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
- The existing privacy policy (`site/privacy-policy.html`) is updated for
  Firebase (Google as processor) replacing Supabase before App Store
  submission.

## Decided while building

- **Build numbers live on EAS** (`appVersionSource: remote`) and
  `preview`/`production` builds auto-increment, so every TestFlight upload
  is higher than the last without a commit. Before the first build, set
  the starting point once with `eas build:version:set` (3, above the
  Swift app's 2), if EAS doesn't take it from `app.json`.
- `eas.json` submit profiles name the Apple team `XS3AAHNCSL`. The App
  Store Connect app id (`ascAppId`) is added on the first `eas submit`.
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
   setup).
3. Fill in the privacy policy placeholders and publish it where the App
   Store listing points.
4. `eas build --profile preview --platform ios`, then
   `eas submit --platform ios --profile preview --latest`.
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

## Verification plan

Manual, recorded in this spec's Verification results (build ids, device
model, iOS version), as in `cheap`'s spec 004.

## Verification results

Repo side (2026-12-27): `appConfig.test.ts` checks the bundle id, Sign
in with Apple, build number above 2, encryption flag, runtime version,
EAS file env vars, the three `eas.json` profiles and channels,
auto-increment and the Apple team. `privacyPolicy.test.ts` checks both
policy copies name Firebase/Google (not Supabase), the three sign-in
methods, photos, and the delete path.

| Criterion | Result |
|-----------|--------|
| 1–5 | ⏳ Need the EAS and Apple accounts and a Firebase project; run the steps above and record the results here. |
