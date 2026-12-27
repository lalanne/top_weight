import type { ExerciseType } from '../exercises/exerciseType';

// Spec 004, criterion 2: what Record asks for per exercise type, with the
// Swift app's defaults, ranges and steps.
export type WorkoutInput = {
  weight: number;
  reps: number;
  series: number;
  distance: number;
  isIndoor: boolean;
  seconds: number;
};

export type NumberField = 'weight' | 'reps' | 'series' | 'distance' | 'seconds';
export type Field = NumberField | 'isIndoor';

export const FIELDS: Record<ExerciseType, Field[]> = {
  strength: ['weight', 'reps', 'series'],
  distance: ['distance', 'isIndoor'],
  repsOnly: ['reps', 'series'],
  timed: ['seconds', 'series'],
};

export const FIELD_CONFIG: Record<
  NumberField,
  { label: string; min: number; max: number; step: number; decimals: number }
> = {
  weight: { label: 'Weight (kg)', min: 0, max: 500, step: 0.5, decimals: 1 },
  reps: { label: 'Repetitions', min: 1, max: 999, step: 1, decimals: 0 },
  series: { label: 'Series', min: 1, max: 50, step: 1, decimals: 0 },
  distance: { label: 'Distance (km)', min: 0, max: 100, step: 0.1, decimals: 1 },
  seconds: { label: 'Seconds', min: 0, max: 3600, step: 1, decimals: 0 },
};

const BASE: WorkoutInput = {
  weight: 0,
  reps: 1,
  series: 1,
  distance: 0,
  isIndoor: false,
  seconds: 0,
};

export function defaultInput(type: ExerciseType): WorkoutInput {
  return type === 'strength' ? { ...BASE, reps: 10 } : { ...BASE };
}

export function canSave(type: ExerciseType, i: WorkoutInput): boolean {
  switch (type) {
    case 'strength':
      return i.weight > 0 && i.reps > 0 && i.series > 0;
    case 'distance':
      return i.distance > 0;
    case 'repsOnly':
      return i.reps > 0 && i.series > 0;
    case 'timed':
      return i.seconds > 0 && i.series > 0;
  }
}

export type WorkoutFields = {
  weight: number | null;
  reps: number | null;
  series: number | null;
  distance: number | null;
  isIndoor: boolean | null;
  seconds: number | null;
};

/** Only the type's fields; the rest are null rather than 0. */
export function toWorkoutFields(type: ExerciseType, i: WorkoutInput): WorkoutFields {
  const used = new Set<Field>(FIELDS[type]);
  const pick = <K extends Field>(k: K) => (used.has(k) ? i[k] : null);
  return {
    weight: pick('weight'),
    reps: pick('reps'),
    series: pick('series'),
    distance: pick('distance'),
    isIndoor: pick('isIndoor'),
    seconds: pick('seconds'),
  };
}
