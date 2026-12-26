// Spec 001, criterion 8: what account deletion removes, in batches.
import { createAccountData, USER_COLLECTIONS } from '../accountDataCore';

function fakeFirestore(docsPerCollection: Record<string, number>) {
  const deleted: string[] = [];
  const commits: number[] = [];
  const written: { path: string; data: object }[] = [];
  const existing = new Set<string>();
  const fs = {
    db: { name: 'db' },
    doc: (_db: unknown, ...segments: string[]) => ({ path: segments.join('/') }),
    collection: (_db: unknown, ...segments: string[]) => ({ path: segments.join('/') }),
    getDoc: async (ref: { path: string }) => ({ exists: () => existing.has(ref.path) }),
    getDocs: async (ref: { path: string }) => {
      const name = ref.path.split('/').pop() as string;
      const n = docsPerCollection[name] ?? 0;
      return {
        docs: Array.from({ length: n }, (_, i) => ({ ref: { path: `${ref.path}/d${i}` } })),
      };
    },
    setDoc: async (ref: { path: string }, data: object) => {
      written.push({ path: ref.path, data });
    },
    writeBatch: () => {
      let size = 0;
      return {
        delete: (ref: { path: string }) => {
          size += 1;
          deleted.push(ref.path);
        },
        commit: async () => {
          commits.push(size);
        },
      };
    },
    serverTimestamp: () => 'SERVER_TS',
  };
  return { fs, deleted, commits, written, existing };
}

function fakeStorage(tree: Record<string, { items: string[]; prefixes: string[] }>) {
  const deleted: string[] = [];
  const st = {
    storage: { name: 'storage' },
    ref: (_s: unknown, path: string) => ({ fullPath: path }),
    listAll: async (r: { fullPath: string }) => {
      const node = tree[r.fullPath] ?? { items: [], prefixes: [] };
      return {
        items: node.items.map((p) => ({ fullPath: p })),
        prefixes: node.prefixes.map((p) => ({ fullPath: p })),
      };
    },
    deleteObject: async (r: { fullPath: string }) => {
      deleted.push(r.fullPath);
    },
  };
  return { st, deleted };
}

describe('accountDataCore', () => {
  it('covers every collection the app stores per account', () => {
    expect([...USER_COLLECTIONS].sort()).toEqual(['exercises', 'profiles', 'workouts']);
  });

  it('creates users/{uid} with email and a server timestamp, once', async () => {
    const f = fakeFirestore({});
    const account = createAccountData(f.fs, fakeStorage({}).st);
    await account.ensureUserDoc({ uid: 'u1', email: 'ana@example.com', lastSignInAt: null });
    expect(f.written).toEqual([
      { path: 'users/u1', data: { email: 'ana@example.com', createdAt: 'SERVER_TS' } },
    ]);
    f.existing.add('users/u1');
    await account.ensureUserDoc({ uid: 'u1', email: 'ana@example.com', lastSignInAt: null });
    expect(f.written).toHaveLength(1);
  });

  it('deletes every doc in every collection, then the user doc', async () => {
    const f = fakeFirestore({ profiles: 2, exercises: 1, workouts: 3 });
    await createAccountData(f.fs, fakeStorage({}).st).deleteUserData('u1');
    expect(f.deleted).toHaveLength(7);
    expect(f.deleted[f.deleted.length - 1]).toBe('users/u1');
    expect(f.deleted).toEqual(expect.arrayContaining(['users/u1/workouts/d2']));
  });

  it('stays under Firestore’s 500-writes-per-batch limit', async () => {
    const f = fakeFirestore({ workouts: 1201 });
    await createAccountData(f.fs, fakeStorage({}).st).deleteUserData('u1');
    expect(Math.max(...f.commits)).toBeLessThanOrEqual(400);
    expect(f.deleted).toHaveLength(1202);
  });

  it('deletes every file under users/{uid}/, recursively', async () => {
    const s = fakeStorage({
      'users/u1': { items: ['users/u1/a.txt'], prefixes: ['users/u1/profiles'] },
      'users/u1/profiles': {
        items: ['users/u1/profiles/p1.jpg', 'users/u1/profiles/p2.jpg'],
        prefixes: [],
      },
    });
    await createAccountData(fakeFirestore({}).fs, s.st).deleteUserFiles('u1');
    expect(s.deleted.sort()).toEqual([
      'users/u1/a.txt',
      'users/u1/profiles/p1.jpg',
      'users/u1/profiles/p2.jpg',
    ]);
  });
});
