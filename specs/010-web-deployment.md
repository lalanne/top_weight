# 010 — Web Deployment (Firebase Hosting)

**Status:** approved (2026-12-26)
**Depends on:** 001

## Decisions

- `npx expo export -p web` → `dist/`, deployed to **Firebase Hosting** on
  the same Firebase project as the app, as in `cheap`/`da2`.
- Firebase web config comes from `EXPO_PUBLIC_FIREBASE_*` environment
  variables, inlined at build time.
- The existing marketing page and privacy policy (`site/`) stay where they
  are hosted today. The app is served at its own Hosting site, named
  during implementation.
- Web sign-in (Google and Apple) uses the **redirect** flow, not a popup
  (amended 2026-12-26 while building spec 001). `cheap` found that in
  Safari a popup sign-in reaches the signed-in screen, but Firestore then
  rejects every request, because Safari partitions the popup's storage. It
  switched to `signInWithRedirect`, Firebase's recommendation for Safari.
  `da2` separately hit `auth/popup-blocked` there.
- Phone-width layout only in v1. A wide-screen layout is a later spec if
  wanted.

## Acceptance criteria

1. **Given** `npx expo export -p web`, **then** the bundle builds with no
   errors.
2. **Given** `firebase deploy --only hosting`, **then** the app loads at
   its Hosting URL and Google + email sign-in work in Chrome and Safari.
3. **Given** a signed-in web session, **then** History, Tops, Evolution and
   Compare show the same data as the phone, and live updates arrive without
   reload.
4. **Given** web, **then** haptics calls are no-ops and nothing throws.

## Verification plan

| Criterion | Layer | How |
|-----------|-------|-----|
| 1 | CI | `web-export` job (spec 011). |
| 2, 3 | Manual | Recorded in Verification results. |
| 4 | Unit | Covered by spec 002 criterion 4. |
