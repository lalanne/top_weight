import { COLLECTIONS, planMigration, type AccountPlan, type SupabaseData } from './planMigration';

// The parts of firebase-admin the migration uses, so a test can wrap them.
type DocRef = unknown;
export type AdminDb = {
  doc(path: string): DocRef;
  batch(): { set(ref: DocRef, data: object): unknown; commit(): Promise<unknown> };
  getAll(...refs: DocRef[]): Promise<{ exists: boolean }[]>;
};
export type AdminAuth = {
  getUserByEmail(email: string): Promise<{ uid: string }>;
  createUser(props: { email: string }): Promise<{ uid: string }>;
};

type Options = {
  data: SupabaseData;
  auth: AdminAuth;
  db: AdminDb;
  /** false (the default in the CLI) is a dry run: nothing is written. */
  apply: boolean;
  log: (line: string) => void;
  batchSize?: number;
};

const isNotFound = (e: unknown) => (e as { code?: string })?.code === 'auth/user-not-found';

async function findUid(auth: AdminAuth, email: string): Promise<string | null> {
  try {
    return (await auth.getUserByEmail(email)).uid;
  } catch (e) {
    if (isNotFound(e)) return null;
    throw e;
  }
}

function describe(a: AccountPlan) {
  const s = a.skipped;
  return (
    `${a.email}: profiles ${a.profiles.length}, exercises ${a.exercises.length}, workouts ${a.workouts.length}` +
    `\n  skipped: deleted profiles ${s.deletedProfiles}, deleted exercises ${s.deletedExercises}, ` +
    `deleted workouts ${s.deletedWorkouts}, workouts of a deleted profile ${s.workoutsOfDeletedProfile}, ` +
    `workouts of a deleted exercise ${s.workoutsOfDeletedExercise}, ` +
    `workouts missing their profile or exercise ${s.workoutsMissingProfileOrExercise}`
  );
}

// Spec 008: plan → (apply: write with set, by Supabase id, so a rerun is
// idempotent) → verify every planned document exists. Returns ok: false on
// any write error or mismatch.
export async function runMigration({ data, auth, db, apply, log, batchSize = 400 }: Options) {
  const { accounts, problems } = planMigration(data);
  problems.forEach((p) => log(`WARNING ${p}`));
  let ok = true;

  for (const account of accounts) {
    log(describe(account));
    const existing = await findUid(auth, account.email);
    if (!apply) {
      log(`  Firebase account: ${existing ? `existing (${existing})` : 'will be created'}`);
      continue;
    }
    const uid = existing ?? (await auth.createUser({ email: account.email })).uid;
    log(`  Firebase account: ${existing ? 'existing' : 'created'} ${uid}`);

    const writes = COLLECTIONS.flatMap((c) =>
      account[c].map((d) => ({ ref: db.doc(`users/${uid}/${c}/${d.id}`), data: d.data })),
    );
    for (let i = 0; i < writes.length; i += batchSize) {
      const batch = db.batch();
      writes.slice(i, i + batchSize).forEach((w) => batch.set(w.ref, w.data));
      try {
        await batch.commit();
      } catch (e) {
        ok = false;
        log(
          `  ERROR writing documents ${i + 1}–${Math.min(i + batchSize, writes.length)}: ${String(e)}`,
        );
      }
    }

    for (const c of COLLECTIONS) {
      const planned = account[c].length;
      const refs = account[c].map((d) => db.doc(`users/${uid}/${c}/${d.id}`));
      const found = refs.length ? (await db.getAll(...refs)).filter((s) => s.exists).length : 0;
      if (found !== planned) {
        ok = false;
        log(`  MISMATCH ${c}: planned ${planned}, found ${found}`);
      }
    }
    if (ok) log('  Verified: every planned document exists.');
  }

  log(
    apply
      ? ok
        ? 'Done.'
        : 'FAILED: see the errors above.'
      : 'Dry run: nothing was written. Run with --apply to write.',
  );
  return { ok, accounts };
}
