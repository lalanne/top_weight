// Real profiles/exercises stores and repositories over the in-memory fake
// Firestore, for screen tests: a save shows up in every list at once,
// exactly as Firestore's local cache makes it.
import { makeFakeFirestore } from '../../data/__tests__/helpers/fakeFirestore';
import { createExerciseRepository } from '../../exercises/exerciseRepository';
import { createExercisesStore } from '../../exercises/exercisesStore';
import { createProfileRepository } from '../../profiles/profileRepository';
import { createProfilesStore } from '../../profiles/profilesStore';
import { createWorkoutRepository } from '../../workouts/workoutRepository';
import { createWorkoutsStore } from '../../workouts/workoutsStore';

export function makeFakeDataStores() {
  const firestore = makeFakeFirestore();
  let n = 0;
  const newId = () => `id-${++n}`;
  const photos = {
    upload: jest.fn(async () => {}),
    downloadUrl: jest.fn(async (path: string) => `https://cdn/${path}`),
    remove: jest.fn(async () => {}),
  };
  const useProfilesStore = createProfilesStore({
    repo: createProfileRepository(firestore.fs as never),
    photos,
    newId,
  });
  const useExercisesStore = createExercisesStore({
    repo: createExerciseRepository(firestore.fs as never),
    newId,
  });
  const useWorkoutsStore = createWorkoutsStore({
    repo: createWorkoutRepository(firestore.fs as never),
    newId,
  });
  useProfilesStore.getState().start('u1');
  useExercisesStore.getState().start('u1');
  useWorkoutsStore.getState().start('u1');
  return { firestore, photos, useProfilesStore, useExercisesStore, useWorkoutsStore };
}
