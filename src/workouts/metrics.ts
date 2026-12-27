import type { ExerciseType } from '../exercises/exerciseType';
import type { WorkoutFields } from './workoutInput';

// Spec 006: the only definition of "how good was this workout", used by
// Tops and the charts (spec 007). Missing fields count as 0. A source
// scan test keeps any other file from computing a score.
export function workoutScore(type: ExerciseType, w: WorkoutFields): number {
  const v = (x: number | null) => x ?? 0;
  switch (type) {
    case 'strength':
      return v(w.weight) * v(w.reps) * v(w.series);
    case 'distance':
      return v(w.distance);
    case 'repsOnly':
      return v(w.reps) * v(w.series);
    case 'timed':
      return v(w.seconds) * v(w.series);
  }
}

export const CHART_UNIT: Record<ExerciseType, string> = {
  strength: 'volume (kg)',
  distance: 'km',
  repsOnly: 'total reps',
  timed: 'total seconds',
};
