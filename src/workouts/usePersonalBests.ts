import { useMemo } from 'react';

import { useExercisesStore } from '../exercises/store';
import { personalBests } from './personalBests';
import { useWorkoutsStore } from './store';

/** Spec 006: bests recomputed only when workouts or exercises change. */
export function usePersonalBests() {
  const workouts = useWorkoutsStore((s) => s.workouts);
  const exercises = useExercisesStore((s) => s.exercises);
  return useMemo(() => personalBests(workouts, exercises), [workouts, exercises]);
}
