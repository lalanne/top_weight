// Spec 008, criteria 1, 2, 5, 6, 7 against the Firestore and Auth
// emulators with firebase-admin, as the real run uses. Supabase is only
// read, so its rows come from a fixture.
import { deleteApp, initializeApp, type App } from 'firebase-admin/app';
import { getAuth, type Auth } from 'firebase-admin/auth';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';

import { runMigration } from '../../scripts/migration/runMigration';
import { fixture } from './helpers/supabaseFixture';

const PROJECT = 'demo-top-weight';
let app: App;
let auth: Auth;
let db: Firestore;
let lines: string[];
const log = (line: string) => lines.push(line);

async function clearEmulators() {
  await fetch(
    `http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/${PROJECT}/databases/(default)/documents`,
    { method: 'DELETE' },
  );
  await fetch(
    `http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}/emulator/v1/projects/${PROJECT}/accounts`,
    {
      method: 'DELETE',
    },
  );
}

async function uidOf(email: string) {
  return (await auth.getUserByEmail(email)).uid;
}

async function snapshot() {
  const out: Record<string, unknown> = {};
  for (const email of ['dad@example.com', 'mom@example.com']) {
    const uid = await uidOf(email).catch(() => null);
    if (!uid) continue;
    for (const c of ['profiles', 'exercises', 'workouts']) {
      const docs = await db.collection(`users/${uid}/${c}`).get();
      for (const d of docs.docs) out[`${email}/${c}/${d.id}`] = d.data();
    }
  }
  return out;
}

beforeAll(() => {
  app = initializeApp({ projectId: PROJECT }, 'migration-test');
  auth = getAuth(app);
  db = getFirestore(app);
});
afterAll(async () => {
  await deleteApp(app);
});
beforeEach(async () => {
  lines = [];
  await clearEmulators();
});

describe('migrate from Supabase', () => {
  it('dry run (the default) writes nothing and prints counts (criterion 6)', async () => {
    const result = await runMigration({ data: fixture, auth, db, apply: false, log });
    expect(result.ok).toBe(true);
    expect((await auth.listUsers()).users).toHaveLength(0);
    expect(await snapshot()).toEqual({});
    expect((await db.collectionGroup('workouts').get()).size).toBe(0);
    const out = lines.join('\n');
    expect(out).toMatch(/dad@example\.com.*profiles 2, exercises 4, workouts 4/);
    expect(out).toMatch(/skipped.*deleted workouts 1/);
    expect(out).toMatch(/Dry run: nothing was written/);
  });

  it('writes each account under its Firebase uid with the mapped fields (criterion 1)', async () => {
    const result = await runMigration({ data: fixture, auth, db, apply: true, log });
    expect(result.ok).toBe(true);
    const dad = await uidOf('dad@example.com');
    const mom = await uidOf('mom@example.com');
    expect(dad).not.toBe(mom);

    const profile = (await db.doc(`users/${dad}/profiles/p-ana`).get()).data();
    expect(profile).toMatchObject({ name: 'Ana', avatarIcon: 'run', photoPath: null });
    expect(profile!.createdAt.toDate()).toEqual(new Date('2025-01-01T00:00:00Z'));

    const types = (await db.collection(`users/${dad}/exercises`).get()).docs.map(
      (d) => d.data().type,
    );
    expect(types.sort()).toEqual(['distance', 'repsOnly', 'strength', 'timed']);

    const run = (await db.doc(`users/${dad}/workouts/w-run`).get()).data();
    expect(run).toMatchObject({
      profileId: 'p-ana',
      exerciseId: 'e-run',
      weight: null,
      reps: null,
      series: null,
      distance: 5.2,
      isIndoor: false,
      seconds: null,
    });
    expect(run!.date.toDate()).toEqual(new Date('2025-02-03T10:00:00Z'));

    expect((await db.collection(`users/${mom}/workouts`).get()).size).toBe(1);
    const all = await snapshot();
    expect(Object.keys(all).filter((k) => k.includes('deleted'))).toEqual([]);
    expect(lines.join('\n')).toMatch(/Verified/);
  });

  it('uses an existing Firebase account with the same email (criterion 2)', async () => {
    const existing = await auth.createUser({ email: 'mom@example.com' });
    await runMigration({ data: fixture, auth, db, apply: true, log });
    expect((await db.collection(`users/${existing.uid}/profiles`).get()).size).toBe(1);
    const users = (await auth.listUsers()).users.map((u) => u.email).sort();
    expect(users).toEqual(['dad@example.com', 'mom@example.com']);
  });

  it('gives the same result when run twice (criterion 5)', async () => {
    await runMigration({ data: fixture, auth, db, apply: true, log });
    const first = await snapshot();
    const second = await runMigration({ data: fixture, auth, db, apply: true, log });
    expect(second.ok).toBe(true);
    expect(await snapshot()).toEqual(first);
    expect((await auth.listUsers()).users).toHaveLength(2);
  });

  it('reports a write that fails partway and fails the run (criterion 7)', async () => {
    let commits = 0;
    const flaky = new Proxy(db, {
      get(target, prop, receiver) {
        if (prop !== 'batch') return Reflect.get(target, prop, receiver);
        return () => {
          const batch = target.batch();
          const commit = batch.commit.bind(batch);
          batch.commit = async () => {
            commits += 1;
            if (commits === 2) throw new Error('network lost');
            return commit();
          };
          return batch;
        };
      },
    });
    const result = await runMigration({
      data: fixture,
      auth,
      db: flaky,
      apply: true,
      log,
      batchSize: 2,
    });
    expect(result.ok).toBe(false);
    const out = lines.join('\n');
    expect(out).toMatch(/network lost/);
    expect(out).toMatch(/MISMATCH/);
  });
});
