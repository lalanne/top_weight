// Spec 004, criterion 5: last selected profile and exercise, per device.
import AsyncStorage from '@react-native-async-storage/async-storage';

import { loadLastUsed, saveLastUsed } from '../lastUsed';

beforeEach(async () => {
  await AsyncStorage.clear();
});

describe('lastUsed', () => {
  it('is empty at first', async () => {
    await expect(loadLastUsed('u1')).resolves.toEqual({ profileId: null, exerciseId: null });
  });

  it('remembers profile and exercise separately, per account', async () => {
    await saveLastUsed('u1', { profileId: 'p1' });
    await saveLastUsed('u1', { exerciseId: 'e1' });
    await saveLastUsed('u1', { profileId: 'p2' });
    await expect(loadLastUsed('u1')).resolves.toEqual({ profileId: 'p2', exerciseId: 'e1' });
    await expect(loadLastUsed('u2')).resolves.toEqual({ profileId: null, exerciseId: null });
  });

  it('keeps both values when two saves overlap (profile tap, then exercise)', async () => {
    await Promise.all([
      saveLastUsed('u1', { profileId: 'p1' }),
      saveLastUsed('u1', { exerciseId: 'e1' }),
    ]);
    await expect(loadLastUsed('u1')).resolves.toEqual({ profileId: 'p1', exerciseId: 'e1' });
  });

  it('treats corrupt or failing storage as empty', async () => {
    await AsyncStorage.setItem('topWeight.lastUsed.u1', '{not json');
    await expect(loadLastUsed('u1')).resolves.toEqual({ profileId: null, exerciseId: null });
    jest.spyOn(AsyncStorage, 'getItem').mockRejectedValueOnce(new Error('disk'));
    await expect(loadLastUsed('u1')).resolves.toEqual({ profileId: null, exerciseId: null });
  });
});
