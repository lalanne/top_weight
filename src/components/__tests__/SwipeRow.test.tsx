// Spec 005: swipe → Edit / Delete on native; buttons on web.
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { SwipeRow as NativeRow } from '../SwipeRow.native';
import { SwipeRow as WebRow } from '../SwipeRow.web';

describe.each([
  ['native', NativeRow],
  ['web', WebRow],
])('SwipeRow (%s)', (_platform, SwipeRow) => {
  it('opens on tap and offers Edit and Delete', async () => {
    const onPress = jest.fn();
    const onEdit = jest.fn();
    const onDelete = jest.fn();
    await render(
      <SwipeRow
        onPress={onPress}
        onEdit={onEdit}
        onDelete={onDelete}
        label="Dad, Bench"
        testID="row"
      >
        <Text>Dad</Text>
      </SwipeRow>,
    );
    await fireEvent.press(screen.getByTestId('row'));
    expect(onPress).toHaveBeenCalled();
    await fireEvent.press(screen.getByTestId('row-edit'));
    expect(onEdit).toHaveBeenCalled();
    await fireEvent.press(screen.getByTestId('row-delete'));
    expect(onDelete).toHaveBeenCalled();
    expect(screen.getByText('Dad')).toBeTruthy();
    expect(screen.getByTestId('row-delete')).toHaveAccessibleName(/Delete/);
  });
});
