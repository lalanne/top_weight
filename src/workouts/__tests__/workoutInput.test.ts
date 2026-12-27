// Spec 004, criterion 2: the defaults / ranges / "can save" table.
import {
  canSave,
  defaultInput,
  FIELD_CONFIG,
  FIELDS,
  toWorkoutFields,
  type WorkoutInput,
} from '../workoutInput';

describe('workoutInput', () => {
  it('shows only each type’s fields, in order', () => {
    expect(FIELDS).toEqual({
      strength: ['weight', 'reps', 'series'],
      distance: ['distance', 'isIndoor'],
      repsOnly: ['reps', 'series'],
      timed: ['seconds', 'series'],
    });
  });

  it.each([
    ['strength', { weight: 0, reps: 10, series: 1 }],
    ['distance', { distance: 0, isIndoor: false }],
    ['repsOnly', { reps: 1, series: 1 }],
    ['timed', { seconds: 0, series: 1 }],
  ] as const)('defaults for %s', (type, expected) => {
    expect(defaultInput(type)).toMatchObject(expected);
  });

  it('uses the Swift app’s ranges and steps', () => {
    expect(FIELD_CONFIG).toEqual({
      weight: { label: 'Weight (kg)', min: 0, max: 500, step: 0.5, decimals: 1 },
      reps: { label: 'Repetitions', min: 1, max: 999, step: 1, decimals: 0 },
      series: { label: 'Series', min: 1, max: 50, step: 1, decimals: 0 },
      distance: { label: 'Distance (km)', min: 0, max: 100, step: 0.1, decimals: 1 },
      seconds: { label: 'Seconds', min: 0, max: 3600, step: 1, decimals: 0 },
    });
  });

  const input = (over: Partial<WorkoutInput>, type: Parameters<typeof defaultInput>[0]) => ({
    ...defaultInput(type),
    ...over,
  });

  it.each([
    ['strength', {}, false],
    ['strength', { weight: 40 }, true],
    ['strength', { weight: 40, reps: 0 }, false],
    ['strength', { weight: 40, series: 0 }, false],
    ['distance', {}, false],
    ['distance', { distance: 0.1 }, true],
    ['repsOnly', {}, true],
    ['repsOnly', { reps: 0 }, false],
    ['repsOnly', { series: 0 }, false],
    ['timed', {}, false],
    ['timed', { seconds: 30 }, true],
    ['timed', { seconds: 30, series: 0 }, false],
  ] as const)('%s %j → can save: %s', (type, over, expected) => {
    expect(canSave(type, input(over, type))).toBe(expected);
  });

  it('stores fields that don’t apply as null, not 0', () => {
    expect(
      toWorkoutFields('strength', input({ weight: 40, reps: 10, series: 3 }, 'strength')),
    ).toEqual({
      weight: 40,
      reps: 10,
      series: 3,
      distance: null,
      isIndoor: null,
      seconds: null,
    });
    expect(
      toWorkoutFields('distance', input({ distance: 5.2, isIndoor: true }, 'distance')),
    ).toEqual({
      weight: null,
      reps: null,
      series: null,
      distance: 5.2,
      isIndoor: true,
      seconds: null,
    });
    expect(toWorkoutFields('repsOnly', input({ reps: 12, series: 2 }, 'repsOnly'))).toEqual({
      weight: null,
      reps: 12,
      series: 2,
      distance: null,
      isIndoor: null,
      seconds: null,
    });
    expect(toWorkoutFields('timed', input({ seconds: 45, series: 3 }, 'timed'))).toEqual({
      weight: null,
      reps: null,
      series: 3,
      distance: null,
      isIndoor: null,
      seconds: 45,
    });
  });
});
