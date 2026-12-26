import type { ExerciseType } from './exerciseType';

export type Exercise = {
  id: string;
  name: string;
  type: ExerciseType;
  createdAt: Date | null;
};

export type ExerciseInput = { name: string; type: ExerciseType };
