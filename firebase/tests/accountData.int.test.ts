// Spec 001, criterion 8 against the real emulators: deleting an account's
// data leaves nothing under users/{uid} in Firestore or Storage, and
// touches no one else's. Uses the same core as the web/native wiring.
import { initializeTestEnvironment, RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { readFileSync } from 'node:fs';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import { deleteObject, listAll, ref, uploadString } from 'firebase/storage';

import { createAccountData } from '../../src/auth/accountDataCore';

let testEnv: RulesTestEnvironment;

beforeAll(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: 'demo-top-weight',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
    storage: { rules: readFileSync('storage.rules', 'utf8') },
  });
});

afterAll(async () => {
  await testEnv.cleanup();
});

afterEach(async () => {
  await testEnv.clearFirestore();
  await testEnv.clearStorage();
});

async function seed(uid: string) {
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'users', uid), { email: `${uid}@x.y` });
    await setDoc(doc(db, 'users', uid, 'profiles', 'p1'), { name: 'Ana' });
    await setDoc(doc(db, 'users', uid, 'exercises', 'e1'), { name: 'Run' });
    for (let i = 0; i < 3; i++) {
      await setDoc(doc(db, 'users', uid, 'workouts', `w${i}`), { reps: i });
    }
    await uploadString(ref(ctx.storage(), `users/${uid}/profiles/p1.jpg`), 'jpeg');
  });
}

function accountDataFor(uid: string) {
  const ctx = testEnv.authenticatedContext(uid);
  return createAccountData(
    {
      db: ctx.firestore(),
      doc,
      collection,
      getDoc,
      getDocs,
      setDoc,
      writeBatch,
      serverTimestamp,
    } as never,
    { storage: ctx.storage(), ref, listAll, deleteObject } as never,
  );
}

async function countFor(uid: string) {
  let docs = 0;
  let files = 0;
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    docs += (await getDoc(doc(db, 'users', uid))).exists() ? 1 : 0;
    for (const name of ['profiles', 'exercises', 'workouts']) {
      docs += (await getDocs(collection(db, 'users', uid, name))).size;
    }
    files = (await listAll(ref(ctx.storage(), `users/${uid}/profiles`))).items.length;
  });
  return { docs, files };
}

describe('account data on the emulators', () => {
  it('deletes all of the account’s documents and files and nobody else’s', async () => {
    await seed('alice');
    await seed('bob');
    expect(await countFor('alice')).toEqual({ docs: 6, files: 1 });

    const account = accountDataFor('alice');
    await account.deleteUserData('alice');
    await account.deleteUserFiles('alice');

    expect(await countFor('alice')).toEqual({ docs: 0, files: 0 });
    expect(await countFor('bob')).toEqual({ docs: 6, files: 1 });
  });

  it('creates users/{uid} on first sign-in and leaves it alone after', async () => {
    const account = accountDataFor('carol');
    await account.ensureUserDoc({ uid: 'carol', email: 'carol@x.y', lastSignInAt: null });
    let first: unknown;
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      first = (await getDoc(doc(ctx.firestore(), 'users', 'carol'))).data();
    });
    expect(first).toMatchObject({ email: 'carol@x.y' });

    await account.ensureUserDoc({ uid: 'carol', email: 'changed@x.y', lastSignInAt: null });
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      const again = (await getDoc(doc(ctx.firestore(), 'users', 'carol'))).data();
      expect(again).toEqual(first);
    });
  });
});
