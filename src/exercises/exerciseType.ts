// Spec 003, criterion 7.
export type ExerciseType = 'strength' | 'distance' | 'repsOnly' | 'timed';

/** In the Swift picker's order, with its labels. */
export const EXERCISE_TYPES: { value: ExerciseType; label: string }[] = [
  { value: 'strength', label: 'Strength' },
  { value: 'distance', label: 'Distance' },
  { value: 'repsOnly', label: 'Reps only' },
  { value: 'timed', label: 'Timed' },
];

const KNOWN = new Set<unknown>(EXERCISE_TYPES.map((t) => t.value));

/** Unknown values read as strength, as the Swift raw-value fallback did. */
export function parseExerciseType(value: unknown): ExerciseType {
  return KNOWN.has(value) ? (value as ExerciseType) : 'strength';
}
