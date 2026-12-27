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
  const repo = { create: jest.fn(async () => {}) };
  const useStore = createWorkoutsStore({ repo: repo as never, newId: () => 'w-new' });
  return { useStore, repo };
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
});
