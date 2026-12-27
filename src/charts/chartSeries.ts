import type { Exercise } from '../exercises/types';
import { workoutScore } from '../workouts/metrics';
import type { Workout } from '../workouts/types';

// Spec 007: chart data. Y values come from workoutScore (spec 006); x is
// the workout date, scaled by time.
export type ChartPoint = { workoutId: string; date: Date; value: number };
export type ChartSeries = { id: string; points: ChartPoint[] };

export function seriesPoints(
  workouts: Workout[],
  exercise: Exercise,
  profileId: string,
): ChartPoint[] {
  return workouts
    .filter((w) => w.profileId === profileId && w.exerciseId === exercise.id)
    .map((w) => ({ workoutId: w.id, date: w.date, value: workoutScore(exercise.type, w) }))
    .sort((a, b) => a.date.getTime() - b.date.getTime());
}

export type ChartBox = {
  width: number;
  height: number;
  padding: { left: number; right: number; top: number; bottom: number };
};

export type PlacedPoint = ChartPoint & { x: number; y: number };

export type ChartLayout = {
  series: { id: string; points: PlacedPoint[] }[];
  yMax: number;
  yTicks: number[];
  xStart: Date | null;
  xEnd: Date | null;
};

export function layoutChart(series: ChartSeries[], box: ChartBox): ChartLayout {
  const all = series.flatMap((s) => s.points);
  const times = all.map((p) => p.date.getTime());
  const t0 = Math.min(...times);
  const t1 = Math.max(...times);
  const yMax = Math.max(0, ...all.map((p) => p.value)) || 1;
  const { left, right, top, bottom } = box.padding;
  const plotWidth = box.width - left - right;
  const plotHeight = box.height - top - bottom;
  const xOf = (t: number) =>
    t1 === t0 ? left + plotWidth / 2 : left + ((t - t0) / (t1 - t0)) * plotWidth;
  const yOf = (v: number) => top + plotHeight - (v / yMax) * plotHeight;

  return {
    series: series.map((s) => ({
      id: s.id,
      points: s.points.map((p) => ({ ...p, x: xOf(p.date.getTime()), y: yOf(p.value) })),
    })),
    yMax,
    yTicks: [0, yMax / 2, yMax],
    xStart: all.length ? new Date(t0) : null,
    xEnd: all.length ? new Date(t1) : null,
  };
}
