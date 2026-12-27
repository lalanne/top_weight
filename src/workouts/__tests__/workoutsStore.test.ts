// Spec 004, criteria 1 and 7 at the store level.
import { createWorkoutsStore } from '../workoutsStore';

const workout = {
  profileId: 'p1',
  exerciseId: 'e1',
  date: new Date(0),
  weight: 40,
  reps: 10,
  series: 3,
  distance: null,
  isIndoor: null,
  seconds: null,
};

function setup() {
  let emit: (list: unknown[]) => void = () => {};
  let fail: (e: unknown) => void = () => {};
  const unsubscribe = jest.fn();
  const repo = {
    create: jest.fn(async () => {}),
    update: jest.fn(async () => {}),
    delete: jest.fn(async () => {}),
    subscribe: jest.fn((_uid: string, onChange: typeof emit, onError: typeof fail) => {
      emit = onChange;
      fail = onError;
      return unsubscribe;
    }),
  };
  const useStore = createWorkoutsStore({ repo: repo as never, newId: () => 'w-new' });
  return {
    useStore,
    repo,
    unsubscribe,
    emit: (l: unknown[]) => emit(l),
    fail: (e: unknown) => fail(e),
  };
}

const flush = () => new Promise((r) => setTimeout(r, 0));

describe('workoutsStore', () => {
  it('adds a workout for the signed-in account', () => {
    const { useStore, repo } = setup();
    useStore.getState().start('u1');
    expect(useStore.getState().addWorkout(workout)).toBe('w-new');
    expect(repo.create).toHaveBeenCalledWith('u1', 'w-new', workout);
  });

  it('returns at once, without waiting for the server (offline)', () => {
    const { useStore, repo } = setup();
    repo.create.mockReturnValueOnce(new Promise(() => {}));
    useStore.getState().start('u1');
    expect(useStore.getState().addWorkout(workout)).toBe('w-new');
  });

  it('reports a write the server rejects (criterion 7)', async () => {
    const { useStore, repo } = setup();
    repo.create.mockRejectedValueOnce({ code: 'permission-denied' });
    useStore.getState().start('u1');
    useStore.getState().addWorkout(workout);
    await flush();
    expect(useStore.getState().error).toBe(
      'Could not save. Something went wrong. Please try again.',
    );
    useStore.getState().clearError();
    expect(useStore.getState().error).toBeNull();
  });

  it('throws when no account is signed in', () => {
    const { useStore, repo } = setup();
    expect(() => useStore.getState().addWorkout(workout)).toThrow();
    expect(repo.create).not.toHaveBeenCalled();
    useStore.getState().start('u1');
    useStore.getState().stop();
    expect(() => useStore.getState().addWorkout(workout)).toThrow();
  });

  it('keeps the live list while started and clears it on stop (spec 005)', () => {
    const { useStore, repo, unsubscribe, emit } = setup();
    useStore.getState().start('u1');
    expect(repo.subscribe).toHaveBeenCalledWith('u1', expect.any(Function), expect.any(Function));
    expect(useStore.getState().loaded).toBe(false);
    emit([{ id: 'w1' }]);
    expect(useStore.getState()).toMatchObject({ workouts: [{ id: 'w1' }], loaded: true });
    useStore.getState().stop();
    expect(unsubscribe).toHaveBeenCalled();
    expect(useStore.getState()).toMatchObject({ workouts: [], loaded: false });
  });

  it('reports a failed subscription', () => {
    const { useStore, fail } = setup();
    useStore.getState().start('u1');
    fail(new Error('denied'));
    expect(useStore.getState().error).toBe("Couldn't load your data. Please try again.");
  });

  it('updates and deletes without waiting, reporting rejections (spec 005)', async () => {
    const { useStore, repo } = setup();
    useStore.getState().start('u1');
    const patch = { date: new Date(0), reps: 12 };
    useStore.getState().updateWorkout('w1', patch);
    expect(repo.update).toHaveBeenCalledWith('u1', 'w1', patch);
    useStore.getState().deleteWorkout('w1');
    expect(repo.delete).toHaveBeenCalledWith('u1', 'w1');
    repo.delete.mockRejectedValueOnce({ code: 'permission-denied' });
    useStore.getState().deleteWorkout('w2');
    await flush();
    expect(useStore.getState().error).toBe("Couldn't save your change. Please try again.");
  });
});
