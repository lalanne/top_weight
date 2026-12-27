// Spec 004, criterion 1 at the repository level.
import { fakeTs, makeFakeFirestore, SERVER_TS } from '../../data/__tests__/helpers/fakeFirestore';
import { createWorkoutRepository } from '../workoutRepository';

describe('workoutRepository', () => {
  it('writes users/{uid}/workouts/{id} with exactly the spec fields', async () => {
    const f = makeFakeFirestore();
    const repo = createWorkoutRepository(f.fs as never);
    const date = new Date('2026-12-27T10:00:00Z');
    await repo.create('u1', 'w1', {
      profileId: 'p1',
      exerciseId: 'e1',
      date,
      weight: 40,
      reps: 10,
      series: 3,
      distance: null,
      isIndoor: null,
      seconds: null,
    });
    expect(f.writes).toEqual([
      {
        op: 'set',
        path: 'users/u1/workouts/w1',
        data: {
          profileId: 'p1',
          exerciseId: 'e1',
          date,
          weight: 40,
          reps: 10,
          series: 3,
          distance: null,
          isIndoor: null,
          seconds: null,
          createdAt: SERVER_TS,
          updatedAt: SERVER_TS,
        },
      },
    ]);
  });

  it('subscribes to all workouts, newest date first, with nulls kept', () => {
    const f = makeFakeFirestore();
    f.docs.set('users/u1/workouts/a', {
      profileId: 'p1',
      exerciseId: 'e1',
      date: fakeTs(1000),
      weight: 40,
      reps: 10,
      series: 3,
      distance: null,
      isIndoor: null,
      seconds: null,
      createdAt: fakeTs(1000),
    });
    f.docs.set('users/u1/workouts/b', {
      profileId: 'p2',
      exerciseId: 'e2',
      date: fakeTs(5000),
      distance: 5.2,
      isIndoor: false,
      createdAt: SERVER_TS,
    });
    f.docs.set('users/u2/workouts/c', { profileId: 'x', exerciseId: 'y', date: fakeTs(9) });
    const onChange = jest.fn();
    createWorkoutRepository(f.fs as never).subscribe('u1', onChange, jest.fn());
    const list = onChange.mock.calls[0][0];
    expect(list.map((w: { id: string }) => w.id)).toEqual(['b', 'a']);
    expect(list[0]).toEqual({
      id: 'b',
      profileId: 'p2',
      exerciseId: 'e2',
      date: new Date(5000),
      weight: null,
      reps: null,
      series: null,
      distance: 5.2,
      isIndoor: false,
      seconds: null,
    });
    expect(list[1]).toMatchObject({ weight: 40, reps: 10, series: 3, date: new Date(1000) });
  });

  it('updates the same document with a new updatedAt', async () => {
    const f = makeFakeFirestore();
    f.docs.set('users/u1/workouts/w1', { profileId: 'p1', reps: 10 });
    const repo = createWorkoutRepository(f.fs as never);
    const date = new Date(2000);
    await repo.update('u1', 'w1', { date, reps: 12 });
    expect(f.writes).toEqual([
      {
        op: 'update',
        path: 'users/u1/workouts/w1',
        data: { date, reps: 12, updatedAt: SERVER_TS },
      },
    ]);
  });

  it('deletes one document', async () => {
    const f = makeFakeFirestore();
    f.docs.set('users/u1/workouts/w1', { profileId: 'p1' });
    await createWorkoutRepository(f.fs as never).delete('u1', 'w1');
    expect(f.docs.has('users/u1/workouts/w1')).toBe(false);
    expect(f.writes).toEqual([{ op: 'delete', path: 'users/u1/workouts/w1' }]);
  });
});
