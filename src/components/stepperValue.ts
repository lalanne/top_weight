// Pure helpers behind StepperField (spec 002, criteria 2–3).

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** "12,5" and "12.5" both parse to 12.5; anything not yet a number is null. */
export function parseStepperInput(text: string): number | null {
  const normalized = text.trim().replace(',', '.');
  if (!/^-?\d*\.?\d+$|^-?\d+\.$/.test(normalized)) return null;
  const n = Number(normalized);
  return Number.isFinite(n) ? n : null;
}

/** value ± step, rounded to the step's precision so 0.2 + 0.1 is 0.3. */
export function stepValue(
  value: number,
  step: number,
  direction: 1 | -1,
  min: number,
  max: number,
): number {
  const decimals = (String(step).split('.')[1] ?? '').length;
  const next = Number((value + direction * step).toFixed(decimals));
  return clamp(next, min, max);
}

export function formatStepperValue(value: number, decimals: number): string {
  return value.toFixed(decimals);
}
