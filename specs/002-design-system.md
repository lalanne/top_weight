# 002 — Design System & Visual Language

**Status:** implemented (2026-12-26)
**Depends on:** 000

## Purpose

Every screen in specs 001 and 003–007 is built from a small set of shared
primitives and tokens, so the app looks like one product on iOS, web and
Android, and no screen invents its own colors or spacing. Built before
those specs' screens, as `cheap`'s spec 003 was.

## Requirements

- **Tokens** in `src/theme/tokens.ts`: color (light mode in v1), spacing
  scale, radii, type scale, and a categorical palette of ≥ 6 colors for
  per-profile chart lines (spec 007). Each palette color must meet a 3:1
  contrast ratio against the chart background.
- **Primitives** in `src/components/`:
  - `Screen` — safe-area + scroll container with a title.
  - `Card` — the "frosted panel" of today's app. A translucent surface on
    native (`expo-blur` where available, solid fallback otherwise) and on
    web, wrapped in one component so the iOS 26 Liquid Glass swap stays a
    one-file change, as `GlassModifier.swift` intended.
  - `Button` (primary / secondary / destructive), `Input`.
  - `StepperField` — label, −/+ buttons, tap-the-number-to-type. Ports
    today's `StepperField`: clamps to a range, accepts `,` or `.` as the
    decimal separator, updates the value live while typing, disables − at
    the minimum and + at the maximum.
  - `Picker` — a dropdown / menu picker (today's `.menu` pickers).
  - `SegmentedControl` — today's Indoors / Outdoors toggle.
  - `ProfileAvatar` — photo, preset icon, or initials fallback (spec 003).
  - `EmptyState` — icon, title, one line of copy.
  - `DateTimeField` — native date + time picker on iOS/Android,
    `<input type="datetime-local">` on web (as `cheap`'s `DatePickerField`).
- **Haptics** behind one helper, `src/haptics.ts` (`selection()`,
  `light()`, `success()`), that is a no-op on web. Screens never call
  `expo-haptics` directly.
- **Icons:** `@expo/vector-icons` (ships with Expo, works on web). No SF
  Symbols. They don't exist on Android or web.
- **Navigation:** five bottom tabs in today's order — Record, History,
  Tops, Evolution, Compare — via `@react-navigation/bottom-tabs`.

## Acceptance criteria

1. **Given** any screen file under `src/screens/`, **then** it contains no
   raw hex colors or numeric spacing/font-size literals (tokens only).
2. **Given** a `StepperField` with range 0–500 and step 0.5, **when** − is
   pressed at 0 or + at 500, **then** the value doesn't change and that
   button is disabled.
3. **Given** a `StepperField`, **when** the user taps the number and types
   `12,5`, **then** the value becomes 12.5 while typing, before
   dismissing the keyboard. Out-of-range input is clamped.
4. **Given** any `haptics.*` call on web, **then** nothing throws and
   `expo-haptics` isn't called.
5. **Given** the chart palette, **then** every color meets 3:1 contrast
   against the chart background token.
6. **Given** the signed-in app, **then** five tabs are shown in the order
   Record, History, Tops, Evolution, Compare.

## Verification plan

| Criterion | Layer | How |
|-----------|-------|-----|
| 1 | Unit | Lint rule or test scanning `src/screens/**` (as `cheap`'s `tokens.test.ts`). |
| 2, 3 | Component | `StepperField.test.tsx`. |
| 4 | Unit | `haptics.test.ts` with `Platform.OS = 'web'`. |
| 5 | Unit | `tokens.test.ts` contrast check. |
| 6 | Component | `App.test.tsx` tab order. |

## Verification results

Implemented 2026-12-26. Tests were written first and failed for the right
reason (missing modules) before the code existed.

| Criterion | Result | Test |
|-----------|--------|------|
| 1 — tokens only in screens | ✅ | `src/screens/__tests__/noRawStyleValues.test.ts`: scans `src/screens/` and `src/navigation/` for raw hex/rgb colors and numeric padding/margin/gap/font-size/radius literals; includes a self-check that the scanner catches each kind. |
| 2 — stepper bounds | ✅ | `StepperField.test.tsx`: − disabled at 0 and + at 500, presses don't change the value. |
| 3 — typing "12,5" | ✅ | `StepperField.test.tsx` + `stepperValue.test.ts`: value updates while typing, `,` and `.` both work, out-of-range input is clamped, no float drift on steps. |
| 4 — haptics no-op on web | ✅ | `src/__tests__/haptics.test.ts`: exact `expo-haptics` calls on native, none on web, rejected calls swallowed. |
| 5 — chart palette contrast | ✅ | `tokens.test.ts`: 7 distinct chart colors, each ≥ 3:1 on `chartBackground` (WCAG formula unit-tested). Also checks text and button-label contrast ≥ 4.5:1. |
| 6 — five tabs in order | ✅ | `src/__tests__/App.test.tsx`: tab button testIDs in order Record, History, Tops, Evolution, Compare; opens on Record. |

Also covered: `Button` variants and disabled state, `Card`/`Screen`,
`Input`, `Picker` (open, select, selection haptic, no-op on re-picking the
same value), `SegmentedControl`, `EmptyState`, `ProfileAvatar` (photo →
icon → initials, the ten spec 003 icon keys) and `DateTimeField` (native:
`maximumDate` passed through, picked value reported, dismiss closes).

Decisions made while building:

- **Palette** from the app icon's blues: accent `#1E40AF` (the old
  `AccentColor` `#5995FB` is only 2.9:1 with white text, too low for
  buttons). System fonts, no custom font loading.
- **Picker** is a field plus a `Modal` list, the same on all three
  platforms. A native menu would need a different library per platform.
- **`Card`** blurs on iOS (`expo-blur`) and uses a translucent fill on
  Android and web.
- **`DateTimeField`** uses `@react-native-community/datetimepicker` 9's
  `onValueChange` / `onDismiss`; its `onChange` is deprecated in v9.
  Android asks for the date, then the time.
- The five tab screens are placeholders, each with its empty state, until
  specs 004–007.

Checked: `tsc --noEmit`, `npm run lint`, `npm run format:check` clean; 85
Jest tests pass; `npx expo export -p web` builds and the tabs render and
switch in headless Chromium (iPhone 13 viewport) with no console errors.
Not yet checked on a real iPhone (blur, haptics, native date picker), which
needs the Firebase project and an EAS dev build first.
