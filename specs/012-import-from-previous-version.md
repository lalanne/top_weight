# 012 — Import from the Previous Version (on-device data)

**Status:** implemented (2026-12-30); criterion 8 is checked by hand on TestFlight build 7
**Depends on:** 001, 003, 004, 009
**Replaces:** the data path of spec 008 for this family

## Why

Spec 008 assumed the family's data had reached Supabase. On 2026-12-30
the production Supabase project had **0 accounts, 0 profiles, 0
workouts**: nobody ever signed in to the Swift app's cloud account. All
history is still in each phone's **on-device SwiftData store**.

The new app ships with the same bundle id (`com.topweight.app`). So
installing it over the Swift app keeps the app's data container, and the
old store is still in it, unread. This spec makes the new app read that
store itself and import it into the signed-in account. Then each family
phone only needs the TestFlight update and one tap. There are no
scripts, keys or Supabase round trips.

## User story

- As the parent, after updating to the new app and signing in, I see on
  the Account screen that this phone has data from the previous version,
  with counts, and one tap imports it into my account. My profiles
  (with their **photos**), exercises and every workout appear in History,
  Tops and the charts as before.

## Where the old data is

- SwiftData's default store: `Library/Application Support/default.store`
  in the app container, a Core Data SQLite file, plus `-wal` and `-shm`
  files beside it. Its tables come from the Swift models at `83dd5eb`
  (`TopWeight/Models/*.swift`):

  | Table | Columns used |
  |---|---|
  | `ZUSER` (profiles) | `Z_PK`, `ZID` (UUID, 16-byte blob), `ZNAME`, `ZPHOTODATA` (JPEG blob, may be null), `ZAVATARSYMBOL` |
  | `ZEXERCISE` | `Z_PK`, `ZID`, `ZNAME`, `ZEXERCISETYPERAWVALUE` (may be missing in old stores → `strength`) |
  | `ZWORKOUTRECORD` | `ZID`, `ZUSER` / `ZEXERCISE` (→ `Z_PK`), `ZDATE` (seconds since 2001‑01‑01), `ZWEIGHT`, `ZREPS`, `ZSERIES`, `ZDISTANCE`, `ZISINDOOR`, `ZSECONDS` |

- The store is **never modified or deleted**. The importer copies the
  three files to the cache directory and opens the copy. If something goes
  wrong, the original is still there for another attempt, or for
  reinstalling the App Store version.

## Requirements

- **Native only** (iOS, and Android for free, where there's never a store).
  Web has no store: the feature is a no-op there (`*.web.ts` returns
  "none found").
- **New dependencies:** `expo-sqlite` and `expo-file-system`, SDK 57
  versions (checked by `nativeModuleVersions.test.ts`). This needs a new
  native build: TestFlight build 7.
- **Reading is tolerant.** Columns are found with `PRAGMA table_info`. A
  missing optional column reads as null or default, which covers stores
  from older Swift versions. No store, or no `ZUSER` table, means
  "nothing to import". Any read error shows a message and imports nothing.
- **Mapping** reuses spec 008's logic:
  - UUID blob → lower-case UUID string. It becomes the document id.
  - `avatarFromSymbol` for the avatar.
  - `parseExerciseType` for the exercise type.
  - `toWorkoutFields`, so fields a type doesn't use become `null`.
  - Core Data date → JS `Date`.
  - Names are trimmed and cut to 50 characters. An empty name becomes
    "Profile" or "Exercise".
  - Workouts whose profile or exercise is missing are skipped and counted.
- **Merging with what's already in the account** (the family may have
  started logging in the new app, or a second phone imports into the same
  account):
  - An old profile or exercise whose **id** already exists is reused.
  - Otherwise, one with the **same name** (case-insensitive, trimmed; for
    exercises also the same type) is reused, and that old id maps to the
    existing id.
  - Otherwise it's created with the old id.
  - A workout whose id already exists is skipped.
  - So importing twice, or from two phones that logged the same people,
    adds no duplicates.
