import { firestoreFns } from '../data/firestore';
import { newId } from '../data/newId';
import { createExerciseRepository } from './exerciseRepository';
import { createExercisesStore } from './exercisesStore';

export const useExercisesStore = createExercisesStore({
  repo: createExerciseRepository(firestoreFns),
  newId,
});
