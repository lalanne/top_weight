// Spec 003, criteria 2, 5 and 6 at the store level.
import { createExercisesStore } from '../exercisesStore';
import type { Exercise } from '../types';

function setup() {
  let emit: (list: Exercise[]) => void = () => {};
  const repo = {
    subscribe: jest.fn((_uid: string, onChange: typeof emit) => {
      emit = onChange;
      return jest.fn();
    }),
    create: jest.fn(async () => {}),
    update: jest.fn(async () => {}),
    countWorkouts: jest.fn(async () => 2),
    delete: jest.fn(async () => {}),
  };
  const useStore = createExercisesStore({ repo: repo as never, newId: () => 'e-new' });
  return { useStore, repo, emit: (l: Exercise[]) => emit(l) };
}

describe('exercisesStore', () => {
  it('syncs exercises while started', () => {
    const { useStore, emit } = setup();
    useStore.getState().start('u1');
    const run: Exercise = { id: 'e1', name: 'Run', type: 'distance', createdAt: null };
    emit([run]);
    expect(useStore.getState()).toMatchObject({ loaded: true, exercises: [run] });
    useStore.getState().stop();
    expect(useStore.getState().exercises).toEqual([]);
  });

  it('adds an exercise with a trimmed name and its type (criterion 5)', async () => {
    const { useStore, repo } = setup();
    useStore.getState().start('u1');
    await expect(
      useStore.getState().addExercise({ name: ' Run ', type: 'distance' }),
    ).resolves.toBe('e-new');
    expect(repo.create).toHaveBeenCalledWith('u1', 'e-new', { name: 'Run', type: 'distance' });
  });

  it('refuses a blank name (criterion 2)', async () => {
    const { useStore, repo } = setup();
    useStore.getState().start('u1');
    await expect(useStore.getState().addExercise({ name: '', type: 'timed' })).rejects.toThrow();
    expect(repo.create).not.toHaveBeenCalled();
  });

  it('edits name and type', async () => {
    const { useStore, repo } = setup();
    useStore.getState().start('u1');
    await useStore.getState().updateExercise('e1', { name: 'Plank', type: 'timed' });
    expect(repo.update).toHaveBeenCalledWith('u1', 'e1', { name: 'Plank', type: 'timed' });
  });

  it('counts and deletes an exercise with its workouts (criterion 6)', async () => {
    const { useStore, repo } = setup();
    useStore.getState().start('u1');
    await expect(useStore.getState().countWorkouts('e1')).resolves.toBe(2);
    await useStore.getState().deleteExercise('e1');
    expect(repo.delete).toHaveBeenCalledWith('u1', 'e1');
  });

  it('refuses writes when not started (no signed-in account)', async () => {
    const { useStore, repo } = setup();
    await expect(
      useStore.getState().addExercise({ name: 'Run', type: 'distance' }),
    ).rejects.toThrow();
    expect(repo.create).not.toHaveBeenCalled();
  });
});
