import { toDate, type FirestoreFns } from '../data/firestoreFns';
import type { NewWorkout, Workout, WorkoutPatch } from './types';

const num = (v: unknown) => (typeof v === 'number' ? v : null);

// Specs 004/005: users/{uid}/workouts. Both SDKs store a JS Date as a
// Firestore timestamp. Writes return Firestore's promise; callers don't
// wait on it, so the app keeps working offline.
export function createWorkoutRepository(fs: FirestoreFns) {
  const ref = (uid: string, id: string) => fs.doc(fs.db, 'users', uid, 'workouts', id);

  return {
    subscribe(uid: string, onChange: (list: Workout[]) => void, onError: (e: unknown) => void) {
      return fs.onSnapshot(
        fs.collection(fs.db, 'users', uid, 'workouts'),
        (snap) => {
          const list = snap.docs.map((d): Workout => {
            const data = d.data({ serverTimestamps: 'estimate' });
            return {
              id: d.id,
              profileId: String(data.profileId ?? ''),
              exerciseId: String(data.exerciseId ?? ''),
              date: toDate(data.date) ?? new Date(0),
              weight: num(data.weight),
              reps: num(data.reps),
              series: num(data.series),
              distance: num(data.distance),
              isIndoor: typeof data.isIndoor === 'boolean' ? data.isIndoor : null,
              seconds: num(data.seconds),
            };
          });
          onChange(list.sort((a, b) => b.date.getTime() - a.date.getTime()));
        },
        onError,
      );
    },

    create(uid: string, id: string, workout: NewWorkout) {
      return fs.setDoc(ref(uid, id), {
        ...workout,
        createdAt: fs.serverTimestamp(),
        updatedAt: fs.serverTimestamp(),
      });
    },

    update(uid: string, id: string, patch: WorkoutPatch) {
      return fs.updateDoc(ref(uid, id), { ...patch, updatedAt: fs.serverTimestamp() });
    },

    delete: (uid: string, id: string) => fs.deleteDoc(ref(uid, id)),
  };
}

export type WorkoutRepository = ReturnType<typeof createWorkoutRepository>;
