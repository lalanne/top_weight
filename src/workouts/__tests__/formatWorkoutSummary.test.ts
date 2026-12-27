// Spec 005, criterion 2: the row's summary line per type.
import {
  formatBest,
  formatMediumDate,
  formatTime,
  formatWorkoutSummary,
} from '../formatWorkoutSummary';

const none = {
  weight: null,
  reps: null,
  series: null,
  distance: null,
  isIndoor: null,
  seconds: null,
};

describe('formatWorkoutSummary', () => {
  it('strength, with up to one decimal (42.5 is no longer truncated)', () => {
    expect(formatWorkoutSummary('strength', { ...none, weight: 40, reps: 10, series: 3 })).toBe(
      '40 kg × 10 reps × 3 series',
    );
    expect(formatWorkoutSummary('strength', { ...none, weight: 42.5, reps: 8, series: 1 })).toBe(
      '42.5 kg × 8 reps × 1 series',
    );
  });

  it('distance, indoors or outdoors', () => {
    expect(formatWorkoutSummary('distance', { ...none, distance: 5.2, isIndoor: false })).toBe(
      '5.2 km, outdoors',
    );
    expect(formatWorkoutSummary('distance', { ...none, distance: 10, isIndoor: true })).toBe(
      '10 km, indoors',
    );
  });

  it('reps only', () => {
    expect(formatWorkoutSummary('repsOnly', { ...none, reps: 12, series: 3 })).toBe(
      '12 reps × 3 series',
    );
  });

  it('timed', () => {
    expect(formatWorkoutSummary('timed', { ...none, seconds: 45, series: 3 })).toBe(
      '45s × 3 series',
    );
  });

  it('shows 0 for a field the workout lacks (its exercise changed type)', () => {
    expect(formatWorkoutSummary('timed', { ...none, reps: 12, series: 3 })).toBe('0s × 3 series');
  });
});

describe('formatTime', () => {
  it('is the local time of day', () => {
    expect(formatTime(new Date(2026, 11, 27, 7, 5))).toBe('07:05');
  });
});

// Spec 006: Tops rows.

describe('formatBest', () => {
  it.each([
    ['strength', { weight: 40, reps: 10, series: 3 }, '40 kg × 10 reps × 3 series = 1200 kg vol'],
    [
      'strength',
      { weight: 42.5, reps: 10, series: 3 },
      '42.5 kg × 10 reps × 3 series = 1275 kg vol',
    ],
    ['distance', { distance: 10.5, isIndoor: false }, '10.5 km'],
    ['repsOnly', { reps: 12, series: 3 }, '12 reps × 3 series = 36 total'],
    ['timed', { seconds: 45, series: 3 }, '45s × 3 series = 135s total'],
  ] as const)('%s', (type, fields, text) => {
    expect(formatBest(type, { ...none, ...fields })).toBe(text);
  });
});

describe('formatMediumDate', () => {
  it('is like Dec 21, 2026', () => {
    expect(formatMediumDate(new Date(2026, 11, 21, 9))).toBe('Dec 21, 2026');
  });
});
