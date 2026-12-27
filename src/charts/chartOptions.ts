import type { Exercise } from '../exercises/types';
import type { Profile } from '../profiles/types';
import type { Workout } from '../workouts/types';

// Spec 007: what the Evolution and Compare pickers offer.
const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name);

export function profilesWithWorkouts(workouts: Workout[], profiles: Profile[]): Profile[] {
  const ids = new Set(workouts.map((w) => w.profileId));
  return profiles.filter((p) => ids.has(p.id)).sort(byName);
}

export function exercisesDoneBy(
  workouts: Workout[],
  exercises: Exercise[],
  profileId: string | null,
) {
  const ids = new Set(workouts.filter((w) => w.profileId === profileId).map((w) => w.exerciseId));
  return exercises.filter((e) => ids.has(e.id)).sort(byName);
}

export function exercisesWithWorkouts(workouts: Workout[], exercises: Exercise[]): Exercise[] {
  const ids = new Set(workouts.map((w) => w.exerciseId));
  return exercises.filter((e) => ids.has(e.id)).sort(byName);
}

export function profilesWhoDid(
  workouts: Workout[],
  profiles: Profile[],
  exerciseId: string | null,
) {
  const ids = new Set(workouts.filter((w) => w.exerciseId === exerciseId).map((w) => w.profileId));
  return profiles.filter((p) => ids.has(p.id)).sort(byName);
}

/** Compare's selection after the exercise changes: keep what's still
 * valid; if nothing is (or nothing was chosen yet), select everyone. */
export function carrySelection(previous: string[] | null, available: string[]): string[] {
  const kept = (previous ?? []).filter((id) => available.includes(id));
  return kept.length > 0 ? kept : available;
}
