# 006 — Personal Bests (Tops)

**Status:** implemented (2026-12-27)
**Depends on:** 004

## User stories

- As a parent, I see each family member's best performance on every
  exercise they've done, and when they set it.

## Requirements

Ports today's `TopsView`, with one deliberate design change.

### One metric function

`workoutScore(type, workout): number` in `src/workouts/metrics.ts` is the
single definition of "how good was this workout", used for personal bests
and for chart values (spec 007):

| Type | Score | Chart axis label |
|---|---|---|
| strength | `weight × reps × series` (training volume) | volume (kg) |
| distance | `distance` | km |
| repsOnly | `reps × series` | total reps |
| timed | `seconds × series` | total seconds |

Missing fields count as 0. This replaces the two copies in today's
`PersonalBest.recompute` and `Exercise.chartMetricValue`.

### Bests are derived, not cached (design change)

Today's app keeps a denormalized `PersonalBest` table that every
save/edit/delete must remember to recompute, plus a repair migration for
when it drifts. The rewrite **doesn't store bests at all**:
`personalBests(workouts, exercises)` is a pure function over the
workouts already loaded by the workouts store's listener, memoized by the
store.

Rationale: a family's whole history is small (thousands of documents at
most), it's already in memory for History and charts, and deriving it
removes the app's main consistency invariant along with
`migrateFromExistingRecords`. Revisit with a cached document only if
measured load time on a large account says so.

- Ties: the **earliest** workout reaching the best score wins, so the
  date shows when the best was first set.
- **Tops screen:** one section per profile (avatar + name, sorted by name),
  one row per exercise with workouts (sorted by exercise name):
  - strength: `40 kg × 10 reps × 3 series = 1200 kg vol`
  - distance: `10.5 km`
  - repsOnly: `12 reps × 3 series = 36 total`
  - timed: `45s × 3 series = 135s total`
  - and the date of that workout (medium date) under it.
- Empty state: "No personal bests yet".

## Decided while building

- **Memoized in a hook, not the store:** `usePersonalBests()` recomputes
  only when the workouts or exercises lists change. Same effect, and the
  stores stay plain data.
- **Profiles with no workouts get no section**, and workouts whose
  exercise was deleted are skipped (they're deleted with it anyway).
- **Numbers show up to one decimal** (42.5 kg, 1275 kg vol), like History;
  the Swift app truncated weights. A whole distance shows as `10 km`.
- **The scan for criterion 7** flags any line outside `metrics.ts` that
  multiplies a workout field (`weight`, `reps`, `series`, `seconds`,
  `distance`).

## Acceptance criteria

1. **Given** workouts of each type, **then** `workoutScore` returns the
   values in the table, and 0 for missing fields.
2. **Given** several workouts for one profile + exercise, **then** the best
   is the one with the highest score. On a tie, the earliest.
3. **Given** the best workout is edited down or deleted, **then** the best
   becomes the next-highest with no other code path involved.
4. **Given** two profiles with workouts, **then** Tops shows one section
   per profile sorted by name, rows sorted by exercise name, in the formats
   above with the best's date.
5. **Given** an exercise's type is changed, **then** its bests are
   re-scored under the new type.
6. **Given** no workouts, **then** the empty state shows.
7. No code outside `src/workouts/metrics.ts` computes a per-type score
   (checked by test or lint rule).

## Verification plan

| Criterion | Layer | How |
|-----------|-------|-----|
| 1 | Unit | `metrics.test.ts`. |
| 2, 3, 5 | Unit | `personalBests.test.ts`. |
| 4, 6 | Component | `TopsScreen.test.tsx`. |
| 7 | Unit | Source scan test, as for design tokens. |

Also verifies spec 005 criterion 5: `personalBests.test.ts` removes a
profile's best workout and the runner-up becomes the best (or none).

## Verification results (2026-12-27)

| Criterion | Result |
|-----------|--------|
| 1 | ✅ `metrics.test.ts`: each type's score and chart unit, and 0 for missing fields. |
| 2 | ✅ `personalBests.test.ts`: highest score per profile and exercise; a tie goes to the earliest whatever the order. |
| 3 | ✅ `personalBests.test.ts`: delete or edit down the best and the runner-up wins (or none). `TopsScreen.test.tsx` does it end to end through the store, which also verifies spec 005 criterion 5. |
| 4 | ✅ `TopsScreen.test.tsx`: sections Ana, Zoe (Bob, with no workouts, has none); rows by exercise name; every format and date in the spec. |
| 5 | ✅ Unit and screen: changing an exercise's type re-scores its bests. |
| 6 | ✅ Empty state. |
| 7 | ✅ `singleMetric.test.ts` scans `src/`; adding a volume calculation to `formatWorkoutSummary.ts` made it fail. |
