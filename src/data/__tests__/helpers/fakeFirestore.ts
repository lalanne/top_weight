// An in-memory stand-in for the modular Firestore API (both SDKs share
// these names), enough for repository unit tests. Paths are joined with '/'.
type Data = Record<string, unknown>;
type Ref = { path: string; id: string };
type Where = { field: string; value: unknown };
type Query = { path: string; where?: Where };

export const SERVER_TS = { __serverTimestamp: true };

export function makeFakeFirestore() {
  const docs = new Map<string, Data>();
  const listeners = new Set<{ q: Query; cb: (snap: unknown) => void }>();
  const commits: number[] = [];
  const writes: { op: string; path: string; data?: Data }[] = [];

  const ref = (path: string): Ref => ({ path, id: path.split('/').pop() as string });
  const inCollection = (q: Query, path: string) =>
    path.startsWith(q.path + '/') && !path.slice(q.path.length + 1).includes('/');
  const matches = (q: Query, path: string) =>
    inCollection(q, path) && (!q.where || docs.get(path)?.[q.where.field] === q.where.value);

  function snapshot(q: Query) {
    const found = [...docs.keys()].filter((p) => matches(q, p));
    return {
      size: found.length,
      docs: found.map((p) => ({
        id: ref(p).id,
        ref: ref(p),
        data: (opts?: { serverTimestamps?: string }) => {
          const d = { ...docs.get(p) };
          for (const [k, v] of Object.entries(d)) {
            if (v === SERVER_TS)
              d[k] = opts?.serverTimestamps === 'estimate' ? fakeTs(Date.now()) : null;
          }
          return d;
        },
      })),
    };
  }
  const notify = () => listeners.forEach(({ q, cb }) => cb(snapshot(q)));

  const fs = {
    db: { name: 'fake-db' },
    doc: (_db: unknown, ...segments: string[]) => ref(segments.join('/')),
    collection: (_db: unknown, ...segments: string[]): Query => ({ path: segments.join('/') }),
    query: (q: Query, w: Where): Query => ({ ...q, where: w }),
    where: (field: string, _op: string, value: unknown): Where => ({ field, value }),
    getDoc: async (r: Ref) => ({ exists: () => docs.has(r.path) }),
    getDocs: async (q: Query) => snapshot(q),
    setDoc: async (r: Ref, data: Data) => {
      writes.push({ op: 'set', path: r.path, data });
      docs.set(r.path, { ...data });
      notify();
    },
    updateDoc: async (r: Ref, data: Data) => {
      writes.push({ op: 'update', path: r.path, data });
      if (!docs.has(r.path)) throw { code: 'not-found' };
      docs.set(r.path, { ...docs.get(r.path), ...data });
      notify();
    },
    deleteDoc: async (r: Ref) => {
      writes.push({ op: 'delete', path: r.path });
      docs.delete(r.path);
      notify();
    },
    writeBatch: () => {
      const ops: (() => void)[] = [];
      return {
        delete: (r: Ref) => {
          ops.push(() => {
            writes.push({ op: 'delete', path: r.path });
            docs.delete(r.path);
          });
        },
        commit: async () => {
          commits.push(ops.length);
          ops.forEach((op) => op());
          notify();
        },
      };
    },
    serverTimestamp: () => SERVER_TS,
    onSnapshot: (q: Query, cb: (snap: unknown) => void, onError?: (e: unknown) => void) => {
      const entry = { q, cb };
      listeners.add(entry);
      cb(snapshot(q));
      void onError;
      return () => listeners.delete(entry);
    },
  };

  return { fs, docs, commits, writes, listenerCount: () => listeners.size };
}

export function fakeTs(ms: number) {
  return { toDate: () => new Date(ms) };
}
