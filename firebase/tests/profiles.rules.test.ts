// Spec 003, criterion 8: profiles are the owner's and well-formed.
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
const ref = (uid: string, id = 'p1', owner = 'alice') =>
  doc(db(uid), 'users', owner, 'profiles', id);
const valid = () => ({
  name: 'Ana',
  avatarIcon: 'star',
  photoPath: null,
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp(),
});

describe('users/{uid}/profiles', () => {
  it('lets the owner create, read, update and delete a valid profile', async () => {
    await assertSucceeds(setDoc(ref('alice'), valid()));
    await assertSucceeds(getDoc(ref('alice')));
    await assertSucceeds(
      updateDoc(ref('alice'), {
        photoPath: 'users/alice/profiles/p1.jpg',
        updatedAt: serverTimestamp(),
      }),
    );
    await assertSucceeds(updateDoc(ref('alice'), { name: 'Ana B', updatedAt: serverTimestamp() }));
    await assertSucceeds(deleteDoc(ref('alice')));
  });

  it('denies other accounts and unauthenticated clients', async () => {
    await assertSucceeds(setDoc(ref('alice'), valid()));
    await assertFails(getDoc(ref('bob')));
    await assertFails(setDoc(ref('bob', 'p2'), valid()));
    await assertFails(deleteDoc(ref('bob')));
    const anon = testEnv.unauthenticatedContext().firestore();
    await assertFails(getDoc(doc(anon, 'users', 'alice', 'profiles', 'p1')));
  });

  it.each([
    ['a blank name', { name: '   ' }],
    ['an empty name', { name: '' }],
    ['a name over 50 characters', { name: 'a'.repeat(51) }],
    ['a non-string name', { name: 42 }],
    ['an unknown avatar icon', { avatarIcon: 'unicorn' }],
    ['a photo path for another profile', { photoPath: 'users/alice/profiles/p2.jpg' }],
    ['a photo path in another account', { photoPath: 'users/bob/profiles/p1.jpg' }],
    ['a client-chosen createdAt', { createdAt: new Date(0) }],
    ['an extra field', { age: 9 }],
  ])('rejects %s', async (_label, patch) => {
    await assertFails(setDoc(ref('alice'), { ...valid(), ...patch }));
  });

  it('accepts every preset avatar and no avatar', async () => {
    const icons = [
      'person',
      'personCircle',
      'run',
      'strength',
      'dumbbell',
      'heart',
      'star',
      'bolt',
      'flame',
      'trophy',
      null,
    ];
    for (const [i, avatarIcon] of icons.entries()) {
      await assertSucceeds(setDoc(ref('alice', `p${i}`), { ...valid(), avatarIcon }));
    }
  });

  it('keeps createdAt fixed on update', async () => {
    await assertSucceeds(setDoc(ref('alice'), valid()));
    await assertFails(updateDoc(ref('alice'), { createdAt: serverTimestamp() }));
    await assertFails(updateDoc(ref('alice'), { name: '' }));
  });
});
