// Spec 007, criteria 3 and 5: lines, points, axis label, and the value
// shown on tap (native) or hover (web).
import { fireEvent, render, screen } from '@testing-library/react-native';

import { LineChart } from '../LineChart';

const pt = (day: number, value: number) => ({
  workoutId: `d${day}`,
  date: new Date(2026, 11, day),
  value,
});
const series = [
  { id: 'ana', color: '#111111', points: [pt(1, 100), pt(5, 300)] },
  { id: 'zoe', color: '#222222', points: [pt(2, 50)] },
];

describe('LineChart', () => {
  it('draws a line and points per series in its color, with the axis label', async () => {
    await render(<LineChart series={series} unit="volume (kg)" width={320} testID="chart" />);
    expect(screen.getByTestId('chart-line-ana').props.stroke).toBeTruthy();
    expect(screen.getByTestId('chart-point-ana-0')).toBeTruthy();
    expect(screen.getByTestId('chart-point-ana-1')).toBeTruthy();
    expect(screen.getByTestId('chart-point-zoe-0')).toBeTruthy();
    expect(screen.queryByTestId('chart-point-zoe-1')).toBeNull();
    expect(screen.getByText('volume (kg)')).toBeTruthy();
    expect(screen.getByTestId('chart')).toHaveAccessibleName(/volume \(kg\)/);
  });

  it('gives each series its own color', async () => {
    await render(<LineChart series={series} unit="km" width={320} testID="chart" />);
    const a = screen.getByTestId('chart-line-ana').props.stroke;
    const z = screen.getByTestId('chart-line-zoe').props.stroke;
    expect(a).not.toEqual(z);
  });

  it('shows a point’s date and value when tapped (criterion 5)', async () => {
    await render(<LineChart series={series} unit="volume (kg)" width={320} testID="chart" />);
    expect(screen.queryByTestId('chart-tooltip')).toBeNull();
    await fireEvent.press(screen.getByTestId('chart-point-ana-1'));
    expect(screen.getByTestId('chart-tooltip')).toHaveTextContent('Dec 5, 2026: 300 volume (kg)');
  });
});
