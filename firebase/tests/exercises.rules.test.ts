// Spec 003, criterion 8: exercises are the owner's and well-formed.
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
const ref = (uid: string, id = 'e1') => doc(db(uid), 'users', 'alice', 'exercises', id);
const valid = (type = 'strength') => ({
  name: 'Bench press',
  type,
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp(),
});

describe('users/{uid}/exercises', () => {
  it.each(['strength', 'distance', 'repsOnly', 'timed'])(
    'lets the owner write a %s exercise',
    async (type) => {
      await assertSucceeds(setDoc(ref('alice'), valid(type)));
      await assertSucceeds(getDoc(ref('alice')));
    },
  );

  it('lets the owner change name and type, and delete', async () => {
    await assertSucceeds(setDoc(ref('alice'), valid()));
    await assertSucceeds(
      updateDoc(ref('alice'), { name: 'Plank', type: 'timed', updatedAt: serverTimestamp() }),
    );
    await assertSucceeds(deleteDoc(ref('alice')));
  });

  it('denies other accounts', async () => {
    await assertSucceeds(setDoc(ref('alice'), valid()));
    await assertFails(getDoc(ref('bob')));
    await assertFails(setDoc(ref('bob', 'e2'), valid()));
  });

  it.each([
    ['a blank name', { name: ' ' }],
    ['an unknown type', { type: 'yoga' }],
    ['a missing type', { type: undefined }],
    ['an extra field', { notes: 'x' }],
  ])('rejects %s', async (_label, patch) => {
    const data: Record<string, unknown> = { ...valid(), ...patch };
    Object.keys(data).forEach((k) => data[k] === undefined && delete data[k]);
    await assertFails(setDoc(ref('alice'), data));
  });
});
