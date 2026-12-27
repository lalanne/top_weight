import type { WorkoutFields } from './workoutInput';

export type NewWorkout = WorkoutFields & {
  profileId: string;
  exerciseId: string;
  /** When it happened (user-editable, never in the future). */
  date: Date;
};

export type Workout = NewWorkout & { id: string };

/** What the edit sheet may change: date and the type's fields. */
export type WorkoutPatch = Partial<WorkoutFields> & { date?: Date };
