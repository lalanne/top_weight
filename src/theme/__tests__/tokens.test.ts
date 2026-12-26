// Spec 002, criterion 5 (chart palette contrast) and the token set itself.
import { contrastRatio } from '../contrast';
import { colors, radius, spacing, typography } from '../tokens';

describe('contrastRatio', () => {
  it('matches the WCAG reference values', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 1);
    expect(contrastRatio('#FFFFFF', '#FFFFFF')).toBeCloseTo(1, 5);
    expect(contrastRatio('#777777', '#FFFFFF')).toBeCloseTo(4.48, 1);
  });

  it('accepts 3-digit hex and is symmetric', () => {
    expect(contrastRatio('#fff', '#000')).toBeCloseTo(contrastRatio('#000000', '#ffffff'), 5);
  });
});

describe('theme tokens', () => {
  it('has at least 6 distinct chart colors (criterion 5)', () => {
    expect(colors.chart.length).toBeGreaterThanOrEqual(6);
    expect(new Set(colors.chart.map((c) => c.toLowerCase())).size).toBe(colors.chart.length);
  });

  it.each(colors.chart.map((c, i) => [i, c]))(
    'chart color %i (%s) meets 3:1 against the chart background (criterion 5)',
    (_i, color) => {
      expect(contrastRatio(color as string, colors.chartBackground)).toBeGreaterThanOrEqual(3);
    },
  );

  it('keeps body text and button labels readable (4.5:1)', () => {
    expect(contrastRatio(colors.ink, colors.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(colors.inkSecondary, colors.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(colors.onAccent, colors.accent)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(colors.onAccent, colors.destructive)).toBeGreaterThanOrEqual(4.5);
  });

  it('defines spacing, radius and type scales in ascending order', () => {
    const asc = (o: Record<string, number>) =>
      Object.values(o).every((v, i, a) => !i || v > a[i - 1]);
    expect(asc(spacing)).toBe(true);
    expect(asc(typography.size)).toBe(true);
    expect(radius.card).toBeGreaterThan(0);
  });
});
