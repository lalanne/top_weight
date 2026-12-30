// Spec 012, criterion 6: an old Swift store, read by the real reader and
// written through the real repositories, is accepted by the Firestore
// rules on the emulator, including the photoPath update.
import { initializeTestEnvironment, RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { readFileSync } from 'node:fs';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';

import { createExerciseRepository } from '../../src/exercises/exerciseRepository';
import { importLegacyData } from '../../src/legacyImport/importLegacyData';
import { readLegacyStore } from '../../src/legacyImport/readLegacyStore';
import { createStore } from '../../src/legacyImport/__tests__/helpers/coreDataFixture';
import { createProfileRepository } from '../../src/profiles/profileRepository';
import { createWorkoutRepository } from '../../src/workouts/workoutRepository';

let testEnv: RulesTestEnvironment;

beforeAll(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: 'demo-top-weight',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
  });
});
afterAll(async () => {
  await testEnv.cleanup();
});
afterEach(async () => {
  await testEnv.clearFirestore();
});

const fns = {
  db: null as unknown,
  doc,
  collection,
  query,
  where,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  writeBatch,
  serverTimestamp,
  onSnapshot,
};

async function docs(path: string) {
  let out: Record<string, Record<string, unknown>> = {};
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const snap = await getDocs(collection(ctx.firestore(), 'users', 'alice', path));
    out = Object.fromEntries(snap.docs.map((d) => [d.id, d.data()]));
  });
  return out;
}

function oldStore() {
  const s = createStore();
  const dad = s.addProfile({
    id: 'A1B2C3D4-0000-4000-8000-000000000001',
    name: 'Dad',
    photo: new Uint8Array([0xff, 0xd8, 1]),
  });
  const kid = s.addProfile({
    id: 'A1B2C3D4-0000-4000-8000-000000000002',
    name: 'Sofía',
    symbol: 'figure.run',
  });
  const types = ['strength', 'distance', 'repsOnly', 'timed'];
  const ex = types.map((type, i) =>
    s.addExercise({ id: `B0000000-0000-4000-8000-00000000000${i + 1}`, name: type, type }),
  );
  const date = new Date('2026-05-04T18:30:00.000Z');
  s.addWorkout({
    id: 'C0000000-0000-4000-8000-000000000001',
    user: dad,
    exercise: ex[0],
    date,
    weight: 80,
    reps: 8,
    series: 3,
  });
  s.addWorkout({
    id: 'C0000000-0000-4000-8000-000000000002',
    user: kid,
    exercise: ex[1],
    date,
    distance: 2.5,
    isIndoor: true,
  });
  s.addWorkout({
    id: 'C0000000-0000-4000-8000-000000000003',
    user: kid,
    exercise: ex[2],
    date,
    reps: 12,
    series: 2,
  });
  s.addWorkout({
    id: 'C0000000-0000-4000-8000-000000000004',
    user: dad,
    exercise: ex[3],
    date,
    series: 3,
    seconds: 45,
  });
  return s;
}

describe('importing an old Swift store', () => {
  it('passes the Firestore rules for every document it writes', async () => {
    const data = (await readLegacyStore(oldStore().source()))!;
    const owner = { ...fns, db: testEnv.authenticatedContext('alice').firestore() } as never;
    const writes: Promise<unknown>[] = [];
    const record = <T extends object>(repo: T): T =>
      new Proxy(repo, {
        get: (target, prop) => {
          const fn = (target as Record<string | symbol, unknown>)[prop];
          return typeof fn !== 'function'
            ? fn
            : (...args: unknown[]) => {
                const p = (fn as (...a: unknown[]) => Promise<unknown>)(...args);
                writes.push(p);
                return p;
              };
        },
      });
    const errors: unknown[] = [];

    const result = await importLegacyData(data, {
      uid: 'alice',
      existing: { profiles: [], exercises: [], workoutIds: [] },
      profiles: record(createProfileRepository(owner)),
      exercises: record(createExerciseRepository(owner)),
      workouts: record(createWorkoutRepository(owner)),
      photos: { upload: async () => {} },
      preparePhoto: async () => 'file:///cache/p.jpg',
      onWriteError: (e) => errors.push(e),
    });
    await Promise.all(writes);

    expect(errors).toEqual([]);
    expect(result).toMatchObject({ profiles: 2, exercises: 4, workouts: 4, photos: 1 });
    const profiles = await docs('profiles');
    expect(profiles['a1b2c3d4-0000-4000-8000-000000000001']).toMatchObject({
      name: 'Dad',
      photoPath: 'users/alice/profiles/a1b2c3d4-0000-4000-8000-000000000001.jpg',
    });
    expect(profiles['a1b2c3d4-0000-4000-8000-000000000002']).toMatchObject({ avatarIcon: 'run' });
    expect(Object.keys(await docs('exercises'))).toHaveLength(4);
    const workouts = await docs('workouts');
    expect(workouts['c0000000-0000-4000-8000-000000000002']).toMatchObject({
      distance: 2.5,
      isIndoor: true,
      weight: null,
    });
  });
});
