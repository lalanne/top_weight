import type { WorkoutFields } from './workoutInput';

export type NewWorkout = WorkoutFields & {
  profileId: string;
  exerciseId: string;
  /** When it happened (user-editable, never in the future). */
  date: Date;
};
