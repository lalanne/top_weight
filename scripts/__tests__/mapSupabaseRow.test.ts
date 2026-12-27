// Spec 008, criteria 3 and 4: Supabase rows → Firestore documents.
import {
  avatarFromSymbol,
  mapExercise,
  mapProfile,
  mapWorkout,
  SF_SYMBOL_TO_AVATAR,
} from '../migration/mapSupabaseRow';

const ts = '2026-03-04T05:06:07.000Z';
const later = '2026-03-05T00:00:00.000Z';

describe('avatarFromSymbol (criterion 4)', () => {
  it('maps the ten SF Symbols to spec 003’s keys', () => {
    expect(SF_SYMBOL_TO_AVATAR).toEqual({
      'person.fill': 'person',
      'person.circle.fill': 'personCircle',
      'figure.run': 'run',
      'figure.strengthtraining.traditional': 'strength',
      'dumbbell.fill': 'dumbbell',
      'heart.fill': 'heart',
      'star.fill': 'star',
      'bolt.fill': 'bolt',
      'flame.fill': 'flame',
      'trophy.fill': 'trophy',
    });
    expect(avatarFromSymbol('figure.run')).toBe('run');
  });

  it('gives null for an unknown or missing symbol', () => {
    expect(avatarFromSymbol('pawprint.fill')).toBeNull();
    expect(avatarFromSymbol(null)).toBeNull();
  });
});

describe('mapProfile / mapExercise', () => {
  it('maps a profile with no photo and its timestamps', () => {
    expect(
      mapProfile({
        id: 'p1',
        owner_id: 'o',
        name: 'Ana',
        avatar_symbol: 'star.fill',
        created_at: ts,
        updated_at: later,
        deleted_at: null,
      }),
    ).toEqual({
      id: 'p1',
      data: {
        name: 'Ana',
        avatarIcon: 'star',
        photoPath: null,
        createdAt: new Date(ts),
        updatedAt: new Date(later),
      },
    });
  });

  it('maps an exercise, with an unknown type as strength', () => {
    const row = {
      id: 'e1',
      owner_id: 'o',
      name: 'Plank',
      exercise_type: 'timed',
      created_at: ts,
      updated_at: later,
      deleted_at: null,
    };
    expect(mapExercise(row)).toEqual({
      id: 'e1',
      data: { name: 'Plank', type: 'timed', createdAt: new Date(ts), updatedAt: new Date(later) },
    });
    expect(mapExercise({ ...row, exercise_type: 'yoga' }).data.type).toBe('strength');
  });
});

describe('mapWorkout (criterion 3)', () => {
  const base = {
    id: 'w1',
    owner_id: 'o',
    user_id: 'p1',
    exercise_id: 'e1',
    weight: 0,
    reps: 0,
    series: 0,
    date: ts,
    distance: null,
    is_indoor: null,
    seconds: null,
    updated_at: later,
    deleted_at: null,
  };

  it('keeps a strength record’s fields and nulls the rest', () => {
    expect(mapWorkout({ ...base, weight: 42.5, reps: 10, series: 3 }, 'strength')).toEqual({
      id: 'w1',
      data: {
        profileId: 'p1',
        exerciseId: 'e1',
        date: new Date(ts),
        weight: 42.5,
        reps: 10,
        series: 3,
        distance: null,
        isIndoor: null,
        seconds: null,
        createdAt: new Date(later),
        updatedAt: new Date(later),
      },
    });
  });

  it('nulls the zero-filled weight/reps/series of a distance record', () => {
    expect(mapWorkout({ ...base, distance: 5.2, is_indoor: true }, 'distance').data).toMatchObject({
      weight: null,
      reps: null,
      series: null,
      distance: 5.2,
      isIndoor: true,
      seconds: null,
    });
  });

  it('maps reps-only and timed records', () => {
    expect(mapWorkout({ ...base, reps: 12, series: 3 }, 'repsOnly').data).toMatchObject({
      weight: null,
      reps: 12,
      series: 3,
      seconds: null,
    });
    expect(mapWorkout({ ...base, series: 3, seconds: 45 }, 'timed').data).toMatchObject({
      weight: null,
      reps: null,
      series: 3,
      seconds: 45,
    });
  });

  it('defaults a missing indoor flag to outdoors and a missing number to 0', () => {
    expect(mapWorkout({ ...base, distance: 3 }, 'distance').data).toMatchObject({
      isIndoor: false,
    });
    expect(mapWorkout({ ...base, series: 2 }, 'timed').data).toMatchObject({ seconds: 0 });
  });
});
