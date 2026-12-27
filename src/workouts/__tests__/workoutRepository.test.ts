// Spec 004, criterion 1 at the repository level.
import { makeFakeFirestore, SERVER_TS } from '../../data/__tests__/helpers/fakeFirestore';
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
});
