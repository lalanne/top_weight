# 001 — Authentication

**Status:** draft
**Depends on:** 000

## User stories

- As a parent, I sign in once on my phone and everything my family has
  logged is there, on this phone, a new phone or the web.
- As a parent, I can sign in with Google or with email + password.
- As a parent, I can sign out and delete my account and all its data from
  inside the app.

## Requirements

- **Sign-in is required** before any other screen (decided 2026-12-26 —
  same as `da2`/`cheap`, replacing today's "no account needed"). Signed out,
  the app shows only `SignInScreen`.
- Providers: **Google** and **email/password** via Firebase Auth, with
  native and web implementations behind one interface
  (`src/auth/providers/*.native.ts` / `*.web.ts`), copied from `cheap`'s
  `src/auth` layout.
- Email/password: register, sign in, "forgot password" (Firebase reset
  email). Error codes are mapped to plain-language messages
  (`mapAuthError`, as in `cheap`).
- On first sign-in, create `users/{uid}` with `createdAt`. Data for the
  account lives under it (spec 003).
- Session persists across app restarts. An auth-state listener drives a
  Zustand `authStore` (`signedOut | loading | signedIn`).
- **Account deletion** (App Store Guideline 5.1.1(v)): in-app, behind a
  confirmation dialog. Deletes every document under `users/{uid}`, the
  account's files in Storage, then the Auth user. Recent sign-in is required
  by Firebase; if it is stale, the user is asked to sign in again first.
- **Sign out** from an Account screen reached from the profile header
  (replaces today's `AccountSheet`).

### Amendment slot: Sign in with Apple

App Store Guideline 4.8 requires Sign in with Apple once Google sign-in is
offered, for External TestFlight and App Store builds. Internal TestFlight
is exempt. `cheap` deferred it on that basis. **Open question 2** below.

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
   (subject to open question 1).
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

## Out of scope

- Anonymous / guest use (decided 2026-12-26 — sign-in required).
- Multiple adults sharing one household (spec 000).

## Open questions

1. **Email verification.** `cheap` blocks unverified email accounts, but
   today's Top Weight deliberately turned email confirmation off ("register
   and sign in immediately"). Recommend **keeping it off**: fewer steps for
   a family app, and Google accounts are verified anyway.
2. **Sign in with Apple** — build it in this spec (recommended, since Top
   Weight targets the public App Store, not only Internal TestFlight) or
   defer it to an amendment before External testing, as `cheap` did.

## Verification plan

| Criterion | Layer | How |
|-----------|-------|-----|
| 1, 6, 7 | Unit + component | `authStore` tests with mocked listener; `App.test.tsx` renders only `SignInScreen` while signed out. |
| 2, 3 | Unit (mocked SDK, exact call shape) | Native and web provider tests, as in `cheap`'s `googleAuthProvider.*.test.ts` / `emailAuthProvider.*.test.ts`. |
| 4 | Unit | `mapAuthError.test.ts` per Firebase error code. |
| 5 | Component | `SignInScreen` test: reset request issued, same message for known and unknown email. |
| 8 | Unit + integration | Store test for delete order (data → files → user); emulator test that no docs remain under `users/{uid}`. |
| 9 | Integration (emulator) | `firebase/tests/users.rules.test.ts`, `storage.rules.test.ts`. |
