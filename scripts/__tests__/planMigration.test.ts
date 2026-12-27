// Spec 008: which rows go where, and what's skipped.
import { planMigration, type SupabaseData } from '../migration/planMigration';

const t = '2026-01-01T00:00:00.000Z';
const gone = '2026-02-01T00:00:00.000Z';
const profile = (id: string, owner: string, deleted: string | null = null) => ({
  id,
  owner_id: owner,
  name: id,
  avatar_symbol: null,
  created_at: t,
  updated_at: t,
  deleted_at: deleted,
});
const exercise = (id: string, owner: string, type = 'strength', deleted: string | null = null) => ({
  id,
  owner_id: owner,
  name: id,
  exercise_type: type,
  created_at: t,
  updated_at: t,
  deleted_at: deleted,
});
const workout = (
  id: string,
  owner: string,
  profileId: string,
  exerciseId: string,
  deleted: string | null = null,
) => ({
  id,
  owner_id: owner,
  user_id: profileId,
  exercise_id: exerciseId,
  weight: 10,
  reps: 5,
  series: 1,
  date: t,
  distance: null,
  is_indoor: null,
  seconds: null,
  updated_at: t,
  deleted_at: deleted,
});

const data: SupabaseData = {
  users: [
    { id: 'o1', email: 'Dad@Example.com' },
    { id: 'o2', email: 'mom@example.com' },
    { id: 'o3', email: 'empty@example.com' },
    { id: 'o4', email: null },
  ],
  profiles: [
    profile('p1', 'o1'),
    profile('p-del', 'o1', gone),
    profile('p2', 'o2'),
    profile('p4', 'o4'),
  ],
  exercises: [
    exercise('e1', 'o1'),
    exercise('e-del', 'o1', 'strength', gone),
    exercise('e2', 'o2', 'timed'),
  ],
  workouts: [
    workout('w1', 'o1', 'p1', 'e1'),
    workout('w-del', 'o1', 'p1', 'e1', gone),
    workout('w-del-profile', 'o1', 'p-del', 'e1'),
    workout('w-del-exercise', 'o1', 'p1', 'e-del'),
    workout('w-missing', 'o1', 'p-nope', 'e1'),
    workout('w2', 'o2', 'p2', 'e2'),
  ],
};

describe('planMigration', () => {
  it('groups live rows per account and counts what it skips', () => {
    const { accounts, problems } = planMigration(data);
    const dad = accounts.find((a) => a.supabaseUserId === 'o1')!;
    expect(dad.email).toBe('dad@example.com');
    expect(dad.profiles.map((d) => d.id)).toEqual(['p1']);
    expect(dad.exercises.map((d) => d.id)).toEqual(['e1']);
    expect(dad.workouts.map((d) => d.id)).toEqual(['w1']);
    expect(dad.skipped).toEqual({
      deletedProfiles: 1,
      deletedExercises: 1,
      deletedWorkouts: 1,
      workoutsOfDeletedProfile: 1,
      workoutsOfDeletedExercise: 1,
      workoutsMissingProfileOrExercise: 1,
    });
    const mom = accounts.find((a) => a.supabaseUserId === 'o2')!;
    expect(mom.workouts[0].data).toMatchObject({ seconds: 0, series: 1, weight: null });
    expect(problems).toEqual(['Supabase user o4 has data but no email; skipped.']);
  });

  it('leaves out accounts with no live data', () => {
    expect(planMigration(data).accounts.map((a) => a.supabaseUserId)).toEqual(['o1', 'o2']);
  });
});
