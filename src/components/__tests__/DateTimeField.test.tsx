import { fireEvent, render, screen } from '@testing-library/react-native';

import { DateTimeField } from '../DateTimeField';

// Replace the native picker with a plain View that keeps its props, so the
// test can assert what the field passes to it and fire its callbacks.
jest.mock('@react-native-community/datetimepicker', () => {
  const { View } = require('react-native');
  return { __esModule: true, default: (props: object) => <View {...props} /> };
});
import { formatDateTime } from '../formatDateTime';

describe('formatDateTime', () => {
  it('formats a local date and time', () => {
    expect(formatDateTime(new Date(2026, 11, 21, 7, 5))).toBe('Dec 21, 2026, 07:05');
  });
});

describe('DateTimeField (native)', () => {
  it('opens a picker limited by maximumDate and reports the picked date', async () => {
    const onChange = jest.fn();
    const max = new Date(2026, 11, 26, 12, 0);
    await render(
      <DateTimeField
        label="Date & time"
        value={new Date(2026, 11, 20, 9, 0)}
        maximumDate={max}
        onChange={onChange}
        testID="when"
      />,
    );
    expect(screen.getByTestId('when')).toHaveTextContent('Dec 20, 2026, 09:00');
    await fireEvent.press(screen.getByTestId('when'));
    const picker = screen.getByTestId('when-picker');
    expect(picker.props.maximumDate).toEqual(max);
    const picked = new Date(2026, 11, 22, 18, 30);
    await fireEvent(picker, 'onValueChange', { type: 'set', nativeEvent: {} }, picked);
    expect(onChange).toHaveBeenCalledWith(picked);
  });

  it('closes the picker when dismissed without a value', async () => {
    const onChange = jest.fn();
    await render(
      <DateTimeField
        label="When"
        value={new Date(2026, 11, 20)}
        onChange={onChange}
        testID="when"
      />,
    );
    await fireEvent.press(screen.getByTestId('when'));
    await fireEvent(screen.getByTestId('when-picker'), 'onDismiss');
    expect(screen.queryByTestId('when-picker')).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
  });
});
