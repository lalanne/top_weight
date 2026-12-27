import {
  byNewest,
  countWorkouts,
  deleteWithWorkouts,
  toDate,
  type FirestoreFns,
} from '../data/firestoreFns';
import { parseExerciseType } from './exerciseType';
import type { Exercise, ExerciseInput } from './types';

// Spec 003: users/{uid}/exercises. Writes return Firestore's promise,
// which settles when the server acknowledges; callers don't wait on it so
// the app keeps working offline (the write is applied to the local cache
// at once).
export function createExerciseRepository(fs: FirestoreFns) {
  const ref = (uid: string, id: string) => fs.doc(fs.db, 'users', uid, 'exercises', id);

  return {
    subscribe(uid: string, onChange: (list: Exercise[]) => void, onError: (e: unknown) => void) {
      return fs.onSnapshot(
        fs.collection(fs.db, 'users', uid, 'exercises'),
        (snap) => {
          const list = snap.docs.map((d): Exercise => {
            const data = d.data({ serverTimestamps: 'estimate' });
            return {
              id: d.id,
              name: String(data.name ?? ''),
              type: parseExerciseType(data.type),
              createdAt: toDate(data.createdAt),
            };
          });
          onChange(list.sort(byNewest));
        },
        onError,
      );
    },

    create(uid: string, id: string, input: ExerciseInput) {
      return fs.setDoc(ref(uid, id), {
        name: input.name,
        type: input.type,
        createdAt: fs.serverTimestamp(),
        updatedAt: fs.serverTimestamp(),
      });
    },

    update(uid: string, id: string, patch: Partial<ExerciseInput>) {
      return fs.updateDoc(ref(uid, id), { ...patch, updatedAt: fs.serverTimestamp() });
    },

    countWorkouts: (uid: string, id: string) => countWorkouts(fs, uid, 'exerciseId', id),

    delete: (uid: string, id: string) =>
      deleteWithWorkouts(fs, uid, { collection: 'exercises', field: 'exerciseId', id }),
  };
}

export type ExerciseRepository = ReturnType<typeof createExerciseRepository>;
