import type { Exercise } from '../exercises/types';
import { workoutScore } from './metrics';
import type { Workout } from './types';

export type PersonalBest = {
  profileId: string;
  exerciseId: string;
  workout: Workout;
  score: number;
};

// Spec 006: bests are derived from the loaded workouts, never stored.
// Scored under each exercise's current type; a tie goes to the earliest
// workout, so the date shows when the best was first set.
export function personalBests(workouts: Workout[], exercises: Exercise[]): PersonalBest[] {
  const typeOf = new Map(exercises.map((e) => [e.id, e.type]));
  const best = new Map<string, PersonalBest>();
  for (const workout of workouts) {
    const type = typeOf.get(workout.exerciseId);
    if (!type) continue;
    const score = workoutScore(type, workout);
    const key = `${workout.profileId}/${workout.exerciseId}`;
    const current = best.get(key);
    if (
      !current ||
      score > current.score ||
      (score === current.score && workout.date < current.workout.date)
    ) {
      best.set(key, {
        profileId: workout.profileId,
        exerciseId: workout.exerciseId,
        workout,
        score,
      });
    }
  }
  return [...best.values()];
}
