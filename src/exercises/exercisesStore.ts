import { create } from 'zustand';

import { LOAD_ERROR, requireUid, track } from '../data/syncedStore';
import { validateName } from '../data/validateName';
import type { ExerciseRepository } from './exerciseRepository';
import type { Exercise, ExerciseInput } from './types';

export type ExercisesStore = {
  exercises: Exercise[];
  loaded: boolean;
  error: string | null;
  start(uid: string): void;
  stop(): void;
  addExercise(input: ExerciseInput): Promise<string>;
  updateExercise(id: string, input: ExerciseInput): Promise<void>;
  countWorkouts(id: string): Promise<number>;
  deleteExercise(id: string): Promise<void>;
  clearError(): void;
};

type Deps = { repo: ExerciseRepository; newId: () => string };

export function createExercisesStore({ repo, newId }: Deps) {
  let uid: string | null = null;
  let unsubscribe: (() => void) | null = null;

  return create<ExercisesStore>()((set, get) => {
    const setError = (error: string) => set({ error });
    const checked = (input: ExerciseInput): ExerciseInput => {
      const name = validateName(input.name);
      if (!name) throw new Error('A name is required.');
      return { name, type: input.type };
    };

    return {
      exercises: [],
      loaded: false,
      error: null,

      start(nextUid) {
        get().stop();
        uid = nextUid;
        unsubscribe = repo.subscribe(
          nextUid,
          (exercises) => set({ exercises, loaded: true }),
          () => setError(LOAD_ERROR),
        );
      },

      stop() {
        unsubscribe?.();
        unsubscribe = null;
        uid = null;
        set({ exercises: [], loaded: false, error: null });
      },

      async addExercise(input) {
        const owner = requireUid(uid);
        const value = checked(input);
        const id = newId();
        track(repo.create(owner, id, value), setError);
        return id;
      },

      async updateExercise(id, input) {
        track(repo.update(requireUid(uid), id, checked(input)), setError);
      },

      countWorkouts: (id) => repo.countWorkouts(requireUid(uid), id),

      async deleteExercise(id) {
        track(repo.delete(requireUid(uid), id), setError);
      },

      clearError: () => set({ error: null }),
    };
  });
}
