import { firestoreFns } from '../data/firestore';
import { newId } from '../data/newId';
import { createWorkoutRepository } from './workoutRepository';
import { createWorkoutsStore } from './workoutsStore';

export const useWorkoutsStore = createWorkoutsStore({
  repo: createWorkoutRepository(firestoreFns),
  newId,
});
