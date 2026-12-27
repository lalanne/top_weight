// Spec 004, criterion 9: workouts are the owner's and well-formed.
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { readFileSync } from 'node:fs';
import { deleteDoc, doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';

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

const db = (uid: string) => testEnv.authenticatedContext(uid).firestore();
const ref = (uid: string, id = 'w1') => doc(db(uid), 'users', 'alice', 'workouts', id);
const strength = () => ({
  profileId: 'p1',
  exerciseId: 'e1',
  date: new Date('2026-12-27T10:00:00Z'),
  weight: 40,
  reps: 10,
  series: 3,
  distance: null,
  isIndoor: null,
  seconds: null,
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp(),
});

describe('users/{uid}/workouts', () => {
  it('lets the owner write, read, update and delete a workout', async () => {
    await assertSucceeds(setDoc(ref('alice'), strength()));
    await assertSucceeds(getDoc(ref('alice')));
    await assertSucceeds(updateDoc(ref('alice'), { reps: 12, updatedAt: serverTimestamp() }));
    await assertSucceeds(deleteDoc(ref('alice')));
  });

  it('accepts each type’s shape', async () => {
    const base = {
      weight: null,
      reps: null,
      series: null,
      distance: null,
      isIndoor: null,
      seconds: null,
    };
    const shapes = [
      { distance: 5.2, isIndoor: true },
      { reps: 12, series: 2 },
      { seconds: 45, series: 3 },
    ];
    for (const [i, shape] of shapes.entries()) {
      await assertSucceeds(setDoc(ref('alice', `w${i}`), { ...strength(), ...base, ...shape }));
    }
  });

  it('denies other accounts and unauthenticated clients', async () => {
    await assertSucceeds(setDoc(ref('alice'), strength()));
    await assertFails(getDoc(ref('bob')));
    await assertFails(setDoc(ref('bob', 'w2'), strength()));
    await assertFails(deleteDoc(ref('bob')));
    const anon = testEnv.unauthenticatedContext().firestore();
    await assertFails(getDoc(doc(anon, 'users', 'alice', 'workouts', 'w1')));
  });

  it.each([
    ['a missing profileId', { profileId: undefined }],
    ['an empty profileId', { profileId: '' }],
    ['a numeric exerciseId', { exerciseId: 7 }],
    ['a negative weight', { weight: -1 }],
    ['a negative distance', { distance: -0.1 }],
    ['a string reps', { reps: '10' }],
    ['a non-boolean isIndoor', { isIndoor: 'yes' }],
    ['a string date', { date: '2026-12-27' }],
    ['a missing date', { date: undefined }],
    ['an extra field', { notes: 'x' }],
    ['a client-chosen createdAt', { createdAt: new Date(0) }],
  ])('rejects %s', async (_label, patch) => {
    const data: Record<string, unknown> = { ...strength(), ...patch };
    Object.keys(data).forEach((k) => data[k] === undefined && delete data[k]);
    await assertFails(setDoc(ref('alice'), data));
  });

  it('accepts the edit sheet’s update: new date and every field (spec 005)', async () => {
    await assertSucceeds(setDoc(ref('alice'), strength()));
    await assertSucceeds(
      updateDoc(ref('alice'), {
        date: new Date('2026-12-26T20:00:00Z'),
        weight: 42.5,
        reps: 11,
        series: 3,
        distance: null,
        isIndoor: null,
        seconds: null,
        updatedAt: serverTimestamp(),
      }),
    );
    await assertFails(updateDoc(ref('alice'), { profileId: '', updatedAt: serverTimestamp() }));
  });

  it('keeps createdAt fixed and the fields valid on update', async () => {
    await assertSucceeds(setDoc(ref('alice'), strength()));
    await assertFails(updateDoc(ref('alice'), { createdAt: serverTimestamp() }));
    await assertFails(updateDoc(ref('alice'), { weight: -5, updatedAt: serverTimestamp() }));
  });
});
