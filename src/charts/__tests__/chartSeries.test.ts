// Spec 007, criteria 1 and 6: points from workoutScore, scaled by time.
import type { Exercise } from '../../exercises/types';
import type { Workout } from '../../workouts/types';
import { layoutChart, seriesPoints } from '../chartSeries';

const none = {
  weight: null,
  reps: null,
  series: null,
  distance: null,
  isIndoor: null,
  seconds: null,
};
const w = (id: string, profileId: string, day: number, over: Partial<Workout> = {}): Workout => ({
  ...none,
  id,
  profileId,
  exerciseId: 'bench',
  date: new Date(2026, 11, day),
  weight: 10,
  reps: 10,
  series: 1,
  ...over,
});
const bench: Exercise = { id: 'bench', name: 'Bench', type: 'strength', createdAt: null };

describe('seriesPoints', () => {
  it('gives one point per workout of the profile and exercise, oldest first, at its score (criterion 1)', () => {
    const workouts = [
      w('w5', 'dad', 20, { weight: 50 }),
      w('w1', 'dad', 1, { weight: 10 }),
      w('w3', 'dad', 8, { weight: 30 }),
      w('w2', 'dad', 3, { weight: 20 }),
      w('w4', 'dad', 15, { weight: 40 }),
      w('ana', 'ana', 2),
      w('other', 'dad', 2, { exerciseId: 'plank' }),
    ];
    const points = seriesPoints(workouts, bench, 'dad');
    expect(points.map((p) => p.workoutId)).toEqual(['w1', 'w2', 'w3', 'w4', 'w5']);
    expect(points.map((p) => p.value)).toEqual([100, 200, 300, 400, 500]);
    expect(points[0].date).toEqual(new Date(2026, 11, 1));
  });
});

describe('layoutChart', () => {
  const box = { width: 300, height: 200, padding: { left: 40, right: 10, top: 10, bottom: 30 } };
  const pt = (day: number, value: number) => ({
    workoutId: `d${day}`,
    date: new Date(2026, 11, day),
    value,
  });

  it('places x by time, not by index (criterion 6)', () => {
    const layout = layoutChart([{ id: 'dad', points: [pt(1, 10), pt(2, 20), pt(11, 30)] }], box);
    const xs = layout.series[0].points.map((p) => p.x);
    expect(xs[0]).toBe(40);
    expect(xs[2]).toBe(290);
    // day 2 is 1/10 of the way from day 1 to day 11
    expect(xs[1]).toBeCloseTo(40 + 250 / 10);
  });

  it('scales y from 0 at the bottom to the largest value at the top, across all series', () => {
    const layout = layoutChart(
      [
        { id: 'a', points: [pt(1, 50), pt(3, 100)] },
        { id: 'b', points: [pt(2, 25)] },
      ],
      box,
    );
    expect(layout.series[0].points.map((p) => p.y)).toEqual([90, 10]);
    expect(layout.series[1].points[0].y).toBeCloseTo(130);
    expect(layout.yMax).toBe(100);
    expect(layout.yTicks).toEqual([0, 50, 100]);
  });

  it('centers a single point or a single day, and copes with all-zero values', () => {
    const one = layoutChart([{ id: 'a', points: [pt(5, 0)] }], box);
    expect(one.series[0].points[0]).toMatchObject({ x: 165, y: 170 });
    expect(one.yMax).toBe(1);
  });

  it('reports the date range for the x axis', () => {
    const layout = layoutChart([{ id: 'a', points: [pt(1, 1), pt(11, 2)] }], box);
    expect(layout.xStart).toEqual(new Date(2026, 11, 1));
    expect(layout.xEnd).toEqual(new Date(2026, 11, 11));
  });
});
