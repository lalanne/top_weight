# 009 — iOS Deployment (TestFlight → App Store)

**Status:** approved (2026-12-26)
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
