import type { ExerciseType } from '../exercises/exerciseType';
import { workoutScore } from './metrics';
import type { WorkoutFields } from './workoutInput';

// Spec 005: History's summary line. Numbers show up to one decimal, so
// 42.5 kg is no longer truncated to 42 as in the Swift app.
const num = (v: number | null) => String(Math.round((v ?? 0) * 10) / 10);

export function formatWorkoutSummary(type: ExerciseType, w: WorkoutFields): string {
  switch (type) {
    case 'strength':
      return `${num(w.weight)} kg × ${num(w.reps)} reps × ${num(w.series)} series`;
    case 'distance':
      return `${num(w.distance)} km, ${w.isIndoor ? 'indoors' : 'outdoors'}`;
    case 'repsOnly':
      return `${num(w.reps)} reps × ${num(w.series)} series`;
    case 'timed':
      return `${num(w.seconds)}s × ${num(w.series)} series`;
  }
}

/** Spec 006: a best with its score, from workoutScore. */
export function formatBest(type: ExerciseType, w: WorkoutFields): string {
  const score = num(workoutScore(type, w));
  switch (type) {
    case 'strength':
      return `${formatWorkoutSummary(type, w)} = ${score} kg vol`;
    case 'distance':
      return `${score} km`;
    case 'repsOnly':
      return `${formatWorkoutSummary(type, w)} = ${score} total`;
    case 'timed':
      return `${formatWorkoutSummary(type, w)} = ${score}s total`;
  }
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "Dec 21, 2026", local date. */
export function formatMediumDate(date: Date): string {
  return `${MONTHS[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** "07:05", local time of day. */
export function formatTime(date: Date): string {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
