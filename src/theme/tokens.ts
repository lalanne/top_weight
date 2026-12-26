// Spec 002. The single source of themed values: screen code references
// these, never raw hex or pixel values (enforced by
// src/screens/__tests__/noRawStyleValues.test.ts). Light mode only in v1.
// The blues come from the app icon (assets/icon.svg).

export const colors = {
  background: '#F4F6FB',
  surface: '#FFFFFF',
  // Card's translucent surface where blur isn't available (Android, web).
  surfaceTranslucent: 'rgba(255,255,255,0.86)',
  border: 'rgba(15,23,42,0.10)',
  ink: '#0F172A',
  inkSecondary: '#475569',
  inkMuted: '#64748B',
  accent: '#1E40AF',
  accentSoft: '#DBEAFE',
  onAccent: '#FFFFFF',
  destructive: '#B91C1C',
  success: '#15803D',
  scrim: 'rgba(15,23,42,0.35)',
  chartBackground: '#FFFFFF',
  // One color per profile line on the Compare chart (spec 007), assigned
  // in this order. Every color is ≥ 3:1 against chartBackground (tested).
  chart: ['#1D4ED8', '#C2410C', '#15803D', '#7E22CE', '#BE185D', '#0F766E', '#A16207'],
} as const;

export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

export const radius = {
  input: 10,
  card: 16,
  pill: 999,
} as const;

// System fonts (San Francisco on iOS, Roboto on Android, system-ui on web).
export const typography = {
  weight: {
    regular: '400',
    semibold: '600',
    bold: '700',
  },
  size: {
    xs: 12,
    sm: 14,
    base: 16,
    lg: 20,
    xl: 28,
    display: 34,
  },
} as const;

export const sizes = {
  touchTarget: 44,
  inputHeight: 48,
  stepperValueMinWidth: 72,
  iconSm: 20,
  iconMd: 28,
  iconLg: 48,
} as const;
