import { useAuthStore } from '../auth/store';
import { firestoreFns } from '../data/firestore';
import { WRITE_ERROR } from '../data/syncedStore';
import { createExerciseRepository } from '../exercises/exerciseRepository';
import { useExercisesStore } from '../exercises/store';
import { createProfileRepository } from '../profiles/profileRepository';
import { photoStorage } from '../profiles/photoStorage';
import { useProfilesStore } from '../profiles/store';
import { useWorkoutsStore } from '../workouts/store';
import { createWorkoutRepository } from '../workouts/workoutRepository';
import { importLegacyData, type ImportResult } from './importLegacyData';
import { preparePhoto } from './legacyStore';
import type { LegacyData } from './readLegacyStore';

// Spec 012: runs the import for the signed-in account against what the
// live stores already hold, so matching by id and name sees everything.
export async function runImport(data: LegacyData): Promise<ImportResult> {
  const uid = useAuthStore.getState().user?.uid;
  if (!uid) throw new Error('No signed-in account.');
  const profiles = useProfilesStore.getState();
  const exercises = useExercisesStore.getState();
  const workouts = useWorkoutsStore.getState();
  if (!profiles.loaded || !exercises.loaded || !workouts.loaded) {
    throw new Error('Your data is still loading.');
  }

  return importLegacyData(data, {
    uid,
    existing: {
      profiles: profiles.profiles.map(({ id, name, photoPath }) => ({ id, name, photoPath })),
      exercises: exercises.exercises.map(({ id, name, type }) => ({ id, name, type })),
      workoutIds: workouts.workouts.map((w) => w.id),
    },
    profiles: createProfileRepository(firestoreFns),
    exercises: createExerciseRepository(firestoreFns),
    workouts: createWorkoutRepository(firestoreFns),
    photos: photoStorage,
    preparePhoto,
    onWriteError: () => useWorkoutsStore.setState({ error: WRITE_ERROR }),
  });
}
