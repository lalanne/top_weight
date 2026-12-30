// Spec 012: builds a SQLite file shaped like the Swift app's SwiftData
// (Core Data) store, using Node's built-in node:sqlite, and exposes it
// through the same RowSource interface the app builds over expo-sqlite.
import type { RowSource } from '../../readLegacyStore';

const { DatabaseSync } = require('node:sqlite') as {
  DatabaseSync: new (path: string) => {
    exec(sql: string): void;
    prepare(sql: string): {
      run(...args: unknown[]): unknown;
      all(...args: unknown[]): Record<string, unknown>[];
    };
  };
};

export const REFERENCE_DATE_MS = Date.UTC(2001, 0, 1);

/** A UUID string as Core Data stores it: 16 raw bytes. */
export function uuidBlob(uuid: string): Uint8Array {
  const hex = uuid.replace(/-/g, '');
  return Uint8Array.from(hex.match(/../g)!.map((b) => parseInt(b, 16)));
}

/** A JS date as Core Data stores it: seconds since 2001-01-01 UTC. */
export function coreDataTime(date: Date): number {
  return (date.getTime() - REFERENCE_DATE_MS) / 1000;
}

type Options = { withType?: boolean; withSeconds?: boolean };

export function createStore({ withType = true, withSeconds = true }: Options = {}) {
  const db = new DatabaseSync(':memory:');
  db.exec(`
    CREATE TABLE Z_PRIMARYKEY (Z_ENT INTEGER PRIMARY KEY, Z_NAME VARCHAR, Z_SUPER INTEGER, Z_MAX INTEGER);
    CREATE TABLE ZUSER (Z_PK INTEGER PRIMARY KEY, Z_ENT INTEGER, Z_OPT INTEGER, ZCREATEDAT TIMESTAMP,
      ZUPDATEDAT TIMESTAMP, ZAVATARSYMBOL VARCHAR, ZNAME VARCHAR, ZID BLOB, ZPHOTODATA BLOB);
    CREATE TABLE ZEXERCISE (Z_PK INTEGER PRIMARY KEY, Z_ENT INTEGER, Z_OPT INTEGER, ZCREATEDAT TIMESTAMP,
      ZUPDATEDAT TIMESTAMP, ZNAME VARCHAR, ${withType ? 'ZEXERCISETYPERAWVALUE VARCHAR,' : ''} ZID BLOB);
    CREATE TABLE ZWORKOUTRECORD (Z_PK INTEGER PRIMARY KEY, Z_ENT INTEGER, Z_OPT INTEGER, ZREPS INTEGER,
      ZSERIES INTEGER, ${withSeconds ? 'ZSECONDS INTEGER,' : ''} ZISINDOOR INTEGER, ZUSER INTEGER, ZEXERCISE INTEGER,
      ZDATE TIMESTAMP, ZUPDATEDAT TIMESTAMP, ZWEIGHT FLOAT, ZDISTANCE FLOAT, ZID BLOB);
  `);

  let pk = 0;
  const api = {
    addProfile(p: { id: string; name: string; symbol?: string | null; photo?: Uint8Array | null }) {
      const z = ++pk;
      db.prepare(
        'INSERT INTO ZUSER (Z_PK, ZID, ZNAME, ZAVATARSYMBOL, ZPHOTODATA) VALUES (?, ?, ?, ?, ?)',
      ).run(z, uuidBlob(p.id), p.name, p.symbol ?? null, p.photo ?? null);
      return z;
    },
    addExercise(e: { id: string; name: string; type?: string }) {
      const z = ++pk;
      if (withType) {
        db.prepare(
          'INSERT INTO ZEXERCISE (Z_PK, ZID, ZNAME, ZEXERCISETYPERAWVALUE) VALUES (?, ?, ?, ?)',
        ).run(z, uuidBlob(e.id), e.name, e.type ?? 'strength');
      } else {
        db.prepare('INSERT INTO ZEXERCISE (Z_PK, ZID, ZNAME) VALUES (?, ?, ?)').run(
          z,
          uuidBlob(e.id),
          e.name,
        );
      }
      return z;
    },
    addWorkout(w: {
      id: string;
      user: number | null;
      exercise: number | null;
      date: Date;
      weight?: number;
      reps?: number;
      series?: number;
      distance?: number | null;
      isIndoor?: boolean | null;
      seconds?: number | null;
    }) {
      const cols = [
        'Z_PK',
        'ZID',
        'ZUSER',
        'ZEXERCISE',
        'ZDATE',
        'ZWEIGHT',
        'ZREPS',
        'ZSERIES',
        'ZDISTANCE',
        'ZISINDOOR',
      ];
      const vals: unknown[] = [
        ++pk,
        uuidBlob(w.id),
        w.user,
        w.exercise,
        coreDataTime(w.date),
        w.weight ?? 0,
        w.reps ?? 0,
        w.series ?? 0,
        w.distance ?? null,
        w.isIndoor == null ? null : w.isIndoor ? 1 : 0,
      ];
      if (withSeconds) {
        cols.push('ZSECONDS');
        vals.push(w.seconds ?? null);
      }
      db.prepare(
        `INSERT INTO ZWORKOUTRECORD (${cols.join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`,
      ).run(...vals);
    },
    source(): RowSource {
      return {
        all: async (sql: string) =>
          db
            .prepare(sql)
            .all()
            .map((r) => ({ ...r })),
      };
    },
  };
  return api;
}

export function emptySource(): RowSource {
  const db = new DatabaseSync(':memory:');
  return {
    all: async (sql: string) =>
      db
        .prepare(sql)
        .all()
        .map((r) => ({ ...r })),
  };
}
