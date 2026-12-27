# 003 — Profiles & Exercises

**Status:** implemented (2026-12-26)
**Depends on:** 001, 002

## User stories

- As a parent, I add a profile for each family member, with a name and a
  photo or a preset avatar, so I can tell at a glance whose set I'm logging.
- As a parent, I add exercises once (e.g. "Bench press" as strength,
  "Run" as distance, "Plank" as timed) and reuse them for everyone.
- As a parent, I can rename or delete a profile or exercise. Deleting one
  removes its workouts.

## Requirements

### Profiles (today's `User` model)

- Fields: `name` (required, trimmed, non-empty, at most 50 characters), `avatarIcon` (optional
  preset key), `photoPath` (optional Storage path), `createdAt`,
  `updatedAt`.
- Photo from camera or library via `expo-image-picker`, resized to at most
  512 px and JPEG-compressed on device, uploaded to Storage at
  `users/{uid}/profiles/{profileId}.jpg`. A photo takes precedence over a
  preset avatar; with neither, show initials.
- Preset avatars: ten, mapped one-to-one from today's SF Symbols so
  migrated profiles keep their look (spec 008 uses the same table):

  | Key (stored) | Today's SF Symbol | Icon (`@expo/vector-icons`) |
  |---|---|---|
  | `person` | `person.fill` | MaterialCommunityIcons `account` |
  | `personCircle` | `person.circle.fill` | MaterialCommunityIcons `account-circle` |
  | `run` | `figure.run` | MaterialCommunityIcons `run` |
  | `strength` | `figure.strengthtraining.traditional` | MaterialCommunityIcons `weight-lifter` |
  | `dumbbell` | `dumbbell.fill` | MaterialCommunityIcons `dumbbell` |
  | `heart` | `heart.fill` | MaterialCommunityIcons `heart` |
  | `star` | `star.fill` | MaterialCommunityIcons `star` |
  | `bolt` | `bolt.fill` | MaterialCommunityIcons `lightning-bolt` |
  | `flame` | `flame.fill` | MaterialCommunityIcons `fire` |
  | `trophy` | `trophy.fill` | MaterialCommunityIcons `trophy` |

