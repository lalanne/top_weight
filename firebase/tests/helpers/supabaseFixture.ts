// Spec 008's fixture: two accounts, all four exercise types, and soft
// deleted rows of every kind.
import type { SupabaseData } from '../../../scripts/migration/planMigration';

const t = '2025-01-01T00:00:00Z';
const gone = '2025-06-01T00:00:00Z';
const p = (
  id: string,
  owner: string,
  name: string,
  symbol: string | null,
  deleted: string | null = null,
) => ({
  id,
  owner_id: owner,
  name,
  avatar_symbol: symbol,
  created_at: t,
  updated_at: t,
  deleted_at: deleted,
});
const e = (
  id: string,
  owner: string,
  name: string,
  type: string,
  deleted: string | null = null,
) => ({
  id,
  owner_id: owner,
  name,
  exercise_type: type,
  created_at: t,
  updated_at: t,
  deleted_at: deleted,
});
const w = (
  id: string,
  owner: string,
  profile: string,
  exercise: string,
  date: string,
  f: Partial<{
    weight: number;
    reps: number;
    series: number;
    distance: number;
    is_indoor: boolean;
    seconds: number;
  }>,
  deleted: string | null = null,
) => ({
  id,
  owner_id: owner,
  user_id: profile,
  exercise_id: exercise,
  weight: 0,
  reps: 0,
  series: 0,
  date,
  distance: null,
  is_indoor: null,
  seconds: null,
  ...f,
  updated_at: t,
  deleted_at: deleted,
});

export const fixture: SupabaseData = {
  users: [
    { id: 'sb-dad', email: 'Dad@Example.com' },
    { id: 'sb-mom', email: 'mom@example.com' },
  ],
  profiles: [
    p('p-ana', 'sb-dad', 'Ana', 'figure.run'),
    p('p-dad', 'sb-dad', 'Dad', 'pawprint.fill'),
    p('p-deleted', 'sb-dad', 'Old', null, gone),
    p('p-mom', 'sb-mom', 'Mom', 'heart.fill'),
  ],
  exercises: [
    e('e-bench', 'sb-dad', 'Bench', 'strength'),
    e('e-run', 'sb-dad', 'Run', 'distance'),
    e('e-pullups', 'sb-dad', 'Pull-ups', 'repsOnly'),
    e('e-plank', 'sb-dad', 'Plank', 'timed'),
    e('e-deleted', 'sb-dad', 'Gone', 'strength', gone),
    e('e-mom', 'sb-mom', 'Squat', 'strength'),
  ],
  workouts: [
    w('w-bench', 'sb-dad', 'p-dad', 'e-bench', '2025-02-01T10:00:00Z', {
      weight: 42.5,
      reps: 10,
      series: 3,
    }),
    w('w-run', 'sb-dad', 'p-ana', 'e-run', '2025-02-03T10:00:00Z', {
      distance: 5.2,
      is_indoor: false,
    }),
    w('w-pullups', 'sb-dad', 'p-ana', 'e-pullups', '2025-02-04T10:00:00Z', { reps: 12, series: 3 }),
    w('w-plank', 'sb-dad', 'p-dad', 'e-plank', '2025-02-05T10:00:00Z', { seconds: 45, series: 3 }),
    w(
      'w-deleted',
      'sb-dad',
      'p-dad',
      'e-bench',
      '2025-02-06T10:00:00Z',
      { weight: 1, reps: 1, series: 1 },
      gone,
    ),
    w('w-deleted-profile', 'sb-dad', 'p-deleted', 'e-bench', '2025-02-07T10:00:00Z', {
      weight: 1,
      reps: 1,
      series: 1,
    }),
    w('w-deleted-exercise', 'sb-dad', 'p-dad', 'e-deleted', '2025-02-08T10:00:00Z', {
      weight: 1,
      reps: 1,
      series: 1,
    }),
    w('w-mom', 'sb-mom', 'p-mom', 'e-mom', '2025-03-01T10:00:00Z', {
      weight: 30,
      reps: 8,
      series: 2,
    }),
  ],
};
