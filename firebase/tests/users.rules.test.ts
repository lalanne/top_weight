// Scaffold baseline for spec 001 criterion 9: data under users/{uid} is
// private to that account. Runs against the local emulator only.
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { readFileSync } from 'node:fs';
import { doc, getDoc, setDoc } from 'firebase/firestore';

let testEnv: RulesTestEnvironment;

const ALICE = 'alice';
const BOB = 'bob';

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

const db = (uid: string) => testEnv.authenticatedContext(uid).firestore();

describe('users/{uid}', () => {
  it('lets the owner write and read their user doc', async () => {
    await assertSucceeds(setDoc(doc(db(ALICE), 'users', ALICE), { createdAt: 1 }));
    await assertSucceeds(getDoc(doc(db(ALICE), 'users', ALICE)));
  });

  it('lets the owner read nested documents', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users', ALICE, 'workouts', 'w1'), { reps: 10 });
    });
    await assertSucceeds(getDoc(doc(db(ALICE), 'users', ALICE, 'workouts', 'w1')));
  });

  it('denies writes to collections the app does not use', async () => {
    await assertFails(setDoc(doc(db(ALICE), 'users', ALICE, 'notes', 'n1'), { a: 1 }));
  });

  it("denies another account access to someone's data", async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users', ALICE, 'workouts', 'w1'), { reps: 10 });
    });
    await assertFails(getDoc(doc(db(BOB), 'users', ALICE)));
    await assertFails(getDoc(doc(db(BOB), 'users', ALICE, 'workouts', 'w1')));
    await assertFails(setDoc(doc(db(BOB), 'users', ALICE, 'workouts', 'w2'), { reps: 1 }));
  });

  it('denies unauthenticated access', async () => {
    const anon = testEnv.unauthenticatedContext().firestore();
    await assertFails(getDoc(doc(anon, 'users', ALICE)));
    await assertFails(setDoc(doc(anon, 'users', ALICE, 'workouts', 'w1'), { reps: 1 }));
  });

  it('denies everything outside users/', async () => {
    await assertFails(setDoc(doc(db(ALICE), 'public', 'x'), { a: 1 }));
  });
});
