// The modular Firestore functions the data layer uses. The web SDK and
// @react-native-firebase export them with the same names and shapes, so
// each repository is written once against this type; firestore.native.ts
// and firestore.web.ts supply the real ones, tests supply fakes or the
// emulator SDK.
type Ref = unknown;
type Query = unknown;

export type DocSnapshot = {
  id: string;
  ref: Ref;
  data(options?: { serverTimestamps?: 'estimate' }): Record<string, unknown>;
};
export type QuerySnapshot = { size: number; docs: DocSnapshot[] };

export type FirestoreFns = {
  db: unknown;
  doc(db: unknown, ...path: string[]): Ref;
  collection(db: unknown, ...path: string[]): Query;
  query(q: Query, ...constraints: unknown[]): Query;
  where(field: string, op: '==', value: unknown): unknown;
  getDoc(ref: Ref): Promise<{ exists(): boolean }>;
  getDocs(q: Query): Promise<QuerySnapshot>;
  setDoc(ref: Ref, data: object): Promise<unknown>;
  updateDoc(ref: Ref, data: object): Promise<unknown>;
  deleteDoc(ref: Ref): Promise<unknown>;
  writeBatch(db: unknown): { delete(ref: Ref): unknown; commit(): Promise<unknown> };
  serverTimestamp(): unknown;
  onSnapshot(
    q: Query,
    onNext: (snap: QuerySnapshot) => void,
    onError: (error: unknown) => void,
  ): () => void;
};

// Firestore caps a batch at 500 writes; stay well under it.
export const BATCH_SIZE = 400;

export async function deleteInBatches(fs: FirestoreFns, refs: Ref[]) {
  for (let i = 0; i < refs.length; i += BATCH_SIZE) {
    const batch = fs.writeBatch(fs.db);
    refs.slice(i, i + BATCH_SIZE).forEach((ref) => batch.delete(ref));
    await batch.commit();
  }
}

/** Timestamp (either SDK) → Date; null while a server timestamp is pending. */
export function toDate(value: unknown): Date | null {
  if (value instanceof Date) return value;
  const ts = value as { toDate?: () => Date } | null | undefined;
  return ts?.toDate ? ts.toDate() : null;
}

/** Newest first; documents whose createdAt is still pending come first. */
export function byNewest<T extends { createdAt: Date | null }>(a: T, b: T) {
  return (b.createdAt?.getTime() ?? Infinity) - (a.createdAt?.getTime() ?? Infinity);
}

/** Deletes a profile's or exercise's workouts and the document itself. */
export async function deleteWithWorkouts(
  fs: FirestoreFns,
  uid: string,
  owner: { collection: 'profiles' | 'exercises'; field: 'profileId' | 'exerciseId'; id: string },
) {
  const workouts = await fs.getDocs(
    fs.query(fs.collection(fs.db, 'users', uid, 'workouts'), fs.where(owner.field, '==', owner.id)),
  );
  // The owner document goes last, so a retry after a partial failure still
  // finds it and finishes the job.
  await deleteInBatches(fs, [
    ...workouts.docs.map((d) => d.ref),
    fs.doc(fs.db, 'users', uid, owner.collection, owner.id),
  ]);
}

export async function countWorkouts(
  fs: FirestoreFns,
  uid: string,
  field: 'profileId' | 'exerciseId',
  id: string,
) {
  const snap = await fs.getDocs(
    fs.query(fs.collection(fs.db, 'users', uid, 'workouts'), fs.where(field, '==', id)),
  );
  return snap.size;
}
