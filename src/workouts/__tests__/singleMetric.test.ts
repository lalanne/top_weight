// Spec 006, criterion 7: no code outside metrics.ts computes a per-type
// score (multiplying workout fields, or reading one as a score).
import { readdirSync, readFileSync, statSync } from 'fs';
import { join, relative } from 'path';

const root = join(__dirname, '..', '..');
const ALLOWED = ['workouts/metrics.ts'];

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (name === '__tests__') return [];
    if (statSync(path).isDirectory()) return files(path);
    return /\.tsx?$/.test(name) ? [path] : [];
  });
}

const FIELD = '(?:weight|reps|series|seconds|distance)';
const PRODUCT = new RegExp(`\\b${FIELD}\\b[^\\n;,]*\\*|\\*[^\\n;,]*\\b${FIELD}\\b`);

export const scoreLines = (source: string) =>
  source
    .split('\n')
    .filter((line) => !/^(\/\/|\/?\*)/.test(line.trim()))
    .filter((line) => PRODUCT.test(line));

describe('one metric function (criterion 7)', () => {
  it('detects a score computed elsewhere (self-check)', () => {
    expect(scoreLines('  const v = w.weight * w.reps * w.series;')).toHaveLength(1);
    expect(scoreLines('  return (w.seconds ?? 0) * (w.series ?? 0);')).toHaveLength(1);
    expect(scoreLines('  return Math.round(v * 10) / 10;')).toHaveLength(0);
    expect(scoreLines('  // weight × reps × series')).toHaveLength(0);
    expect(scoreLines('  /** 1 for kg (0.5 steps), 0 for reps. */')).toHaveLength(0);
  });

  it('finds none outside src/workouts/metrics.ts', () => {
    const offenders = files(root)
      .filter((f) => !ALLOWED.includes(relative(root, f)))
      .flatMap((f) =>
        scoreLines(readFileSync(f, 'utf8')).map((l) => `${relative(root, f)}: ${l.trim()}`),
      );
    expect(offenders).toEqual([]);
  });
});
