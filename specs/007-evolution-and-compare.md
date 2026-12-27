# 007 — Evolution & Compare Charts

**Status:** implemented (2026-12-27)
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

## Decided while building

- **The profile chips are the legend:** each chip in Compare shows the
  avatar, name and its line's color, so there's no separate legend.
- **"Everyone" until the user chooses:** while nobody has been toggled,
  every profile who did the exercise is selected, on whatever exercise.
  Once the user toggles someone, criterion 4's carry-over applies.
- **Colors follow the list of profiles who did the exercise** (sorted by
  name), so a profile keeps its color while others are toggled.
- **Pickers start on the first option** (by name) rather than empty, so a
  chart shows as soon as there's data; a choice that stops being valid
  falls back to the first.
- **Axis labels:** y has 0, half and the maximum; x shows the first and
  last dates. The tapped or hovered point's date and value show under the
  chart.
- **Deselecting everyone** shows "Choose who to compare above."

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

## Verification results (2026-12-27)

| Criterion | Result |
|-----------|--------|
| 1 | ✅ `chartSeries.test.ts`: five workouts → five points oldest first at their volume. `chartScreens.test.tsx`: Evolution draws five points left to right with "volume (kg)". |
| 2 | ✅ `chartOptions.test.ts`, and the screen offers Ana, Bob, Cat (not Idle) and only Plank for Cat. |
| 3 | ✅ Compare on Plank selects all three, draws three lines in three colors, with avatar and name chips and "total seconds". |
| 4 | ✅ `chartOptions.test.ts` (`carrySelection`), and on screen {Ana, Cat} → Bench (Ana, Bob) becomes {Ana}; {Cat} → Bench selects everyone. |
| 5 | ✅ `LineChart.test.tsx`: tapping a point shows "Dec 5, 2026: 300 volume (kg)". `LineChart.hover.test.tsx`: on web, `onMouseEnter` shows it; on native there's no hover handler. |
| 6 | ✅ `chartSeries.test.ts`: day 2 between day 1 and day 11 sits a tenth of the way along. |
| 7 | ✅ Both screens show their empty states. |

Not verified yet: how the chart looks on a device and in a browser. Both
tabs are behind sign-in, so they were checked by component tests only;
the web build exports and loads.
