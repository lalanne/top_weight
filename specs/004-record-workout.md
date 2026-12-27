# 004 — Record a Workout

**Status:** implemented (2026-12-27)
**Depends on:** 002, 003

## User stories

- As a parent mid-workout, I pick a person and an exercise, set the
  numbers, tap Save, and switch to the next person, keeping the exercise,
  in as few taps as possible.
- As a parent, I can log a set I forgot earlier by changing its date and
  time.

## Requirements

Ports today's `RecordView`.

- **Layout, top to bottom:** Profile (picker with avatar, "+" opens the
  profile manager) → Exercise (picker, "+" opens the exercise manager) →
  Date & time → Details (inputs for the exercise type) → Save.
- **Last used:** the last selected profile and exercise are remembered per
  device in `AsyncStorage` (today: `UserDefaults`), not in Firestore, and
  restored on launch if they still exist.
- **Switching profile keeps everything else** — exercise, date and the
  current input values stay. This is the family "next person, same
  exercise" flow and the most important interaction in the app.
- **Switching exercise resets inputs** to that type's defaults.
- **Inputs by exercise type** (defaults, ranges, steps — from today's app):

  | Type | Fields | Defaults | Ranges / steps | Can save when |
  |---|---|---|---|---|
  | strength | Weight (kg), Repetitions, Series | 0 kg, 10, 1 | 0–500 by 0.5; 1–999; 1–50 | weight > 0, reps > 0, series > 0 |
  | distance | Distance (km), Indoors/Outdoors | 0 km, Outdoors | 0–100 by 0.1 | distance > 0 |
  | repsOnly | Repetitions, Series | 1, 1 | 1–999; 1–50 | reps > 0, series > 0 |
  | timed | Seconds, Series | 0, 1 | 0–3600; 1–50 | seconds > 0, series > 0 |

- **Date & time** defaults to now, can't be in the future, and resets to
  now after each save.
- **Save** is disabled until a profile, an exercise and valid inputs are
  set. On save: dismiss the keyboard, write the workout, success haptic,
  a "Saved!" overlay for about 1.2 s. On failure: a "Could not save" alert
  and the inputs are kept.
- Fields that don't apply to the type are stored as `null`, not `0`
  (cleaner than today's zero-filled `weight`/`reps`/`series`).
- Offline: the write goes to Firestore's local cache and the overlay shows
  right away. Sync happens in the background.

## Decided while building

- **Profiles are chips, not a dropdown:** every profile shows side by side
  with its avatar, so switching to the next person is one tap (CLAUDE.md's
  family flow). The "+" next to the "Profile" label opens the manager.
- **The account button stays in the title row** (as spec 001 put it); the
  profile row now holds the chips and "+".
- **"Could not save" is an inline banner**, not a system alert: `Alert`
  does nothing on web. Writes return without waiting for the server
  (offline), so "Saved!" shows at once; if the server later rejects the
  write, the banner appears. Inputs are never cleared by a save, so they
  are kept either way.
- **A future date is clamped to now** when picked, as well as the picker's
  `maximumDate`, so the web field can't get past it.
- **Last used is stored per account** (`topWeight.lastUsed.{uid}`), so two
  accounts on one device don't preselect each other's profiles. Saves are
  queued so picking a profile and then an exercise keeps both.
- **Inputs reset when the exercise's type changes,** too, not only when
  another exercise is picked.

## Data model

```
users/{uid}/workouts/{workoutId}
  profileId: string
  exerciseId: string
  date: timestamp            // when it happened (user-editable)
  weight: number | null      // kg — strength
  reps: number | null        // strength, repsOnly
  series: number | null      // strength, repsOnly, timed
  distance: number | null    // km — distance
  isIndoor: boolean | null   // distance
  seconds: number | null     // per set — timed
  createdAt: timestamp
  updatedAt: timestamp
```

## Acceptance criteria

1. **Given** a profile, a strength exercise, 40 kg × 10 × 3, **when** Save
   is tapped, **then** a workout document is written with those values,
   `distance/isIndoor/seconds` null, and "Saved!" shows.
2. **Given** each exercise type, **then** only that type's fields are shown
   with the defaults in the table, and Save is enabled exactly when the
   table's condition holds.
3. **Given** a saved workout for profile A, **when** the user picks profile
   B, **then** exercise, date and input values are unchanged.
4. **Given** a different exercise is picked, **then** inputs reset to that
   type's defaults.
5. **Given** the app is relaunched, **then** the last selected profile and
   exercise are preselected. If either was deleted, that picker is empty.
6. **Given** the date field, **then** future times can't be picked. After
   a save the date returns to now.
7. **Given** a write that fails, **then** a "Could not save" alert shows
   and the inputs are kept.
8. **Given** native, **then** selection changes and stepper taps fire a
   light haptic and a save fires a success haptic (via `src/haptics.ts`).
9. Rules: workouts are readable and writable only by the owning `uid`.
   `profileId` and `exerciseId` are required strings. Numeric fields are
   null or ≥ 0.

## Verification plan

| Criterion | Layer | How |
|-----------|-------|-----|
| 1, 7 | Component + unit | `RecordScreen.test.tsx` with mocked repository (success, failure). |
| 2 | Unit + component | `workoutInput.ts` pure validation/defaults table test; screen renders the right fields per type. |
| 3, 4 | Component | Switch profile keeps state; switch exercise resets. |
| 5 | Unit | `lastUsed.test.ts` with mocked AsyncStorage. |
| 6 | Component | `DateTimeField` max = now; reset after save. |
| 8 | Unit | `haptics` mock call assertions. |
| 9 | Integration (emulator) | `workouts.rules.test.ts`. |

## Verification results (2026-12-27)

| Criterion | Result |
|-----------|--------|
| 1 | ✅ `RecordScreen.test.tsx`: 40 kg × 10 × 3 writes `users/u1/workouts/{id}` through the real store and repository over an in-memory Firestore, with `distance/isIndoor/seconds` null; "Saved!" shows and goes after 1.2 s. `workoutRepository.test.ts` checks the exact document. |
| 2 | ✅ `workoutInput.test.ts`: fields, defaults, ranges and steps per type, and the "can save" table. `RecordScreen.test.tsx` renders only each type's fields with its defaults and enables Save exactly when valid. |
| 3 | ✅ After saving for Dad, picking Ana keeps the exercise and values, and the next save is Ana's. |
| 4 | ✅ Switching exercise resets to the new type's defaults, and back. |
| 5 | ✅ `lastUsed.test.ts` (per account, overlapping saves, corrupt storage). It caught a real bug: overlapping saves dropped the profile. `RecordScreen.test.tsx` preselects after a remount and leaves the profile empty when it was deleted. |
| 6 | ✅ The picker gets `maximumDate` = now; a picked future date becomes now; the date returns to now after a save. |
| 7 | ✅ A rejected write shows "Could not save" and the inputs stay. `workoutsStore.test.ts` covers the store. |
| 8 | ✅ Selection haptic on a profile chip, light on stepper taps, success on save (mocked `src/haptics.ts`). |
| 9 | ✅ `workouts.rules.test.ts` on the emulator: owner only; each type's shape; missing or empty ids, negative or non-numeric values, bad `isIndoor`, non-timestamp date, extra fields and a client `createdAt` are rejected. With the old rules, 12 of these tests failed. |

Not verified yet: the form on a real iPhone and real syncing, until the
Firebase project exists. Record can't be reached in the web build without
signing in, so it was checked by component tests only.
