// Spec 007, criterion 5 on web: hovering a point shows its value.
// react-native-svg's web build passes onMouseEnter to the DOM element; its
// native build (the one Jest runs) drops it, so Circle keeps its props here.
import { act, render, screen } from '@testing-library/react-native';
import { Platform } from 'react-native';

import { LineChart } from '../LineChart';

jest.mock('react-native-svg', () => {
  const actual = jest.requireActual('react-native-svg');
  const { View } = require('react-native');
  return {
    __esModule: true,
    ...actual,
    default: actual.default,
    Circle: (props: object) => <View {...props} />,
  };
});

const pt = (day: number, value: number) => ({
  workoutId: `d${day}`,
  date: new Date(2026, 11, day),
  value,
});
const series = [{ id: 'zoe', color: '#222222', points: [pt(2, 50)] }];

describe('LineChart hover', () => {
  const os = Platform.OS;
  afterEach(() => {
    Platform.OS = os;
  });

  it('shows the point on hover on web', async () => {
    Platform.OS = 'web';
    await render(<LineChart series={series} unit="km" width={320} testID="chart" />);
    expect(screen.getByText(/Hover over a point/)).toBeTruthy();
    await act(async () => {
      screen.getByTestId('chart-point-zoe-0').props.onMouseEnter();
    });
    expect(screen.getByTestId('chart-tooltip')).toHaveTextContent('Dec 2, 2026: 50 km');
  });

  it('adds no hover handler on native', async () => {
    Platform.OS = 'ios';
    await render(<LineChart series={series} unit="km" width={320} testID="chart" />);
    expect(screen.getByTestId('chart-point-zoe-0').props.onMouseEnter).toBeUndefined();
    expect(screen.getByText(/Tap a point/)).toBeTruthy();
  });
});
