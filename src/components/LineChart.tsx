import { useState } from 'react';
import { Platform, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Circle, Line, Polyline, Text as SvgText } from 'react-native-svg';

import { layoutChart, type ChartPoint, type PlacedPoint } from '../charts/chartSeries';
import { colors, spacing, typography } from '../theme/tokens';
import { formatMediumDate } from '../workouts/formatWorkoutSummary';

export type LineSeries = { id: string; color: string; points: ChartPoint[] };

type Props = {
  series: LineSeries[];
  /** The y axis label, from CHART_UNIT (spec 006). */
  unit: string;
  /** Fixed width; otherwise the chart fills its container. */
  width?: number;
  testID?: string;
};

const HEIGHT = 220;
const PADDING = { left: 48, right: spacing.md, top: spacing.md, bottom: 28 };
const POINT_RADIUS = 4;
const HIT_RADIUS = 12;

const fmt = (v: number) => String(Math.round(v * 10) / 10);
const shortDate = (d: Date) => formatMediumDate(d).replace(/, \d{4}$/, '');

// Spec 007: a hand-drawn time-scaled line chart with react-native-svg, one
// implementation for native and web. Tap (or hover on web) a point to see
// its date and value.
export function LineChart({ series, unit, width: fixedWidth, testID }: Props) {
  const [measured, setMeasured] = useState(320);
  const [selected, setSelected] = useState<PlacedPoint | null>(null);
  const width = fixedWidth ?? measured;
  const layout = layoutChart(series, { width, height: HEIGHT, padding: PADDING });
  const bottom = HEIGHT - PADDING.bottom;
  const colorOf = new Map(series.map((s) => [s.id, s.color]));
  const hover = Platform.OS === 'web';

  const onLayout = (e: LayoutChangeEvent) => {
    if (!fixedWidth) setMeasured(Math.max(200, e.nativeEvent.layout.width));
  };

  return (
    <View
      testID={testID}
      onLayout={onLayout}
      accessible
      accessibilityLabel={`Chart of ${unit}`}
      style={styles.container}
    >
      <Text style={styles.unit}>{unit}</Text>
      <Svg width={width} height={HEIGHT}>
        {layout.yTicks.map((tick) => {
          const y = PADDING.top + (1 - tick / layout.yMax) * (bottom - PADDING.top);
          return (
            <Line
              key={`grid-${tick}`}
              x1={PADDING.left}
              x2={width - PADDING.right}
              y1={y}
              y2={y}
              stroke={colors.border}
              strokeWidth={1}
            />
          );
        })}
        {layout.yTicks.map((tick) => (
          <SvgText
            key={`label-${tick}`}
            x={PADDING.left - spacing.xs}
            y={PADDING.top + (1 - tick / layout.yMax) * (bottom - PADDING.top) + spacing.xs}
            fontSize={typography.size.xs}
            fill={colors.inkMuted}
            textAnchor="end"
          >
            {fmt(tick)}
          </SvgText>
        ))}
        {layout.xStart && layout.xEnd ? (
          <>
            <SvgText
              x={PADDING.left}
              y={HEIGHT - spacing.sm}
              fontSize={typography.size.xs}
              fill={colors.inkMuted}
            >
              {shortDate(layout.xStart)}
            </SvgText>
            <SvgText
              x={width - PADDING.right}
              y={HEIGHT - spacing.sm}
              fontSize={typography.size.xs}
              fill={colors.inkMuted}
              textAnchor="end"
            >
              {shortDate(layout.xEnd)}
            </SvgText>
          </>
        ) : null}
        {layout.series.map((s) => (
          <Polyline
            key={`line-${s.id}`}
            testID={`chart-line-${s.id}`}
            points={s.points.map((p) => `${p.x},${p.y}`).join(' ')}
            fill="none"
            stroke={colorOf.get(s.id)}
            strokeWidth={2}
          />
        ))}
        {layout.series.flatMap((s) =>
          s.points.map((p) => (
            <Circle
              key={`dot-${s.id}-${p.workoutId}`}
              cx={p.x}
              cy={p.y}
              r={POINT_RADIUS}
              fill={colorOf.get(s.id)}
            />
          )),
        )}
        {layout.series.flatMap((s) =>
          s.points.map((p, i) => (
            <Circle
              key={`hit-${s.id}-${p.workoutId}`}
              testID={`chart-point-${s.id}-${i}`}
              cx={p.x}
              cy={p.y}
              r={HIT_RADIUS}
              fill="transparent"
              onPress={() => setSelected(p)}
              {...(hover ? { onMouseEnter: () => setSelected(p) } : {})}
            />
          )),
        )}
      </Svg>
      {selected ? (
        <Text style={styles.tooltip} testID="chart-tooltip" accessibilityLiveRegion="polite">
          {`${formatMediumDate(selected.date)}: ${fmt(selected.value)} ${unit}`}
        </Text>
      ) : (
        <Text style={styles.hint}>
          {hover ? 'Hover over a point to see its value.' : 'Tap a point to see its value.'}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.xs },
  unit: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.semibold,
    color: colors.inkSecondary,
  },
  tooltip: {
    fontSize: typography.size.base,
    fontWeight: typography.weight.semibold,
    color: colors.ink,
  },
  hint: { fontSize: typography.size.sm, color: colors.inkMuted },
});
