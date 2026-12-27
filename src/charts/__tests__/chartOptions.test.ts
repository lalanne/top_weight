// Spec 007, criteria 2 and 4: what the pickers offer.
import type { Exercise } from '../../exercises/types';
import type { Profile } from '../../profiles/types';
import type { Workout } from '../../workouts/types';
import {
  carrySelection,
  exercisesDoneBy,
  exercisesWithWorkouts,
  profilesWhoDid,
  profilesWithWorkouts,
} from '../chartOptions';

const none = {
  weight: null,
  reps: null,
  series: null,
  distance: null,
  isIndoor: null,
  seconds: null,
};
const w = (profileId: string, exerciseId: string): Workout => ({
  ...none,
  id: `${profileId}-${exerciseId}`,
  profileId,
  exerciseId,
  date: new Date(0),
});
const p = (id: string, name: string): Profile => ({
  id,
  name,
  avatarIcon: null,
  photoPath: null,
  createdAt: null,
});
const e = (id: string, name: string): Exercise => ({ id, name, type: 'strength', createdAt: null });

const profiles = [p('zoe', 'Zoe'), p('ana', 'Ana'), p('bob', 'Bob'), p('idle', 'Idle')];
const exercises = [
  e('squat', 'Squat'),
  e('bench', 'Bench'),
  e('plank', 'Plank'),
  e('unused', 'Unused'),
];
const workouts = [
  w('ana', 'bench'),
  w('ana', 'plank'),
  w('zoe', 'squat'),
  w('bob', 'plank'),
  w('zoe', 'plank'),
];

describe('chart pickers (criterion 2)', () => {
  it('offers only profiles with workouts, by name', () => {
    expect(profilesWithWorkouts(workouts, profiles).map((x) => x.id)).toEqual([
      'ana',
      'bob',
      'zoe',
    ]);
  });

  it('offers only the exercises a profile has done, by name', () => {
    expect(exercisesDoneBy(workouts, exercises, 'ana').map((x) => x.id)).toEqual([
      'bench',
      'plank',
    ]);
    expect(exercisesDoneBy(workouts, exercises, 'idle')).toEqual([]);
  });

  it('Compare offers exercises with any workout, and the profiles who did one', () => {
    expect(exercisesWithWorkouts(workouts, exercises).map((x) => x.id)).toEqual([
      'bench',
      'plank',
      'squat',
    ]);
    expect(profilesWhoDid(workouts, profiles, 'plank').map((x) => x.id)).toEqual([
      'ana',
      'bob',
      'zoe',
    ]);
  });
});

describe('carrySelection (criterion 4)', () => {
  it('keeps still-valid selections', () => {
    expect(carrySelection(['a', 'b'], ['b', 'c'])).toEqual(['b']);
  });

  it('selects all when none remain, or when nothing was chosen yet', () => {
    expect(carrySelection(['a'], ['b', 'c'])).toEqual(['b', 'c']);
    expect(carrySelection(null, ['b', 'c'])).toEqual(['b', 'c']);
  });
});
