# 003 — Profiles & Exercises

**Status:** approved (2026-12-26)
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

- Fields: `name` (required, trimmed, non-empty), `avatarIcon` (optional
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

- Fields: `name` (required, trimmed, non-empty), `type`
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
