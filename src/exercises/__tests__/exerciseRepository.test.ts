// Spec 003, criteria 5, 6, 7 at the repository level.
import { fakeTs, makeFakeFirestore, SERVER_TS } from '../../data/__tests__/helpers/fakeFirestore';
import { createExerciseRepository } from '../exerciseRepository';

function setup() {
  const f = makeFakeFirestore();
  return { ...f, repo: createExerciseRepository(f.fs as never) };
}

describe('exerciseRepository', () => {
  it('creates users/{uid}/exercises/{id} with exactly the spec fields', async () => {
    const { repo, writes } = setup();
    await repo.create('u1', 'e1', { name: 'Run', type: 'distance' });
    expect(writes).toEqual([
      {
        op: 'set',
        path: 'users/u1/exercises/e1',
        data: { name: 'Run', type: 'distance', createdAt: SERVER_TS, updatedAt: SERVER_TS },
      },
    ]);
  });

  it('updates name and type', async () => {
    const { repo, writes } = setup();
    await repo.create('u1', 'e1', { name: 'Run', type: 'distance' });
    await repo.update('u1', 'e1', { name: 'Treadmill', type: 'timed' });
    expect(writes[1].data).toEqual({ name: 'Treadmill', type: 'timed', updatedAt: SERVER_TS });
  });

  it('streams exercises newest first and reads unknown types as strength (criterion 7)', () => {
    const { repo, docs } = setup();
    docs.set('users/u1/exercises/a', { name: 'Plank', type: 'timed', createdAt: fakeTs(1) });
    docs.set('users/u1/exercises/b', { name: 'Odd', type: 'yoga', createdAt: fakeTs(2) });
    const cb = jest.fn();
    repo.subscribe('u1', cb, jest.fn());
    expect(cb).toHaveBeenCalledWith([
      { id: 'b', name: 'Odd', type: 'strength', createdAt: new Date(2) },
      { id: 'a', name: 'Plank', type: 'timed', createdAt: new Date(1) },
    ]);
  });

  it('counts and deletes an exercise’s workouts with it (criterion 6)', async () => {
    const { repo, docs } = setup();
    docs.set('users/u1/exercises/e1', { name: 'Run' });
    docs.set('users/u1/workouts/w1', { exerciseId: 'e1' });
    docs.set('users/u1/workouts/w2', { exerciseId: 'e2' });
    await expect(repo.countWorkouts('u1', 'e1')).resolves.toBe(1);
    await repo.delete('u1', 'e1');
    expect([...docs.keys()].sort()).toEqual(['users/u1/workouts/w2']);
  });
});
