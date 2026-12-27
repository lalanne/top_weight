// Spec 006, criteria 2, 3, 5 (and spec 005 criterion 5): derived bests.
import type { Exercise } from '../../exercises/types';
import { personalBests } from '../personalBests';
import type { Workout } from '../types';

const none = {
  weight: null,
  reps: null,
  series: null,
  distance: null,
  isIndoor: null,
  seconds: null,
};
let n = 0;
const w = (over: Partial<Workout>): Workout => ({
  ...none,
  id: `w${++n}`,
  profileId: 'dad',
  exerciseId: 'bench',
  date: new Date(2026, 11, n),
  ...over,
});
const ex = (id: string, type: Exercise['type'], name = id): Exercise => ({
  id,
  name,
  type,
  createdAt: null,
});
const exercises = [ex('bench', 'strength'), ex('plank', 'timed')];

const bestIds = (ws: Workout[], es: Exercise[] = exercises) =>
  personalBests(ws, es).map((b) => `${b.profileId}/${b.exerciseId}:${b.workout.id}`);

describe('personalBests', () => {
  it('picks the highest score per profile and exercise (criterion 2)', () => {
    const small = w({ id: 'small', weight: 40, reps: 10, series: 1 });
    const big = w({ id: 'big', weight: 30, reps: 10, series: 3 });
    const plank = w({ id: 'plank', exerciseId: 'plank', seconds: 45, series: 2 });
    const ana = w({ id: 'ana', profileId: 'ana', weight: 10, reps: 5, series: 1 });
    expect(bestIds([small, big, plank, ana]).sort()).toEqual(
      ['ana/bench:ana', 'dad/bench:big', 'dad/plank:plank'].sort(),
    );
    const best = personalBests([small, big], exercises)[0];
    expect(best.score).toBe(900);
  });

  it('breaks a tie with the earliest workout, whatever the order', () => {
    const later = w({ id: 'later', date: new Date(2026, 11, 20), weight: 40, reps: 10, series: 1 });
    const earlier = w({
      id: 'earlier',
      date: new Date(2026, 11, 2),
      weight: 20,
      reps: 20,
      series: 1,
    });
    expect(bestIds([later, earlier])).toEqual(['dad/bench:earlier']);
    expect(bestIds([earlier, later])).toEqual(['dad/bench:earlier']);
  });

  it('falls back to the runner-up when the best is deleted or edited down (criterion 3)', () => {
    const best = w({ id: 'best', weight: 100, reps: 10, series: 3 });
    const runnerUp = w({ id: 'runner', weight: 50, reps: 10, series: 3 });
    expect(bestIds([best, runnerUp])).toEqual(['dad/bench:best']);
    expect(bestIds([runnerUp])).toEqual(['dad/bench:runner']);
    expect(bestIds([{ ...best, weight: 10 }, runnerUp])).toEqual(['dad/bench:runner']);
    expect(bestIds([])).toEqual([]);
  });

  it('re-scores under an exercise’s new type (criterion 5)', () => {
    const heavy = w({ id: 'heavy', weight: 100, reps: 5, series: 1, seconds: 10 });
    const long = w({ id: 'long', weight: 10, reps: 5, series: 1, seconds: 90 });
    expect(bestIds([heavy, long])).toEqual(['dad/bench:heavy']);
    expect(bestIds([heavy, long], [ex('bench', 'timed')])).toEqual(['dad/bench:long']);
  });

  it('skips workouts whose exercise no longer exists', () => {
    expect(bestIds([w({ exerciseId: 'gone', weight: 1, reps: 1, series: 1 })])).toEqual([]);
  });
});
