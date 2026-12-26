# 007 — Evolution & Compare Charts

**Status:** approved (2026-12-26)
**Depends on:** 002, 006

## User stories

- As a parent, I see one family member's progress on one exercise over
  time.
- As a parent, I compare the family on one exercise on the same chart —
  e.g. my three kids' plank times.

## Requirements

Ports today's `EvolutionView` and `CompareEvolutionView`.

- **Rendering:** line charts drawn with `react-native-svg` from one
  implementation for native and web, the same approach `cheap` chose for
  its dashboard. No charting library unless spec work finds the
  hand-drawn chart inadequate.
- Y values come from `workoutScore` (spec 006). The y-axis label comes
  from the same table. X is the workout date, time-scaled (not evenly
  spaced by index).
- **Evolution tab:** profile picker and exercise picker. Options are
  limited to profiles and exercises that have at least one workout, and
  the exercise list is limited to those the chosen profile has done. One
  line with a point per workout, oldest to newest.
- **Compare tab:** exercise picker (exercises with any workout) and a
  multi-select of profiles who have done that exercise. By default all of
  them are selected. When the exercise changes, keep the still-valid
  selections; if none remain, select all. One line per selected profile,
  colored from the categorical palette (spec 002), with a legend of avatar
  + name.
- Tapping or hovering a point shows its date and value.
- Empty states when there's nothing to chart.

## Acceptance criteria

1. **Given** a profile with 5 strength workouts on one exercise, **then**
   Evolution plots 5 points in date order at their volume, with axis label
   "volume (kg)".
2. **Given** the Evolution pickers, **then** only profiles with workouts
   are offered, and only exercises the selected profile has done.
3. **Given** Compare on an exercise done by 3 profiles, **then** all 3 are
   selected and drawn as 3 lines in distinct palette colors with a legend.
4. **Given** Compare with profiles A and B selected, **when** the exercise
   changes to one only B and C have done, **then** the selection becomes
   {B}. If it would become empty, all of B and C are selected.
5. **Given** a point is tapped (native) or hovered (web), **then** its
   date and value are shown.
6. **Given** workouts on uneven dates, **then** x positions are
   proportional to time, not index.
7. **Given** no workouts, **then** both tabs show an empty state.

## Verification plan

| Criterion | Layer | How |
|-----------|-------|-----|
| 1, 6 | Unit | `chartSeries.test.ts`: points, ordering, time scale. |
| 2, 4 | Unit | `chartOptions.test.ts`: picker filtering, selection carry-over. |
| 3, 5, 7 | Component | `EvolutionScreen` / `CompareScreen` tests (testIDs per line and point). |
