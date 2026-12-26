// Spec 001: the Firestore + Storage side of an account, written once
// against the modular API that both the web SDK and @react-native-firebase
// expose with the same names. accountData.native.ts / .web.ts pass in the
// real functions; tests pass fakes or the emulator SDK.
import type { AccountData, AuthUser } from './types';

/** Every collection stored under users/{uid} (spec 000 data model). */
export const USER_COLLECTIONS = ['profiles', 'exercises', 'workouts'] as const;

// Firestore caps a batch at 500 writes; stay well under it.
const BATCH_SIZE = 400;

type Ref = unknown;

export type FirestoreFns = {
  db: unknown;
  doc(db: unknown, ...path: string[]): Ref;
  collection(db: unknown, ...path: string[]): Ref;
  getDoc(ref: Ref): Promise<{ exists(): boolean }>;
  getDocs(ref: Ref): Promise<{ docs: { ref: Ref }[] }>;
  setDoc(ref: Ref, data: object): Promise<unknown>;
  writeBatch(db: unknown): { delete(ref: Ref): unknown; commit(): Promise<unknown> };
  serverTimestamp(): unknown;
};

type StorageRef = unknown;
export type StorageFns = {
  storage: unknown;
  ref(storage: unknown, path: string): StorageRef;
  listAll(ref: StorageRef): Promise<{ items: StorageRef[]; prefixes: StorageRef[] }>;
  deleteObject(ref: StorageRef): Promise<unknown>;
};

export function createAccountData(fs: FirestoreFns, st: StorageFns): AccountData {
  async function deleteInBatches(refs: Ref[]) {
    for (let i = 0; i < refs.length; i += BATCH_SIZE) {
      const batch = fs.writeBatch(fs.db);
      refs.slice(i, i + BATCH_SIZE).forEach((ref) => batch.delete(ref));
      await batch.commit();
    }
  }

  async function deleteFolder(folder: StorageRef): Promise<void> {
    const { items, prefixes } = await st.listAll(folder);
    await Promise.all(items.map((item) => st.deleteObject(item)));
    for (const prefix of prefixes) await deleteFolder(prefix);
  }

  return {
    async ensureUserDoc(user: AuthUser) {
      const ref = fs.doc(fs.db, 'users', user.uid);
      if ((await fs.getDoc(ref)).exists()) return;
      await fs.setDoc(ref, { email: user.email, createdAt: fs.serverTimestamp() });
    },

    async deleteUserData(uid: string) {
      const refs: Ref[] = [];
      for (const name of USER_COLLECTIONS) {
        const snap = await fs.getDocs(fs.collection(fs.db, 'users', uid, name));
        refs.push(...snap.docs.map((d) => d.ref));
      }
      // The user doc goes last, so a retry after a partial failure still
      // finds the account.
      refs.push(fs.doc(fs.db, 'users', uid));
      await deleteInBatches(refs);
    },

    async deleteUserFiles(uid: string) {
      await deleteFolder(st.ref(st.storage, `users/${uid}`));
    },
  };
}