- **Writes** go through the existing repositories (`create` with an id),
  so they pass the Firestore rules unchanged. `createdAt` and `updatedAt`
  are the server's (the rules require it). The workout's own `date` is
  the old one, so History, Tops and charts are correct.
- **Photos:** each old `ZPHOTODATA` is written to a temp JPEG, resized
  through the same ≤512 px JPEG step as spec 003, uploaded to
  `users/{uid}/profiles/{id}.jpg`, and `photoPath` is set. A profile
  that's reused and already has a photo keeps its own. A failed photo
  upload doesn't fail the import: it's counted and reported.
- **UI** (Account screen, design-system primitives only):
  - The "Previous version" card is shown only when a store with data is
    found. It reads "This phone has data from the previous version: N
    profiles, N exercises, N workouts" and has an **Import** button.
  - While importing, the button shows progress.
  - When it's done, the card reads "Imported N profiles, N exercises,
    N workouts" plus any skips. The button becomes **Import again**,
    which is harmless.
  - Success gets a haptic.
- **Offline:** Firestore's offline queue holds the writes. Photos need a
  connection: a photo upload that fails offline is reported, and "Import
  again" retries it.

## Decided while building

- **Layout:** `src/legacyImport/`:
  - `readLegacyStore.ts` is pure, over a one-method `RowSource`.
  - `importLegacyData.ts` is pure, with its dependencies injected.
  - `legacyStore.native.ts` / `.web.ts` find, copy and open the store,
    and prepare photos.
  - `runImport.ts` wires in the signed-in account, the live stores and
    the repositories.
  - `LegacyImportCard.tsx` is the card, placed on the Account screen
    above "Sign out".
- **The SF Symbol → avatar table moved** to `src/profiles/avatarSymbols.ts`.
  Spec 008's script re-exports it, so there's one copy.
- **`shrinkPhoto(uri)`** was added to `src/profiles/photo.ts`. It's the
  same ≤512 px, JPEG 0.7 step as picked photos.
- **Import waits for the account's data:** `runImport` refuses while the
  profile, exercise or workout store is still loading. Otherwise matching
  could miss existing data and create duplicates. The card shows "The
  import didn't finish. Please try again."
- **Writes aren't awaited,** like the rest of the app (offline). A rejected
  write shows the workouts store's usual save error. Photo uploads are
  awaited, one at a time, after the data.
- **Old `createdAt`/`updatedAt` aren't carried:** the rules require server
  timestamps. Only the workout's `date` matters to History, Tops and the
  charts, and it's kept.
- **The criterion 6 test** is `firebase/tests/legacyImport.int.test.ts`
  (an `.int` test, like spec 008's, since it runs the reader and the
  importer end to end on the emulator).

## Acceptance criteria

1. **Given** a Core Data–shaped SQLite fixture with two profiles (one
   with a photo blob, one with `figure.run`), exercises of all four types
   and workouts (including one whose exercise is missing), **when** it's
   read, **then** the plan has the profiles, exercises and workouts with
   ids as lower-case UUIDs, dates converted from the 2001 epoch, unused
   fields `null`, and one skipped workout.
2. **Given** a fixture without `ZEXERCISETYPERAWVALUE` or `ZSECONDS`
   (an older store), **then** it's read with exercises as `strength` and
   `seconds` as null. **Given** no store or an empty one, **then** "nothing
   to import".
3. **Given** the account already has a profile "Dad" and an exercise
   "Bench press" (strength), **when** the old store has the same names,
   **then** those are reused, the old workouts point at the existing ids,
   and no duplicate profile or exercise is created.
4. **Given** an import has run, **when** it runs again, **then** nothing
   new is written.
5. **Given** a profile with a photo blob, **then** the photo is resized,
   uploaded to `users/{uid}/profiles/{id}.jpg`, and `photoPath` is set.
   **Given** the upload fails, **then** the rest still imports and the
   failure is reported.