- **Profile manager** (today's `UserManagerSheet`): list, add, edit, delete,
  opened from the "+" beside the profile picker on Record.

### Exercises

- Fields: `name` (required, trimmed, non-empty, at most 50 characters), `type`
  (`strength | distance | repsOnly | timed`, default `strength`),
  `createdAt`, `updatedAt`. Unknown `type` values read as `strength`, as
  the Swift raw-value fallback does today.
- **Exercise manager** (today's `ExerciseManagerSheet`): list, add, edit
  name and type, delete, opened from the "+" beside the exercise picker.
- Changing an existing exercise's type is allowed. Its existing workouts
  keep their stored fields and are scored under the new type from then on
  (as today).

### Deletes

- Deleting a profile or exercise asks for confirmation that names how many
  workouts will go with it, then deletes them in one batched write (today:
  SwiftData cascade). A profile's photo is deleted from Storage too.

### Repositories and stores

- `ProfileRepository`, `ExerciseRepository` (`subscribe`, `create`,
  `update`, `delete`), native + web implementations, as in `cheap`'s
  `*/providers/` layout. Zustand `profilesStore`, `exercisesStore` subscribe
  while signed in.

### Decided while building (2026-12-26)

- **Name length:** at most 50 characters, checked by the app and by the
  rules. The spec only said non-empty; an unbounded name would let one
  document bloat every list.
- **Offline writes:** the app doesn't wait for Firestore to confirm a
  write (that never happens offline). The change shows at once from the
  local cache; a write the server later rejects shows an error banner in
  the manager. Web turns on Firestore's IndexedDB cache to match native.
- **Photo upload failure:** uploads need a connection. If one fails, the
  profile is still saved without the photo and the manager says so.
- **Where the managers open:** Record now has the profile and exercise
  pickers, each with a "+" that opens its manager. Remembering the last
  choice, the record form, and moving the account button into the profile
  header stay in spec 004.
- **Delete confirmation** is a step inside the editor, not a system alert,
  because `Alert` does nothing on web.
- **Storage:** clients can only write files under
  `users/{uid}/profiles/`; anything else under the account can be read
  and deleted (for account deletion) but not written.

## Data model

```
users/{uid}/profiles/{profileId}
  name: string
  avatarIcon: string | null      // key from the table above
  photoPath: string | null       // Storage path
  createdAt: timestamp
  updatedAt: timestamp

users/{uid}/exercises/{exerciseId}
  name: string
  type: "strength" | "distance" | "repsOnly" | "timed"
  createdAt: timestamp
  updatedAt: timestamp
```

Document ids are UUID strings, so ids migrated from Supabase (spec 008)
are kept as they are.

## Acceptance criteria

1. **Given** the profile manager, **when** a name and an avatar are saved,
   **then** a profile document exists and it appears in the Record picker
   immediately.
2. **Given** a blank or whitespace-only name, **when** saving a profile or
   exercise, **then** saving is disabled and nothing is written.
3. **Given** a chosen photo, **when** saved, **then** a JPEG ≤ 512 px is
   uploaded to `users/{uid}/profiles/{profileId}.jpg`, `photoPath` is set,
   and the avatar shows the photo everywhere profiles appear.
4. **Given** a profile with neither photo nor icon, **then** its avatar
   shows its initials.
5. **Given** the exercise manager, **when** an exercise is added with a
   type, **then** it appears in the Record picker and Record shows that
   type's inputs (spec 004).
6. **Given** a profile with N workouts, **when** deleted and confirmed,
   **then** the profile, its N workouts and its photo are gone, and the
   confirmation named N. Same for an exercise (no photo).
7. **Given** an exercise document with an unrecognized `type`, **then** it
   is treated as `strength`.
8. Rules: a client can only read and write `profiles`, `exercises` and
   Storage photos under its own `uid`. Storage rejects non-image uploads and
   uploads over 2 MB.

## Verification plan

| Criterion | Layer | How |
|-----------|-------|-----|
| 1, 5 | Component + unit | Manager sheet tests; store tests with mocked repositories. |
| 2 | Unit | `validateName.test.ts`. |
| 3 | Unit (mocked SDK) | Image resize + upload call shape (path, content type). |
| 4 | Component | `ProfileAvatar.test.tsx` (photo, icon, initials). |
| 6 | Unit + integration | Repository batch-delete test; emulator test that no workouts remain. |
| 7 | Unit | `parseExerciseType.test.ts`. |
| 8 | Integration (emulator) | `profiles.rules.test.ts`, `exercises.rules.test.ts`, `storage.rules.test.ts`. |

## Verification results (2026-12-26)

| Criterion | Result |
|-----------|--------|
| 1 | ✅ `ProfileManagerScreen.test.tsx` adds a profile through the real store and repository over an in-memory Firestore; the document has the spec fields and the list shows it. `RecordScreen.test.tsx`: added from "+", then picked in Record's picker. |
| 2 | ✅ `validateName.test.ts`; store tests refuse blank names without writing; both editors disable Save for blank names; rules reject blank, empty, over-50 and non-string names. |
| 3 | ✅ `photo.test.ts`: square crop, longer side scaled to 512, JPEG at 0.7. `photoStorage.test.ts`: exact upload calls on native (`putFile`) and web (`uploadBytes`) with `image/jpeg` to `users/{uid}/profiles/{id}.jpg`. Store sets `photoPath` after upload and resolves the download URL; the manager list shows the photo. |
| 4 | ✅ `ProfileAvatar.test.tsx` (spec 002) and the manager list showing initials. |
| 5 | ✅ `ExerciseManagerScreen.test.tsx` adds a timed exercise; `RecordScreen.test.tsx` finds it in the exercise picker. Record's per-type inputs arrive with spec 004. |
| 6 | ✅ The editors show "Delete Ana? This also deletes 3 workouts." (and "1 workout") before deleting. Repository tests delete in batches of at most 400. Emulator test `cascadeDelete.int.test.ts` deletes exactly the right workouts through the real rules; when exercise deletes temporarily looked workouts up by `profileId`, it failed. The store removes the profile's photo after the delete. |
| 7 | ✅ `parseExerciseType.test.ts`; repository maps an unknown type to strength. |
| 8 | ✅ `profiles.rules.test.ts`, `exercises.rules.test.ts`, `storage.rules.test.ts`: owner only, field validation, fixed `createdAt`, image content type, under 2 MB, writes only under `profiles/`. With the old rules, 17 of these tests failed. |

Not verified yet: the photo picker and camera on a real iPhone, and real
uploads, until the Firebase project exists. The managers can't be reached
in the web build without signing in, so they were checked by component
tests only.
