# 001 — Authentication

**Status:** implemented (2026-12-26)
**Depends on:** 000

## User stories

- As a parent, I sign in once on my phone and everything my family has
  logged is there, on this phone, a new phone or the web.
- As a parent, I can sign in with Google, Apple, or email + password.
- As a parent, I can sign out and delete my account and all its data from
  inside the app.

## Requirements

- **Sign-in is required** before any other screen (decided 2026-12-26 —
  same as `da2`/`cheap`, replacing today's "no account needed"). Signed out,
  the app shows only `SignInScreen`.
- Providers: **Google**, **Sign in with Apple** and **email/password** via Firebase Auth, with
  native and web implementations behind one interface
  (`src/auth/providers/*.native.ts` / `*.web.ts`), copied from `cheap`'s
  `src/auth` layout.
- Email/password: register, sign in, "forgot password" (Firebase reset
  email). Error codes are mapped to plain-language messages
  (`mapAuthError`, as in `cheap`).
- On first sign-in, create `users/{uid}` with `createdAt`. Data for the
  account lives under it (spec 003).
- Session persists across app restarts. An auth-state listener drives a
  Zustand `authStore` (`initializing | signedOut | signedIn`).
- **Account deletion** (App Store Guideline 5.1.1(v)): in-app, behind a
  confirmation dialog. Deletes every document under `users/{uid}`, the
  account's files in Storage, then the Auth user. Recent sign-in is required
  by Firebase; if it is stale, the user is asked to sign in again first.
  To avoid deleting the data and then failing on the Auth user, the app
  checks the last sign-in time **before** deleting anything. If it's more
  than 5 minutes old, nothing is deleted, the user is signed out, and the
  screen asks them to sign in again and repeat. Firebase's own
  `auth/requires-recent-login` is handled the same way as a fallback.
- **Sign out** from an Account screen reached from the profile header
  (replaces today's `AccountSheet`). Until spec 004 builds that header, an
  account button sits in the Record tab's title row.

- **No email verification** (decided 2026-12-26, keeping today's product
  decision): email/password accounts can use the app right after
  registering. Rules check `request.auth.uid` only, not `email_verified`
  (unlike `cheap`).
- **Sign in with Apple** (decided 2026-12-26, built in this spec): App Store
  Guideline 4.8 requires it once Google sign-in is offered, and Top Weight
  targets the public App Store, not only Internal TestFlight. Native via
  `expo-apple-authentication` (iOS only; the button is hidden on Android),
  web via Firebase's `OAuthProvider('apple.com')` with the redirect flow (spec 010). Apple's private
  relay emails are accepted as-is.

## Data model

```
users/{uid}
  createdAt: timestamp
  email: string | null
```

## Acceptance criteria

1. **Given** a signed-out user, **when** the app opens, **then** only the
   sign-in screen is shown; no profile, exercise or workout data is read.
2. **Given** the sign-in screen, **when** the user completes Google sign-in
   (native and web), **then** they land on the Record tab and `users/{uid}`
   exists.
3. **Given** the sign-in screen, **when** the user registers with email +
   password, **then** the account is created and they are signed in
   with no verification step.
4. **Given** wrong credentials or a weak password, **when** they submit,
   **then** a plain-language error is shown and they stay on the sign-in
   screen.
5. **Given** "Forgot password" with an email, **when** submitted, **then**
   Firebase's reset email is requested and a neutral confirmation is shown
   (the screen doesn't reveal whether the email exists).
6. **Given** a signed-in user who restarts the app, **then** they are still
   signed in without re-entering credentials.
7. **Given** a signed-in user, **when** they sign out, **then** they return
   to the sign-in screen and in-memory stores are cleared.
8. **Given** a signed-in user who confirms "Delete account", **then** all
   documents under `users/{uid}` and all Storage files under
   `users/{uid}/` are deleted and the Auth user is removed; signing in
   again with the same credentials doesn't bring the data back.
9. Firestore and Storage rules deny any read or write under `users/{uidA}`
   from a client authenticated as `uidB` or unauthenticated.
10. **Given** the sign-in screen on iOS or web, **when** the user completes
    Sign in with Apple, **then** they land on the Record tab and
    `users/{uid}` exists. On Android the Apple button isn't shown.
11. **Given** a signed-in user whose last sign-in was more than 5 minutes
    ago, **when** they confirm "Delete account", **then** nothing is
    deleted, they are signed out, and they're told to sign in again and
    retry.

## Out of scope

- Anonymous / guest use (decided 2026-12-26 — sign-in required).
- Multiple adults sharing one household (spec 000).

## Verification plan

| Criterion | Layer | How |
|-----------|-------|-----|
| 1, 6, 7 | Unit + component | `authStore` tests with mocked listener; `App.test.tsx` renders only `SignInScreen` while signed out. |
| 2, 3, 10 | Unit (mocked SDK, exact call shape) | Native and web provider tests, as in `cheap`'s `googleAuthProvider.*.test.ts` / `emailAuthProvider.*.test.ts`, plus `appleAuthProvider.*.test.ts`; `SignInScreen` hides the Apple button on Android. |
| 4 | Unit | `mapAuthError.test.ts` per Firebase error code. |
| 5 | Component | `SignInScreen` test: reset request issued, same message for known and unknown email. |
| 8, 11 | Unit + integration | Store test for delete order (data → files → user) and the stale-sign-in check that deletes nothing; emulator test that no docs or files remain under `users/{uid}`. |
| 9 | Integration (emulator) | `firebase/tests/users.rules.test.ts`, `storage.rules.test.ts`. |

## Verification results (2026-12-26)

| Criterion | Result |
|-----------|--------|
| 1 | ✅ `App.test.tsx`: loading screen while the auth state is unknown, then only `SignInScreen` when signed out. Web build checked in Chromium (iPhone 13 viewport): sign-in screen, no console errors. |
| 2 | ✅ `googleAuthProvider.native.test.ts` (exact `configure` / `credential` / `signInWithCredential` arguments, cancel = silent), `webProviders.test.ts` (redirect flow). Store creates `users/{uid}` on sign-in. |
| 3 | ✅ Email provider tests (native and web, exact arguments), store and `SignInScreen` register tests. No verification email is sent. |
| 4 | ✅ `mapAuthError.test.ts` per code; `SignInScreen` shows the message and stays on screen. |
| 5 | ✅ Store swallows `auth/user-not-found`; screen shows the same confirmation either way; native reset passes explicit action-code settings. |
| 6 | ✅ Store follows the persisted Firebase session through the auth listener (Firebase keeps the session on both SDKs). |
| 7 | ✅ Sign-out hooks run on the signed-in → signed-out transition; `App.test.tsx` signs out from Account and lands on sign-in. |
| 8 | ✅ Store test: data → files → Auth user, in that order. `accountDataCore.test.ts`: every collection, batches ≤ 400 writes, recursive file delete. Emulator test (`firebase/tests/accountData.int.test.ts`): nothing left under `users/{uid}` in Firestore or Storage, another account untouched. With `workouts` temporarily left out of the deleted collections, that test failed; reverted. |
| 9 | ✅ Existing rules tests, unchanged. |
| 10 | ✅ `appleAuthProvider.native.test.ts` (hashed nonce to Apple, raw nonce to Firebase, iOS only), web redirect to `apple.com` with email and name scopes, `AppleSignInButton` uses Apple's button on iOS, `SignInScreen` hides it when unavailable, `appConfig.test.ts` checks the entitlement and plugin. |
| 11 | ✅ Store test: a sign-in older than 5 minutes deletes nothing, signs out and leaves a notice that `SignInScreen` shows; Firebase's `auth/requires-recent-login` is handled the same way. |

Not verified yet, because no Firebase project exists: real sign-in with
Google, Apple and email on an iPhone and on the deployed web app, and the
reset email arriving. That's the first thing to try once the project is
created (README, "Firebase project").
