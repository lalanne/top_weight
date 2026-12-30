import { readLegacyStore } from '../readLegacyStore';
import { createStore, emptySource } from './helpers/coreDataFixture';

// Spec 012, criteria 1 and 2.
const DAD = 'A1B2C3D4-0000-4000-8000-000000000001';
const KID = 'A1B2C3D4-0000-4000-8000-000000000002';
const BENCH = 'B0000000-0000-4000-8000-000000000001';
const RUN = 'B0000000-0000-4000-8000-000000000002';
const PUSHUPS = 'B0000000-0000-4000-8000-000000000003';
const PLANK = 'B0000000-0000-4000-8000-000000000004';
const W = (n: number) => `C0000000-0000-4000-8000-00000000000${n}`;
const PHOTO = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);

function fullStore() {
  const s = createStore();
  const dad = s.addProfile({ id: DAD, name: '  Dad  ', photo: PHOTO });
  const kid = s.addProfile({ id: KID, name: 'Sofía', symbol: 'figure.run' });
  const bench = s.addExercise({ id: BENCH, name: 'Bench press', type: 'strength' });
  const run = s.addExercise({ id: RUN, name: 'Run', type: 'distance' });
  const push = s.addExercise({ id: PUSHUPS, name: 'Push-ups', type: 'repsOnly' });
  const plank = s.addExercise({ id: PLANK, name: 'Plank', type: 'timed' });
  const day = new Date('2026-05-04T18:30:00.000Z');
  s.addWorkout({ id: W(1), user: dad, exercise: bench, date: day, weight: 80, reps: 8, series: 3 });
  s.addWorkout({ id: W(2), user: kid, exercise: run, date: day, distance: 2.5, isIndoor: true });
  s.addWorkout({ id: W(3), user: kid, exercise: push, date: day, reps: 12, series: 2 });
  s.addWorkout({ id: W(4), user: dad, exercise: plank, date: day, series: 3, seconds: 45 });
  s.addWorkout({ id: W(5), user: dad, exercise: null, date: day, weight: 10, reps: 1, series: 1 });
  return s;
}

describe('readLegacyStore', () => {
  it('reads profiles, exercises and workouts with lower-case ids', async () => {
    const data = await readLegacyStore(fullStore().source());
    expect(data).not.toBeNull();
    expect(data!.profiles).toEqual([
      { id: DAD.toLowerCase(), name: 'Dad', avatarIcon: null, photo: PHOTO },
      { id: KID.toLowerCase(), name: 'Sofía', avatarIcon: 'run', photo: null },
    ]);
    expect(data!.exercises).toEqual([
      { id: BENCH.toLowerCase(), name: 'Bench press', type: 'strength' },
      { id: RUN.toLowerCase(), name: 'Run', type: 'distance' },
      { id: PUSHUPS.toLowerCase(), name: 'Push-ups', type: 'repsOnly' },
      { id: PLANK.toLowerCase(), name: 'Plank', type: 'timed' },
    ]);
  });

  it('converts dates from the 2001 epoch and nulls fields the type does not use', async () => {
    const data = (await readLegacyStore(fullStore().source()))!;
    const date = new Date('2026-05-04T18:30:00.000Z');
    const base = { date };
    expect(data.workouts).toEqual([
      {
        ...base,
        id: W(1).toLowerCase(),
        profileId: DAD.toLowerCase(),
        exerciseId: BENCH.toLowerCase(),
        weight: 80,
        reps: 8,
        series: 3,
        distance: null,
        isIndoor: null,
        seconds: null,
      },
      {
        ...base,
        id: W(2).toLowerCase(),
        profileId: KID.toLowerCase(),
        exerciseId: RUN.toLowerCase(),
        weight: null,
        reps: null,
        series: null,
        distance: 2.5,
        isIndoor: true,
        seconds: null,
      },
      {
        ...base,
        id: W(3).toLowerCase(),
        profileId: KID.toLowerCase(),
        exerciseId: PUSHUPS.toLowerCase(),
        weight: null,
        reps: 12,
        series: 2,
        distance: null,
        isIndoor: null,
        seconds: null,
      },
      {
        ...base,
        id: W(4).toLowerCase(),
        profileId: DAD.toLowerCase(),
        exerciseId: PLANK.toLowerCase(),
        weight: null,
        reps: null,
        series: 3,
        distance: null,
        isIndoor: null,
        seconds: 45,
      },
    ]);
  });

  it('skips and counts workouts whose profile or exercise is missing', async () => {
    const data = (await readLegacyStore(fullStore().source()))!;
    expect(data.skippedWorkouts).toBe(1);
  });

  it('cuts long names to 50 characters and names blank ones', async () => {
    const s = createStore();
    s.addProfile({ id: DAD, name: 'x'.repeat(60) });
    s.addExercise({ id: BENCH, name: '   ' });
    const data = (await readLegacyStore(s.source()))!;
    expect(data.profiles[0].name).toBe('x'.repeat(50));
    expect(data.exercises[0].name).toBe('Exercise');
  });

  it('reads an older store without the exercise type or seconds columns', async () => {
    const s = createStore({ withType: false, withSeconds: false });
    const dad = s.addProfile({ id: DAD, name: 'Dad' });
    const bench = s.addExercise({ id: BENCH, name: 'Bench press' });
    s.addWorkout({
      id: W(1),
      user: dad,
      exercise: bench,
      date: new Date(0),
      weight: 50,
      reps: 5,
      series: 5,
    });
    const data = (await readLegacyStore(s.source()))!;
    expect(data.exercises[0].type).toBe('strength');
    expect(data.workouts[0]).toMatchObject({ weight: 50, reps: 5, series: 5, seconds: null });
  });

  it('returns null for a database without the Swift tables', async () => {
    expect(await readLegacyStore(emptySource())).toBeNull();
  });

  it('returns null for a store with no data', async () => {
    expect(await readLegacyStore(createStore().source())).toBeNull();
  });
});
