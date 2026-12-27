// Spec 004: switching profile is one tap (CLAUDE.md, family flow).
import { fireEvent, render, screen } from '@testing-library/react-native';

import { haptics } from '../../haptics';
import { ProfileChips } from '../ProfileChips';

jest.mock('../../haptics', () => ({
  haptics: { selection: jest.fn(), light: jest.fn(), medium: jest.fn(), success: jest.fn() },
}));

const profiles = [
  { id: 'dad', name: 'Dad', avatarIcon: 'dumbbell', photoPath: null, createdAt: null },
  { id: 'ana', name: 'Ana', avatarIcon: null, photoPath: 'x', createdAt: null },
];

describe('ProfileChips', () => {
  it('shows every profile with its avatar and marks the selected one', async () => {
    await render(
      <ProfileChips
        profiles={profiles}
        photoUrls={{ ana: 'https://cdn/ana.jpg' }}
        selectedId="dad"
        onSelect={jest.fn()}
      />,
    );
    expect(screen.getByTestId('profile-chip-dad')).toBeSelected();
    expect(screen.getByTestId('profile-chip-ana')).not.toBeSelected();
    expect(screen.getByTestId('profile-chip-dad-avatar-icon')).toBeTruthy();
    expect(screen.getByTestId('profile-chip-ana-avatar-photo')).toBeTruthy();
    expect(screen.getByText('Ana')).toBeTruthy();
  });

  it('selects with one tap and a selection haptic, ignoring a re-tap', async () => {
    const onSelect = jest.fn();
    await render(
      <ProfileChips profiles={profiles} photoUrls={{}} selectedId="dad" onSelect={onSelect} />,
    );
    await fireEvent.press(screen.getByTestId('profile-chip-ana'));
    expect(onSelect).toHaveBeenCalledWith('ana');
    expect(haptics.selection).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByTestId('profile-chip-dad'));
    expect(onSelect).toHaveBeenCalledTimes(1);
  });
});
