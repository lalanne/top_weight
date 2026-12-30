import type { ExerciseRepository } from '../exercises/exerciseRepository';
import type { ExerciseType } from '../exercises/exerciseType';
import { profilePhotoPath, type ProfileRepository } from '../profiles/profileRepository';
import type { PhotoStorage } from '../profiles/photoStorageTypes';
import type { WorkoutRepository } from '../workouts/workoutRepository';
import type { LegacyData } from './readLegacyStore';

// Spec 012: writes the old store into the signed-in account through the
// app's own repositories, so the Firestore rules apply unchanged.
// Matching existing data by id, then by name (and type for exercises),
// means a second run, or a second phone, adds no duplicates.

export type ImportDeps = {
  uid: string;
  existing: {
    profiles: { id: string; name: string; photoPath: string | null }[];
    exercises: { id: string; name: string; type: ExerciseType }[];
    workoutIds: string[];
  };
  profiles: Pick<ProfileRepository, 'create' | 'update'>;
  exercises: Pick<ExerciseRepository, 'create'>;
  workouts: Pick<WorkoutRepository, 'create'>;
  photos: Pick<PhotoStorage, 'upload'>;
  /** Writes the old JPEG to a file, shrunk like spec 003's photos; returns its URI. */
  preparePhoto(bytes: Uint8Array): Promise<string>;
  /** A write the server rejected (writes aren't awaited, as elsewhere). */
  onWriteError(error: unknown): void;
};

export type ImportResult = {
  profiles: number;
  exercises: number;
  workouts: number;
  skippedWorkouts: number;
  photos: number;
  failedPhotos: number;
};

const key = (name: string) => name.trim().toLowerCase();

export async function importLegacyData(data: LegacyData, deps: ImportDeps): Promise<ImportResult> {
  const { uid, existing } = deps;
  const track = (write: Promise<unknown>) => {
    write.catch(deps.onWriteError);
  };
  const result: ImportResult = {
    profiles: 0,
    exercises: 0,
    workouts: 0,
    skippedWorkouts: data.skippedWorkouts,
    photos: 0,
    failedPhotos: 0,
  };

  // Old id → id in the account.
  const profileIds = new Map<string, string>();
  const profileById = new Map(existing.profiles.map((p) => [p.id, p]));
  const profileByName = new Map(existing.profiles.map((p) => [key(p.name), p]));
  const needsPhoto: { id: string; photo: Uint8Array }[] = [];

  for (const p of data.profiles) {
    const match = profileById.get(p.id) ?? profileByName.get(key(p.name));
    if (match) {
      profileIds.set(p.id, match.id);
      if (p.photo && !match.photoPath) needsPhoto.push({ id: match.id, photo: p.photo });
      continue;
    }
    track(deps.profiles.create(uid, p.id, { name: p.name, avatarIcon: p.avatarIcon }));
    const created = { id: p.id, name: p.name, photoPath: null };
    profileById.set(p.id, created);
    profileByName.set(key(p.name), created);
    profileIds.set(p.id, p.id);
    result.profiles++;
    if (p.photo) needsPhoto.push({ id: p.id, photo: p.photo });
  }

  const exerciseIds = new Map<string, string>();
  const exerciseById = new Map(existing.exercises.map((e) => [e.id, e]));
  const exerciseKey = (name: string, type: ExerciseType) => `${type}:${key(name)}`;
  const exerciseByName = new Map(existing.exercises.map((e) => [exerciseKey(e.name, e.type), e]));

  for (const e of data.exercises) {
    const match = exerciseById.get(e.id) ?? exerciseByName.get(exerciseKey(e.name, e.type));
    if (match) {
      exerciseIds.set(e.id, match.id);
      continue;
    }
    track(deps.exercises.create(uid, e.id, { name: e.name, type: e.type }));
    exerciseById.set(e.id, e);
    exerciseByName.set(exerciseKey(e.name, e.type), e);
    exerciseIds.set(e.id, e.id);
    result.exercises++;
  }

  const workoutIds = new Set(existing.workoutIds);
  for (const { id, ...w } of data.workouts) {
    if (workoutIds.has(id)) continue;
    const profileId = profileIds.get(w.profileId);
    const exerciseId = exerciseIds.get(w.exerciseId);
    if (!profileId || !exerciseId) {
      result.skippedWorkouts++;
      continue;
    }
    track(deps.workouts.create(uid, id, { ...w, profileId, exerciseId }));
    workoutIds.add(id);
    result.workouts++;
  }

  // Photos last: they need the network, and a failure mustn't hold back
  // the data. "Import again" retries the ones that failed.
  for (const { id, photo } of needsPhoto) {
    const path = profilePhotoPath(uid, id);
    try {
      await deps.photos.upload(path, await deps.preparePhoto(photo));
    } catch {
      result.failedPhotos++;
      continue;
    }
    track(deps.profiles.update(uid, id, { photoPath: path }));
    result.photos++;
  }

  return result;
}
