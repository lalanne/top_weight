import { create } from 'zustand';

import { LOAD_ERROR, requireUid, track } from '../data/syncedStore';
import type { NewWorkout, Workout, WorkoutPatch } from './types';
import type { WorkoutRepository } from './workoutRepository';

export const SAVE_ERROR = 'Could not save. Something went wrong. Please try again.';

export type WorkoutsStore = {
  /** All of the account's workouts, newest date first. */
  workouts: Workout[];
  loaded: boolean;
  error: string | null;
  start(uid: string): void;
  stop(): void;
  /** Writes to the local cache and returns at once (works offline). */
  addWorkout(workout: NewWorkout): string;
  updateWorkout(id: string, patch: WorkoutPatch): void;
  deleteWorkout(id: string): void;
  clearError(): void;
};

type Deps = { repo: WorkoutRepository; newId: () => string };

export function createWorkoutsStore({ repo, newId }: Deps) {
  let uid: string | null = null;
  let unsubscribe: (() => void) | null = null;

  return create<WorkoutsStore>()((set, get) => {
    const setError = (error: string) => set({ error });
    return {
      workouts: [],
      loaded: false,
      error: null,

      start(nextUid) {
        get().stop();
        uid = nextUid;
        unsubscribe = repo.subscribe(
          nextUid,
          (workouts) => set({ workouts, loaded: true }),
          () => setError(LOAD_ERROR),
        );
      },

      stop() {
        unsubscribe?.();
        unsubscribe = null;
        uid = null;
        set({ workouts: [], loaded: false, error: null });
      },

      addWorkout(workout) {
        const owner = requireUid(uid);
        const id = newId();
        repo.create(owner, id, workout).catch(() => setError(SAVE_ERROR));
        return id;
      },

      updateWorkout(id, patch) {
        track(repo.update(requireUid(uid), id, patch), setError);
      },

      deleteWorkout(id) {
        track(repo.delete(requireUid(uid), id), setError);
      },

      clearError: () => set({ error: null }),
    };
  });
}
