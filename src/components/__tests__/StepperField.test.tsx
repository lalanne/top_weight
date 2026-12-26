// Spec 002, criteria 2 and 3.
import { fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';

import { haptics } from '../../haptics';
import { StepperField } from '../StepperField';

jest.mock('../../haptics', () => ({
  haptics: { selection: jest.fn(), light: jest.fn(), medium: jest.fn(), success: jest.fn() },
}));

function Harness({ initial, onValue }: { initial: number; onValue?: (v: number) => void }) {
  const [value, setValue] = useState(initial);
  return (
    <StepperField
      label="Weight (kg)"
      value={value}
      onChange={(v) => {
        setValue(v);
        onValue?.(v);
      }}
      min={0}
      max={500}
      step={0.5}
      decimals={1}
      testID="weight"
    />
  );
}

afterEach(() => jest.clearAllMocks());

describe('StepperField', () => {
  it('steps up and down by step with a light haptic', async () => {
    await render(<Harness initial={10} />);
    await fireEvent.press(screen.getByTestId('weight-increment'));
    expect(screen.getByTestId('weight-value')).toHaveTextContent('10.5');
    await fireEvent.press(screen.getByTestId('weight-decrement'));
    await fireEvent.press(screen.getByTestId('weight-decrement'));
    expect(screen.getByTestId('weight-value')).toHaveTextContent('9.5');
    expect(haptics.light).toHaveBeenCalledTimes(3);
  });

  it('disables minus at the minimum and leaves the value unchanged (criterion 2)', async () => {
    const onValue = jest.fn();
    await render(<Harness initial={0} onValue={onValue} />);
    const minus = screen.getByTestId('weight-decrement');
    expect(minus).toBeDisabled();
    await fireEvent.press(minus);
    expect(onValue).not.toHaveBeenCalled();
    expect(screen.getByTestId('weight-value')).toHaveTextContent('0.0');
  });

  it('disables plus at the maximum and leaves the value unchanged (criterion 2)', async () => {
    const onValue = jest.fn();
    await render(<Harness initial={500} onValue={onValue} />);
    const plus = screen.getByTestId('weight-increment');
    expect(plus).toBeDisabled();
    await fireEvent.press(plus);
    expect(onValue).not.toHaveBeenCalled();
  });

  it('updates the value live while typing "12,5" (criterion 3)', async () => {
    const onValue = jest.fn();
    await render(<Harness initial={0} onValue={onValue} />);
    await fireEvent.press(screen.getByTestId('weight-value'));
    const input = screen.getByTestId('weight-input');
    await fireEvent.changeText(input, '12,5');
    expect(onValue).toHaveBeenLastCalledWith(12.5);
  });

  it('clamps typed values that are out of range (criterion 3)', async () => {
    const onValue = jest.fn();
    await render(<Harness initial={0} onValue={onValue} />);
    await fireEvent.press(screen.getByTestId('weight-value'));
    await fireEvent.changeText(screen.getByTestId('weight-input'), '900');
    expect(onValue).toHaveBeenLastCalledWith(500);
  });

  it('returns to the display after editing ends, showing the committed value', async () => {
    await render(<Harness initial={0} />);
    await fireEvent.press(screen.getByTestId('weight-value'));
    const input = screen.getByTestId('weight-input');
    await fireEvent.changeText(input, '42,5');
    await fireEvent(input, 'blur');
    expect(screen.queryByTestId('weight-input')).toBeNull();
    expect(screen.getByTestId('weight-value')).toHaveTextContent('42.5');
  });

  it('labels the buttons for screen readers', async () => {
    await render(<Harness initial={10} />);
    expect(screen.getByLabelText('Decrease Weight (kg)')).toBeTruthy();
    expect(screen.getByLabelText('Increase Weight (kg)')).toBeTruthy();
  });
});
