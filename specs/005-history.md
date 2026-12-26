# 005 — History

**Status:** approved (2026-12-26)
**Depends on:** 004

## User stories

- As a parent, I see everything the family logged, newest first, grouped
  by day.
- As a parent, I fix a mistake by editing a workout, or remove it.

## Requirements

Ports today's `HistoryView` and `EditWorkoutSheet`.

- All workouts sorted by `date` descending, grouped by local calendar day.
  Section titles: "Today", "Yesterday", otherwise a medium date (e.g.
  "Dec 21, 2026").
- Row: profile avatar + name, time of day, exercise name, and a summary
  line:
  - strength: `40 kg × 10 reps × 3 series` (weight shown with up to one
    decimal; today it truncates 42.5 to 42, which this fixes)
  - distance: `5.2 km, outdoors`
  - repsOnly: `12 reps × 3 series`
  - timed: `45s × 3 series`
- Tap a row, or swipe → Edit, to open the edit sheet: the same inputs as
  Record for the workout's exercise type, plus date & time. Profile and
  exercise are shown but not editable, as in today's `EditWorkoutSheet`
  (delete and re-log to move a set to someone else).
- Swipe → Delete (native) / a delete button in the row's menu (web)
  removes it with a medium haptic. No confirmation, as today.
- Empty state: "No workouts yet", with a pointer to the Record tab.
- Personal bests and charts update by themselves after an edit or delete,
  since they're derived (spec 006).

## Acceptance criteria

1. **Given** workouts on three different days, **then** three sections
   appear, newest first, titled Today / Yesterday / a date as applicable,
   rows within a section newest first.
2. **Given** a workout of each type, **then** each row's summary matches
   the formats above, including `42.5 kg`.
3. **Given** a workout, **when** edited and saved, **then** the same
   document is updated (no duplicate), `updatedAt` changes, and it moves
   to its new day section if the date changed.
4. **Given** a workout, **when** deleted, **then** it disappears and the
   document no longer exists.
5. **Given** the deleted workout was a profile's best for that exercise,
   **then** Tops shows the next best (or nothing) with no extra step.
6. **Given** no workouts, **then** the empty state is shown.

## Verification plan

| Criterion | Layer | How |
|-----------|-------|-----|
| 1 | Unit + component | `groupByDay.test.ts` (with a fixed clock); screen section titles. |
| 2 | Unit | `formatWorkoutSummary.test.ts` per type. |
| 3, 4 | Unit + component | Repository update/delete call shape; edit sheet test. |
| 5 | Unit | Derived-best test: remove the best workout, best becomes the runner-up. |
| 6 | Component | Empty state. |
