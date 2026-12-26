import { render, screen } from '@testing-library/react-native';

import { AVATAR_ICONS, ProfileAvatar, initials } from '../ProfileAvatar';

describe('initials', () => {
  it.each([
    ['Ana', 'A'],
    ['Ana María', 'AM'],
    ['  juan  pablo perez ', 'JP'],
    ['', '?'],
  ])('%p → %p', (name, expected) => {
    expect(initials(name)).toBe(expected);
  });
});

describe('ProfileAvatar', () => {
  it('prefers the photo', async () => {
    await render(<ProfileAvatar name="Ana" photoUri="file:///a.jpg" icon="run" testID="av" />);
    expect(screen.getByTestId('av-photo')).toBeTruthy();
    expect(screen.queryByTestId('av-icon')).toBeNull();
  });

  it('falls back to the preset icon', async () => {
    await render(<ProfileAvatar name="Ana" icon="run" testID="av" />);
    expect(screen.getByTestId('av-icon')).toBeTruthy();
  });

  it('falls back to initials with neither photo nor known icon', async () => {
    await render(<ProfileAvatar name="Ana María" icon="not-a-key" testID="av" />);
    expect(screen.getByTestId('av-initials')).toHaveTextContent('AM');
  });

  it('has exactly the ten preset keys from spec 003', () => {
    expect(Object.keys(AVATAR_ICONS).sort()).toEqual(
      [
        'person',
        'personCircle',
        'run',
        'strength',
        'dumbbell',
        'heart',
        'star',
        'bolt',
        'flame',
        'trophy',
      ].sort(),
    );
  });
});
