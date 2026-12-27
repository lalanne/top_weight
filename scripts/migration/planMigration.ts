import { parseExerciseType } from '../../src/exercises/exerciseType';
import {
  mapExercise,
  mapProfile,
  mapWorkout,
  type ExerciseRow,
  type MappedDoc,
  type ProfileRow,
  type WorkoutRow,
} from './mapSupabaseRow';

export type SupabaseUser = { id: string; email: string | null };

export type SupabaseData = {
  users: SupabaseUser[];
  profiles: ProfileRow[];
  exercises: ExerciseRow[];
  workouts: WorkoutRow[];
};

export type Skipped = {
  deletedProfiles: number;
  deletedExercises: number;
  deletedWorkouts: number;
  workoutsOfDeletedProfile: number;
  workoutsOfDeletedExercise: number;
  workoutsMissingProfileOrExercise: number;
};

export type AccountPlan = {
  supabaseUserId: string;
  /** Lower-cased, as Firebase Auth compares emails. */
  email: string;
  profiles: MappedDoc[];
  exercises: MappedDoc[];
  workouts: MappedDoc[];
  skipped: Skipped;
};

export const COLLECTIONS = ['profiles', 'exercises', 'workouts'] as const;

// Spec 008: everything the script will write, per Supabase account. Soft
// deleted rows are skipped, and so are workouts whose profile or exercise
// is deleted or missing. Accounts with no live data are left out.
export function planMigration(data: SupabaseData): { accounts: AccountPlan[]; problems: string[] } {
  const accounts: AccountPlan[] = [];
  const problems: string[] = [];

  for (const user of data.users) {
    const mine = <T extends { owner_id: string }>(rows: T[]) =>
      rows.filter((r) => r.owner_id === user.id);
    const profiles = mine(data.profiles);
    const exercises = mine(data.exercises);
    const workouts = mine(data.workouts);
    const liveProfiles = profiles.filter((p) => !p.deleted_at);
    const liveExercises = exercises.filter((e) => !e.deleted_at);
    const profileIds = new Map(profiles.map((p) => [p.id, p]));
    const exerciseById = new Map(exercises.map((e) => [e.id, e]));

    const skipped: Skipped = {
      deletedProfiles: profiles.length - liveProfiles.length,
      deletedExercises: exercises.length - liveExercises.length,
      deletedWorkouts: 0,
      workoutsOfDeletedProfile: 0,
      workoutsOfDeletedExercise: 0,
      workoutsMissingProfileOrExercise: 0,
    };
    const liveWorkouts: MappedDoc[] = [];
    for (const w of workouts) {
      const profile = profileIds.get(w.user_id);
      const exercise = exerciseById.get(w.exercise_id);
      if (w.deleted_at) skipped.deletedWorkouts++;
      else if (!profile || !exercise) skipped.workoutsMissingProfileOrExercise++;
      else if (profile.deleted_at) skipped.workoutsOfDeletedProfile++;
      else if (exercise.deleted_at) skipped.workoutsOfDeletedExercise++;
      else liveWorkouts.push(mapWorkout(w, parseExerciseType(exercise.exercise_type)));
    }

    if (liveProfiles.length + liveExercises.length + liveWorkouts.length === 0) continue;
    if (!user.email) {
      problems.push(`Supabase user ${user.id} has data but no email; skipped.`);
      continue;
    }
    accounts.push({
      supabaseUserId: user.id,
      email: user.email.trim().toLowerCase(),
      profiles: liveProfiles.map(mapProfile),
      exercises: liveExercises.map(mapExercise),
      workouts: liveWorkouts,
      skipped,
    });
  }
  return { accounts, problems };
}
