import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { haptics } from '../../haptics';
import { Button } from '../Button';
import { Card } from '../Card';
import { EmptyState } from '../EmptyState';
import { Input } from '../Input';
import { Picker } from '../Picker';
import { AvatarChooser } from '../AvatarChooser';
import { IconButton } from '../IconButton';
import { Screen } from '../Screen';
import { SegmentedControl } from '../SegmentedControl';

jest.mock('../../haptics', () => ({
  haptics: { selection: jest.fn(), light: jest.fn(), medium: jest.fn(), success: jest.fn() },
}));

afterEach(() => jest.clearAllMocks());

describe('Button', () => {
  it('fires onPress, and not when disabled', async () => {
    const onPress = jest.fn();
    const { rerender } = await render(<Button title="Save" onPress={onPress} testID="b" />);
    await fireEvent.press(screen.getByTestId('b'));
    expect(onPress).toHaveBeenCalledTimes(1);
    await rerender(<Button title="Save" onPress={onPress} testID="b" disabled />);
    expect(screen.getByTestId('b')).toBeDisabled();
  });

  it.each(['primary', 'secondary', 'destructive'] as const)('renders the %s variant', async (v) => {
    await render(<Button title="Go" variant={v} />);
    expect(screen.getByText('Go')).toBeTruthy();
  });
});

describe('Screen and Card', () => {
  it('render their title and children', async () => {
    await render(
      <Screen title="Record" testID="s">
        <Card testID="c">
          <Text>inside</Text>
        </Card>
      </Screen>,
    );
    expect(screen.getByText('Record')).toBeTruthy();
    expect(screen.getByTestId('c')).toBeTruthy();
    expect(screen.getByText('inside')).toBeTruthy();
  });

  it('shows a header accessory next to the title', async () => {
    await render(
      <Screen title="Record" headerRight={<Text testID="accessory">A</Text>}>
        <Text>body</Text>
      </Screen>,
    );
    expect(screen.getByTestId('accessory')).toBeTruthy();
  });

  it('scrolls by default, and not when the screen brings its own list', async () => {
    await render(
      <Screen title="A">
        <Text>body</Text>
      </Screen>,
    );
    expect(JSON.stringify(screen.toJSON())).toContain('RCTScrollView');
    await render(
      <Screen title="B" scroll={false}>
        <Text>list</Text>
      </Screen>,
    );
    expect(JSON.stringify(screen.toJSON())).not.toContain('RCTScrollView');
    expect(screen.getByText('B')).toBeTruthy();
    expect(screen.getByText('list')).toBeTruthy();
  });
});

describe('Input', () => {
  it('shows its label and reports text changes', async () => {
    const onChangeText = jest.fn();
    await render(<Input label="Name" value="" onChangeText={onChangeText} testID="i" />);
    expect(screen.getByText('Name')).toBeTruthy();
    await fireEvent.changeText(screen.getByTestId('i'), 'Ana');
    expect(onChangeText).toHaveBeenCalledWith('Ana');
  });
});

describe('Picker', () => {
  const options = [
    { value: 'a', label: 'Ana' },
    { value: 'b', label: 'Ben' },
  ];

  it('shows the placeholder, opens, and selects with a selection haptic', async () => {
    const onChange = jest.fn();
    await render(
      <Picker
        label="Profile"
        value={null}
        options={options}
        onChange={onChange}
        placeholder="None"
        testID="p"
      />,
    );
    expect(screen.getByTestId('p')).toHaveTextContent(/^None/);
    await fireEvent.press(screen.getByTestId('p'));
    await fireEvent.press(screen.getByTestId('p-option-b'));
    expect(onChange).toHaveBeenCalledWith('b');
    expect(haptics.selection).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('p-option-a')).toBeNull();
  });

  it('shows the selected option label', async () => {
    await render(
      <Picker label="Profile" value="a" options={options} onChange={jest.fn()} testID="p" />,
    );
    expect(screen.getByTestId('p')).toHaveTextContent(/^Ana/);
  });

  it('does not fire onChange or a haptic when re-picking the current value', async () => {
    const onChange = jest.fn();
    await render(
      <Picker label="Profile" value="a" options={options} onChange={onChange} testID="p" />,
    );
    await fireEvent.press(screen.getByTestId('p'));
    await fireEvent.press(screen.getByTestId('p-option-a'));
    expect(onChange).not.toHaveBeenCalled();
    expect(haptics.selection).not.toHaveBeenCalled();
  });
});

describe('SegmentedControl', () => {
  it('selects a segment with a selection haptic', async () => {
    const onChange = jest.fn();
    await render(
      <SegmentedControl
        value={false}
        options={[
          { value: false, label: 'Outdoors' },
          { value: true, label: 'Indoors' },
        ]}
        onChange={onChange}
        testID="loc"
      />,
    );
    expect(screen.getByTestId('loc-0')).toBeSelected();
    expect(screen.getByTestId('loc-1')).not.toBeSelected();
    await fireEvent.press(screen.getByTestId('loc-1'));
    expect(onChange).toHaveBeenCalledWith(true);
    expect(haptics.selection).toHaveBeenCalledTimes(1);
  });
});

describe('EmptyState', () => {
  it('shows title and message', async () => {
    await render(<EmptyState icon="dumbbell" title="No workouts yet" message="Log one." />);
    expect(screen.getByText('No workouts yet')).toBeTruthy();
    expect(screen.getByText('Log one.')).toBeTruthy();
  });
});

describe('IconButton', () => {
  it('is an accessible button with a label', async () => {
    const onPress = jest.fn();
    await render(<IconButton icon="plus" label="Add profile" onPress={onPress} testID="b" />);
    expect(screen.getByLabelText('Add profile')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('b'));
    expect(onPress).toHaveBeenCalled();
  });
});

describe('AvatarChooser (spec 003)', () => {
  it('offers no avatar plus the ten presets and reports the choice', async () => {
    const onChange = jest.fn();
    await render(<AvatarChooser value="star" onChange={onChange} />);
    expect(screen.getAllByTestId(/^avatar-/)).toHaveLength(11);
    expect(screen.getByTestId('avatar-star')).toBeSelected();
    expect(screen.getByTestId('avatar-none')).not.toBeSelected();
    await fireEvent.press(screen.getByTestId('avatar-trophy'));
    expect(onChange).toHaveBeenCalledWith('trophy');
    await fireEvent.press(screen.getByTestId('avatar-none'));
    expect(onChange).toHaveBeenLastCalledWith(null);
  });
});
