// Spec 003, criteria 1–4 and 6: the profile manager.
import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { makeFakeDataStores } from '../../__tests__/helpers/fakeDataStores';
import { pickPhoto } from '../../profiles/photo';
import { ProfileManagerScreen } from '../ProfileManagerScreen';

let mockData: ReturnType<typeof makeFakeDataStores>;
jest.mock('../../profiles/store', () => ({
  get useProfilesStore() {
    return mockData.useProfilesStore;
  },
}));
jest.mock('../../profiles/photo', () => ({ pickPhoto: jest.fn() }));

const flush = () => act(async () => {});

async function open() {
  mockData = makeFakeDataStores();
  const onClose = jest.fn();
  await render(<ProfileManagerScreen onClose={onClose} />);
  return onClose;
}

async function addProfile(name: string, icon?: string) {
  await fireEvent.press(screen.getByTestId('add-profile'));
  await fireEvent.changeText(screen.getByTestId('profile-name'), name);
  if (icon) await fireEvent.press(screen.getByTestId(`avatar-${icon}`));
  await fireEvent.press(screen.getByTestId('profile-save'));
  await flush();
}

describe('ProfileManagerScreen', () => {
  it('starts empty with a way to add a profile', async () => {
    await open();
    expect(screen.getByText('No profiles yet')).toBeTruthy();
  });

  it('adds a profile with a name and avatar (criterion 1)', async () => {
    await open();
    await addProfile('  Ana ', 'star');
    expect(mockData.firestore.docs.get('users/u1/profiles/id-1')).toMatchObject({
      name: 'Ana',
      avatarIcon: 'star',
    });
    expect(screen.getByTestId('profile-row-id-1')).toBeTruthy();
    expect(screen.getByText('Ana')).toBeTruthy();
  });

  it('disables saving for a blank name and writes nothing (criterion 2)', async () => {
    await open();
    await fireEvent.press(screen.getByTestId('add-profile'));
    expect(screen.getByTestId('profile-save')).toBeDisabled();
    await fireEvent.changeText(screen.getByTestId('profile-name'), '   ');
    expect(screen.getByTestId('profile-save')).toBeDisabled();
    await fireEvent.press(screen.getByTestId('profile-save'));
    expect(mockData.firestore.writes).toEqual([]);
  });

  it('shows initials with neither photo nor icon (criterion 4)', async () => {
    await open();
    await addProfile('Ana Bel');
    expect(screen.getByTestId('profile-row-id-1-avatar-initials')).toHaveTextContent('AB');
  });

  it('uploads a chosen photo and shows it (criterion 3)', async () => {
    (pickPhoto as jest.Mock).mockResolvedValueOnce('file:///picked.jpg');
    await open();
    await fireEvent.press(screen.getByTestId('add-profile'));
    await fireEvent.changeText(screen.getByTestId('profile-name'), 'Ana');
    await fireEvent.press(screen.getByTestId('photo-library'));
    await flush();
    expect(pickPhoto).toHaveBeenCalledWith('library');
    expect(screen.getByTestId('profile-preview-photo')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('profile-save'));
    await flush();
    expect(mockData.photos.upload).toHaveBeenCalledWith(
      'users/u1/profiles/id-1.jpg',
      'file:///picked.jpg',
    );
    expect(mockData.firestore.docs.get('users/u1/profiles/id-1')?.photoPath).toBe(
      'users/u1/profiles/id-1.jpg',
    );
    expect(screen.getByTestId('profile-row-id-1-avatar-photo')).toBeTruthy();
  });

  it('explains a refused camera permission', async () => {
    (pickPhoto as jest.Mock).mockRejectedValueOnce({ code: 'photo/camera-denied' });
    await open();
    await fireEvent.press(screen.getByTestId('add-profile'));
    await fireEvent.press(screen.getByTestId('photo-camera'));
    await flush();
    expect(
      screen.getByText('Allow camera access in Settings to take a profile picture.'),
    ).toBeTruthy();
  });

  it('edits a profile’s name', async () => {
    await open();
    await addProfile('Ana');
    await fireEvent.press(screen.getByTestId('profile-row-id-1'));
    expect(screen.getByTestId('profile-name').props.value).toBe('Ana');
    await fireEvent.changeText(screen.getByTestId('profile-name'), 'Anita');
    await fireEvent.press(screen.getByTestId('profile-save'));
    await flush();
    expect(mockData.firestore.docs.get('users/u1/profiles/id-1')?.name).toBe('Anita');
    expect(screen.getByText('Anita')).toBeTruthy();
  });

  it('names the workout count before deleting, then deletes them (criterion 6)', async () => {
    await open();
    await addProfile('Ana');
    for (const w of ['w1', 'w2', 'w3']) {
      mockData.firestore.docs.set(`users/u1/workouts/${w}`, { profileId: 'id-1' });
    }
    mockData.firestore.docs.set('users/u1/workouts/other', { profileId: 'someone' });

    await fireEvent.press(screen.getByTestId('profile-row-id-1'));
    await fireEvent.press(screen.getByTestId('profile-delete'));
    await flush();
    expect(screen.getByTestId('delete-message')).toHaveTextContent(
      'Delete Ana? This also deletes 3 workouts. It can’t be undone.',
    );
    await fireEvent.press(screen.getByTestId('delete-confirm-button'));
    await flush();
    expect([...mockData.firestore.docs.keys()]).toEqual(['users/u1/workouts/other']);
    expect(screen.queryByTestId('profile-row-id-1')).toBeNull();
  });

  it('closes', async () => {
    const onClose = await open();
    await fireEvent.press(screen.getByTestId('profiles-close'));
    expect(onClose).toHaveBeenCalled();
  });
});
