import { parseExerciseType, type ExerciseType } from '../exercises/exerciseType';
import { MAX_NAME_LENGTH } from '../data/validateName';
import { avatarFromSymbol } from '../profiles/avatarSymbols';
import type { NewWorkout } from '../workouts/types';
import { toWorkoutFields } from '../workouts/workoutInput';

// Spec 012: reads the Swift app's SwiftData store (a Core Data SQLite
// file) into what the import writes. The Core Data names follow the
// Swift models at 83dd5eb: table Z + entity, column Z + attribute, both
// upper-cased; relationships hold the other row's Z_PK.

/** The one thing the reader needs from a database: rows for a query. */
export type RowSource = { all(sql: string): Promise<Record<string, unknown>[]> };

export type LegacyProfile = {
  id: string;
  name: string;
  avatarIcon: string | null;
  /** The JPEG the Swift app kept in the store, if any. */
  photo: Uint8Array | null;
};
export type LegacyExercise = { id: string; name: string; type: ExerciseType };
export type LegacyWorkout = NewWorkout & { id: string };

export type LegacyData = {
  profiles: LegacyProfile[];
  exercises: LegacyExercise[];
  workouts: LegacyWorkout[];
  skippedWorkouts: number;
};

/** Core Data stores dates as seconds since 2001-01-01 UTC. */
const REFERENCE_DATE_MS = Date.UTC(2001, 0, 1);

function uuid(value: unknown): string | null {
  if (typeof value === 'string') return value.toLowerCase();
  if (!(value instanceof Uint8Array) || value.length !== 16) return null;
  const hex = Array.from(value, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function name(value: unknown, fallback: string): string {
  const trimmed = typeof value === 'string' ? value.trim() : '';
  return trimmed ? trimmed.slice(0, MAX_NAME_LENGTH).trim() : fallback;
}

const num = (value: unknown) => (typeof value === 'number' && value >= 0 ? value : 0);

async function columnsOf(db: RowSource, table: string): Promise<Set<string> | null> {
  const rows = await db.all(`PRAGMA table_info(${table})`);
  return rows.length ? new Set(rows.map((r) => String(r.name).toUpperCase())) : null;
}

/** Selects the wanted columns, with NULL for any an older store lacks. */
function select(table: string, have: Set<string>, wanted: string[]) {
  const cols = wanted.map((c) => (have.has(c) ? c : `NULL AS ${c}`));
  return `SELECT ${cols.join(', ')} FROM ${table} ORDER BY Z_PK`;
}

/** The store's data, or null when there's no Swift store or it's empty. */
export async function readLegacyStore(db: RowSource): Promise<LegacyData | null> {
  const userCols = await columnsOf(db, 'ZUSER');
  const exerciseCols = await columnsOf(db, 'ZEXERCISE');
  const workoutCols = await columnsOf(db, 'ZWORKOUTRECORD');
  if (!userCols || !exerciseCols || !workoutCols) return null;

  const profileByPk = new Map<unknown, LegacyProfile>();
  for (const r of await db.all(
    select('ZUSER', userCols, ['Z_PK', 'ZID', 'ZNAME', 'ZAVATARSYMBOL', 'ZPHOTODATA']),
  )) {
    const id = uuid(r.ZID);
    if (!id) continue;
    const photo = r.ZPHOTODATA instanceof Uint8Array && r.ZPHOTODATA.length ? r.ZPHOTODATA : null;
    profileByPk.set(r.Z_PK, {
      id,
      name: name(r.ZNAME, 'Profile'),
      avatarIcon: avatarFromSymbol(typeof r.ZAVATARSYMBOL === 'string' ? r.ZAVATARSYMBOL : null),
      photo,
    });
  }

  const exerciseByPk = new Map<unknown, LegacyExercise>();
  for (const r of await db.all(
    select('ZEXERCISE', exerciseCols, ['Z_PK', 'ZID', 'ZNAME', 'ZEXERCISETYPERAWVALUE']),
  )) {
    const id = uuid(r.ZID);
    if (!id) continue;
    exerciseByPk.set(r.Z_PK, {
      id,
      name: name(r.ZNAME, 'Exercise'),
      type: parseExerciseType(r.ZEXERCISETYPERAWVALUE),
    });
  }

  const workouts: LegacyWorkout[] = [];
  let skippedWorkouts = 0;
  for (const r of await db.all(
    select('ZWORKOUTRECORD', workoutCols, [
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
      'ZSECONDS',
    ]),
  )) {
    const id = uuid(r.ZID);
    const profile = profileByPk.get(r.ZUSER);
    const exercise = exerciseByPk.get(r.ZEXERCISE);
    if (!id || !profile || !exercise || typeof r.ZDATE !== 'number') {
      skippedWorkouts++;
      continue;
    }
    workouts.push({
      id,
      profileId: profile.id,
      exerciseId: exercise.id,
      date: new Date(REFERENCE_DATE_MS + r.ZDATE * 1000),
      ...toWorkoutFields(exercise.type, {
        weight: num(r.ZWEIGHT),
        reps: num(r.ZREPS),
        series: num(r.ZSERIES),
        distance: num(r.ZDISTANCE),
        isIndoor: r.ZISINDOOR === 1 || r.ZISINDOOR === true,
        seconds: num(r.ZSECONDS),
      }),
    });
  }

  const profiles = [...profileByPk.values()];
  const exercises = [...exerciseByPk.values()];
  if (profiles.length + exercises.length + workouts.length === 0) return null;
  return { profiles, exercises, workouts, skippedWorkouts };
}
