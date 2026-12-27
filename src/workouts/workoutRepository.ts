import type { FirestoreFns } from '../data/firestoreFns';
import type { NewWorkout } from './types';

// Spec 004: users/{uid}/workouts. Both SDKs store a JS Date as a
// Firestore timestamp. History (spec 005) adds subscribe/update/delete.
export function createWorkoutRepository(fs: FirestoreFns) {
  return {
    create(uid: string, id: string, workout: NewWorkout) {
      return fs.setDoc(fs.doc(fs.db, 'users', uid, 'workouts', id), {
        ...workout,
        createdAt: fs.serverTimestamp(),
        updatedAt: fs.serverTimestamp(),
      });
    },
  };
}

export type WorkoutRepository = ReturnType<typeof createWorkoutRepository>;
