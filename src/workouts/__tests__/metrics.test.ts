// Spec 006, criterion 1: the one score per exercise type.
import { CHART_UNIT, workoutScore } from '../metrics';

const none = {
  weight: null,
  reps: null,
  series: null,
  distance: null,
  isIndoor: null,
  seconds: null,
};

describe('workoutScore', () => {
  it.each([
    ['strength', { weight: 40, reps: 10, series: 3 }, 1200],
    ['strength', { weight: 42.5, reps: 8, series: 2 }, 680],
    ['distance', { distance: 10.5, isIndoor: true }, 10.5],
    ['repsOnly', { reps: 12, series: 3 }, 36],
    ['timed', { seconds: 45, series: 3 }, 135],
  ] as const)('%s %j → %s', (type, fields, score) => {
    expect(workoutScore(type, { ...none, ...fields })).toBe(score);
  });

  it.each([
    ['strength', { reps: 10, series: 3 }],
    ['distance', {}],
    ['repsOnly', { reps: 12 }],
    ['timed', { series: 3 }],
  ] as const)('%s counts missing fields as 0', (type, fields) => {
    expect(workoutScore(type, { ...none, ...fields })).toBe(0);
  });

  it('names each type’s chart axis', () => {
    expect(CHART_UNIT).toEqual({
      strength: 'volume (kg)',
      distance: 'km',
      repsOnly: 'total reps',
      timed: 'total seconds',
    });
  });
});
