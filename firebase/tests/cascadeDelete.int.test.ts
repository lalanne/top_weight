// Spec 003, criterion 6 on the emulator: deleting a profile or exercise
// removes exactly its workouts, through the real repositories and rules.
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
import { createProfileRepository } from '../../src/profiles/profileRepository';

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

function fnsFor(uid: string) {
  return {
    db: testEnv.authenticatedContext(uid).firestore(),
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
  } as never;
}

async function workoutIds() {
  let ids: string[] = [];
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const snap = await getDocs(collection(ctx.firestore(), 'users', 'alice', 'workouts'));
    ids = snap.docs.map((d) => d.id).sort();
  });
  return ids;
}

beforeEach(async () => {
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    const w = (id: string, profileId: string, exerciseId: string) =>
      setDoc(doc(db, 'users', 'alice', 'workouts', id), { profileId, exerciseId, reps: 5 });
    await w('w1', 'dad', 'bench');
    await w('w2', 'dad', 'run');
    await w('w3', 'kid', 'bench');
  });
});

describe('cascade deletes on the emulator', () => {
  it('deletes a profile with exactly its workouts, and counts them first', async () => {
    const repo = createProfileRepository(fnsFor('alice'));
    await repo.create('alice', 'dad', { name: 'Dad', avatarIcon: null });
    await expect(repo.countWorkouts('alice', 'dad')).resolves.toBe(2);
    await repo.delete('alice', 'dad');
    expect(await workoutIds()).toEqual(['w3']);
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      expect(
        (await getDoc(doc(ctx.firestore(), 'users', 'alice', 'profiles', 'dad'))).exists(),
      ).toBe(false);
    });
  });

  it('deletes an exercise with exactly its workouts', async () => {
    const repo = createExerciseRepository(fnsFor('alice'));
    await repo.create('alice', 'bench', { name: 'Bench press', type: 'strength' });
    await expect(repo.countWorkouts('alice', 'bench')).resolves.toBe(2);
    await repo.delete('alice', 'bench');
    expect(await workoutIds()).toEqual(['w2']);
  });

  it('writes documents the rules accept (create, then update)', async () => {
    const repo = createProfileRepository(fnsFor('alice'));
    await repo.create('alice', 'p1', { name: 'Ana', avatarIcon: 'heart' });
    await repo.update('alice', 'p1', { photoPath: 'users/alice/profiles/p1.jpg' });
    await repo.update('alice', 'p1', { name: 'Ana B', avatarIcon: null, photoPath: null });
  });
});
