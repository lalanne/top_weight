# 008 — One-Time Data Migration (Supabase → Firebase)

**Status:** implemented (2026-12-27); criterion 8 is checked by hand at cut-over
**Depends on:** 001, 003, 004

## Purpose

Carry existing Top Weight data into the new app so no family loses its
history (decided 2026-12-26: there is real data to migrate). After this
runs and has been checked, the Supabase project can be shut down.

## Where today's data lives

1. **Supabase** (`awfvipjqhtjsbvcrmarl`): `profiles`, `exercises`,
   `workout_records`, each with `owner_id` → a Supabase Auth user
   (email/password), soft deletes in `deleted_at`. Only data from devices
   that signed in to the Swift app's cloud account is here.
2. **On-device SwiftData** for anyone who never signed in. This spec does
   **not** read it directly. Instead, before the switch, those users sign in
   once in the current Swift app (Account → register). Its existing
   `performInitialSync` pushes everything to Supabase, and step 1 covers
   it from there. No new Swift code needed.
3. **Profile photos** were never synced (Supabase stores only
   `avatar_symbol`) and **can't be migrated**. Affected profiles keep
   their preset icon or initials, and the user re-adds the photo.

## Requirements

- A one-off Node + TypeScript script, `scripts/migrate-from-supabase.ts`,
  run by the developer (not shipped in the app). It uses the Supabase
  service-role key and Firebase Admin credentials from environment
  variables, never committed.
- **Account matching by email:** for each Supabase Auth user with any live
  data, find the Firebase Auth user with the same email, or create one
  (email, no password). The user then signs in to the new app with Google
  on that address (Firebase links it) or uses "Forgot password" to set one.
  Migrated users are told this in the release notes / an email.
- **Mapping:**

  | Supabase | Firestore (`users/{firebaseUid}/…`) |
  |---|---|
  | `profiles.id`, `name`, `avatar_symbol`, `created_at`, `updated_at` | `profiles/{id}`: `name`, `avatarIcon` via spec 003's SF Symbol → key table (unknown → null), `photoPath: null`, timestamps |
  | `exercises.id`, `name`, `exercise_type`, timestamps | `exercises/{id}`: `name`, `type` (unknown → `strength`), timestamps |
  | `workout_records.*` | `workouts/{id}`: `profileId ← user_id`, `exerciseId`, `date`, and the type's fields. Fields that don't apply to the exercise's type become `null` (today's zero-filled `weight/reps/series`). `createdAt ← updated_at` (Supabase has no created_at here) |

- Rows with `deleted_at` set are skipped. So are workouts whose profile or
  exercise is deleted or missing.
- **Idempotent:** document ids are the Supabase UUIDs and writes are
  `set`, so a second run produces the same result.
- `--dry-run` (the default) prints per-account counts (profiles, exercises,
  workouts, skipped by reason) and writes nothing. `--apply` writes.
- After `--apply`, it re-reads Firestore and checks that the per-account
  counts match the dry run, exiting non-zero on any mismatch.
- **Cut-over order:** (1) announce; users without a cloud account sign in
  once in the Swift app; (2) dry run; (3) apply + verify; (4) ship the
  Expo build; (5) keep Supabase read-only for 30 days, then delete the
  project and the `supabase/` folder.

## Decided while building

- **Layout:** `scripts/migrate-from-supabase.ts` is the CLI (`npm run
  migrate:supabase`, run with `tsx`); the logic is in `scripts/migration/`
  (`fetchSupabaseData`, `planMigration`, `mapSupabaseRow`, `runMigration`).
  Workout fields are nulled by the app's own `toWorkoutFields`.
- **The integration test lives in `firebase/tests/migrate.int.test.ts`**,
  not `scripts/__tests__/`, because the emulator Jest config runs from
  there; the unit tests are in `scripts/__tests__/`.
- **Emails are matched lower-cased.** A Supabase user with data but no
  email is skipped with a warning.
- **The dry run reads** Firebase Auth to say whether each account exists
  or will be created; it writes nothing.
