# 002 — Design System & Visual Language

**Status:** approved (2026-12-26)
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
