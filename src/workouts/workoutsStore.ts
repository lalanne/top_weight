import { create } from 'zustand';

import { requireUid } from '../data/syncedStore';
import type { NewWorkout } from './types';
import type { WorkoutRepository } from './workoutRepository';

export const SAVE_ERROR = 'Could not save. Something went wrong. Please try again.';

export type WorkoutsStore = {
  error: string | null;
  start(uid: string): void;
  stop(): void;
  /** Writes to the local cache and returns at once (works offline). */
  addWorkout(workout: NewWorkout): string;
  clearError(): void;
};

type Deps = { repo: WorkoutRepository; newId: () => string };

export function createWorkoutsStore({ repo, newId }: Deps) {
  let uid: string | null = null;
  return create<WorkoutsStore>()((set) => ({
    error: null,
    start(nextUid) {
      uid = nextUid;
    },
    stop() {
      uid = null;
      set({ error: null });
    },
    addWorkout(workout) {
      const owner = requireUid(uid);
      const id = newId();
      repo.create(owner, id, workout).catch(() => set({ error: SAVE_ERROR }));
      return id;
    },
    clearError: () => set({ error: null }),
  }));
}