- **A failed batch doesn't stop the run:** the error is printed, the rest
  is written, and the verify step reports the mismatch and exits 1. Since
  writes are idempotent, the fix is to run `--apply` again.
- **Verify checks every planned document id exists** under the account,
  so data the user already created in the new app doesn't count against it.

## Acceptance criteria

1. **Given** a Supabase fixture with two accounts (profiles, exercises of
   all four types, workouts, and some soft-deleted rows), **when** the
   script runs with `--apply` against the Firestore and Auth emulators,
   **then** each account's documents exist under the matching Firebase uid
   with the mapped fields, and no soft-deleted row was written.
2. **Given** a Supabase email that already has a Firebase account, **then**
   data goes under that existing uid and no duplicate user is created.
3. **Given** a strength record stored with `distance = null` and a distance
   record stored with `weight = reps = series = 0`, **then** the migrated
   documents have the non-applicable fields as `null`.
4. **Given** `avatar_symbol = "figure.run"`, **then** `avatarIcon = "run"`.
   An unknown symbol gives `null`.
5. **Given** the script is run twice with `--apply`, **then** document
   counts and contents are unchanged by the second run.
6. **Given** `--dry-run` or no flag, **then** nothing is written to Auth or
   Firestore and counts are printed.
7. **Given** a write fails partway, **then** the verify step reports the
   mismatch and the script exits non-zero.
8. **Given** a migrated account signs in to the new app, **then** Tops
   matches what the Swift app showed for the same data. Checked manually
   on at least one real account before Supabase is shut down.

## Verification plan

| Criterion | Layer | How |
|-----------|-------|-----|
| 1, 2, 5, 6, 7 | Integration (emulators) | `scripts/__tests__/migrate.int.test.ts`: Supabase rows from a fixture (the Supabase client is mocked; it's only read), Firestore + Auth emulators under a `demo-` project id. |
| 3, 4 | Unit | `mapSupabaseRow.test.ts`. |
| 8 | Manual | Side-by-side check, recorded in this spec's Verification results. |

## Who has data (answered 2026-12-28)

Only the author's family. So cut-over step (1) is done by the author
alone: on each family phone with data, open the Swift app and sign in
once (Account → register or sign in) so `performInitialSync` uploads it
to Supabase. No announcement or "tell migrated users" email is needed.
After the migration the author signs in to the new app with Google on
the same email, or uses "Forgot password". Profile photos are re-added
by hand.

## Supabase was empty (2026-12-30)

The production project had 0 accounts, profiles, exercises and workouts:
nobody had signed in to the Swift app's cloud account, and the dry run
found nothing to migrate. The family's data is only in each phone's
on-device store, which [spec 012](012-import-from-previous-version.md)
imports from inside the new app. This script is kept but has nothing to
do. Criterion 8 moves to spec 012's criterion 8.

## Verification results (2026-12-27)

| Criterion | Result |
|-----------|--------|
| 1 | ✅ `migrate.int.test.ts` (Firestore + Auth emulators, firebase-admin): two accounts under their uids, mapped fields and dates, all four types, no soft-deleted row. |
| 2 | ✅ An existing Firebase user with Mom's email gets the data; no second user. |
| 3 | ✅ `mapSupabaseRow.test.ts`: strength keeps weight/reps/series and nulls the rest; distance nulls the zero-filled fields. Also checked in the emulator test. |
| 4 | ✅ `figure.run` → `run`; unknown or missing → `null`. |
| 5 | ✅ A second `--apply` leaves documents and users unchanged. |
| 6 | ✅ The dry run writes no users or documents and prints per-account counts and skips. |
| 7 | ✅ A batch failing partway is printed, the verify step reports `MISMATCH`, and the run returns not ok (exit 1). |
| 8 | ⏳ Manual, against a real account, before Supabase is shut down. |

`planMigration.test.ts` failed when soft-deleted workouts were let
through, then passed again once restored. Who has data is answered above
(only the author's family).
