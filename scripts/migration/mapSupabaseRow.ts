import { parseExerciseType, type ExerciseType } from '../../src/exercises/exerciseType';
import { avatarFromSymbol } from '../../src/profiles/avatarSymbols';
import { toWorkoutFields } from '../../src/workouts/workoutInput';

export { avatarFromSymbol, SF_SYMBOL_TO_AVATAR } from '../../src/profiles/avatarSymbols';

// Spec 008: Supabase rows (supabase/schema.sql) → Firestore documents.
export type ProfileRow = {
  id: string;
  owner_id: string;
  name: string;
  avatar_symbol: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};

export type ExerciseRow = {
  id: string;
  owner_id: string;
  name: string;
  exercise_type: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};

export type WorkoutRow = {
  id: string;
  owner_id: string;
  user_id: string;
  exercise_id: string;
  weight: number;
  reps: number;
  series: number;
  date: string;
  distance: number | null;
  is_indoor: boolean | null;
  seconds: number | null;
  updated_at: string;
  deleted_at: string | null;
};

export type MappedDoc = { id: string; data: Record<string, unknown> };

export function mapProfile(row: ProfileRow): MappedDoc {
  return {
    id: row.id,
    data: {
      name: row.name,
      avatarIcon: avatarFromSymbol(row.avatar_symbol),
      // Photos were never synced to Supabase, so there are none to carry.
      photoPath: null,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    },
  };
}

export function mapExercise(row: ExerciseRow): MappedDoc {
  return {
    id: row.id,
    data: {
      name: row.name,
      type: parseExerciseType(row.exercise_type),
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    },
  };
}

/** Fields that don't apply to the type become null (the Swift app
 * zero-filled them), through the same function Record uses. */
export function mapWorkout(row: WorkoutRow, type: ExerciseType): MappedDoc {
  const fields = toWorkoutFields(type, {
    weight: row.weight ?? 0,
    reps: row.reps ?? 0,
    series: row.series ?? 0,
    distance: row.distance ?? 0,
    isIndoor: row.is_indoor ?? false,
    seconds: row.seconds ?? 0,
  });
  return {
    id: row.id,
    data: {
      profileId: row.user_id,
      exerciseId: row.exercise_id,
      date: new Date(row.date),
      ...fields,
      // Supabase has no created_at on workout_records.
      createdAt: new Date(row.updated_at),
      updatedAt: new Date(row.updated_at),
    },
  };
}