6. **Given** imported documents, **then** the Firestore rules emulator
   accepts every create made through the repositories.
7. **Given** a store is found, **then** Account shows the card with
   counts. Import shows the result. With no store, or on web, there's no
   card.
8. **Given** the TestFlight build on a family phone that had the Swift
   app, **when** Import is tapped, **then** History, Tops and the charts
   show the old data, and Tops matches what the Swift app showed. Checked
   by hand.

## Verification plan

| Criterion | Layer | How |
|-----------|-------|-----|
| 1, 2 | Unit | `src/legacyImport/__tests__/readLegacyStore.test.ts`: builds Core Data–shaped fixtures with Node's built-in `node:sqlite` and runs the reader through the same small "query rows" interface the app gives it over `expo-sqlite`. |
| 3, 4, 5 | Unit | `importLegacyData.test.ts`: repositories and photo storage mocked; assert the exact creates, the id remapping, the skips and the photo calls. |
| 6 | Rules (emulator) | `firebase/tests/legacyImport.int.test.ts`: a fixture store read by the real reader and imported through the real repositories, as the owner. |
| 7 | Component | `AccountScreen` test with the importer mocked: card present or absent, Import shows the result. |
| 8 | Manual | On the author's phone with TestFlight build 7. Recorded below. |

## Verification results (2026-12-30)

| Criterion | Result |
|-----------|--------|
| 1 | ✅ `readLegacyStore.test.ts`: lower-case UUID ids, 2001-epoch dates, unused fields `null`, `figure.run` → `run`, the photo blob kept, one workout skipped. Names are trimmed, cut to 50 or defaulted. |
| 2 | ✅ A store without `ZEXERCISETYPERAWVALUE` and `ZSECONDS` reads as `strength` with `seconds: null`. A database without the Swift tables, or an empty store, gives `null`. |
| 3 | ✅ `importLegacyData.test.ts`: "dad" / "BENCH PRESS" are reused and workouts point at them. Same name with another type is not reused. |
| 4 | ✅ A second run with everything present writes nothing, not even photos. |
| 5 | ✅ The photo goes to `users/{uid}/profiles/{id}.jpg` and `photoPath` is set. A reused profile without a photo gets it; one with a photo keeps its own. A failed upload is counted and the rest is imported. `photo.test.ts` covers `shrinkPhoto`'s exact manipulator calls. |
| 6 | ✅ `legacyImport.int.test.ts` on the emulator: 2 profiles, 4 exercises (all types), 4 workouts and the `photoPath` update are accepted. It failed when the photo path was temporarily changed to `users/{uid}/photos/…` (rules reject it), then passed again with the real path. |
| 7 | ✅ `LegacyImportCard.test.tsx`: no card without data. Counts, Import, the result and "Import again"; skips and failed photos; an unreadable store; a failed import keeps the button. `AccountScreen.test.tsx`: the card shows on Account when there's data. |
| 8 | ⏳ Manual, on TestFlight build 7. |

Every new test was seen failing before its code: the reader, importer,
card, `runImport` and `shrinkPhoto` tests ran against empty stubs first.

## Risks

- **The exact column names can't be checked without a real store.** No
  Mac or simulator is available to this repo's CI. They follow Core
  Data's documented naming (`Z` + upper-cased attribute), and the reader
  finds them by `PRAGMA`. If a real store differs, the card says so
  ("couldn't read the previous version's data"), nothing is written, and
  the original is untouched. The fix is then a reader change, not data
  loss.
- **Don't delete the app on any phone before importing.** Deleting it
  removes the container and the old store with it.

## Effect on spec 008

Spec 008's script stays, because it's correct and tested, but there's
nothing in Supabase to migrate. After criterion 8 here passes, the
Supabase project and `supabase/` can be removed (spec 008's cut-over step 5).
