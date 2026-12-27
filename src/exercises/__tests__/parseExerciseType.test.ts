// Spec 003, criterion 7.
import { EXERCISE_TYPES, parseExerciseType } from '../exerciseType';

describe('parseExerciseType', () => {
  it.each(['strength', 'distance', 'repsOnly', 'timed'])('keeps %s', (type) => {
    expect(parseExerciseType(type)).toBe(type);
  });

  it.each([undefined, null, '', 'Strength', 'cardio', 3])(
    'reads unknown value %j as strength, like the Swift raw-value fallback',
    (type) => {
      expect(parseExerciseType(type)).toBe('strength');
    },
  );

  it('lists the four types in the Swift picker order with their labels', () => {
    expect(EXERCISE_TYPES).toEqual([
      { value: 'strength', label: 'Strength' },
      { value: 'distance', label: 'Distance' },
      { value: 'repsOnly', label: 'Reps only' },
      { value: 'timed', label: 'Timed' },
    ]);
  });
});
