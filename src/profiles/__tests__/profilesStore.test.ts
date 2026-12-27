// Spec 003, criteria 1–3 and 6 at the store level.
import { createProfilesStore } from '../profilesStore';
import type { Profile } from '../types';

const profile = (over: Partial<Profile> = {}): Profile => ({
  id: 'p1',
  name: 'Ana',
  avatarIcon: null,
  photoPath: null,
  createdAt: new Date(1),
  ...over,
});

function setup() {
  let emit: (list: Profile[]) => void = () => {};
  let fail: (e: unknown) => void = () => {};
  const unsubscribe = jest.fn();
  const repo = {
    subscribe: jest.fn((_uid: string, onChange: typeof emit, onError: typeof fail) => {
      emit = onChange;
      fail = onError;
      return unsubscribe;
    }),
    create: jest.fn(async () => {}),
    update: jest.fn(async () => {}),
    countWorkouts: jest.fn(async () => 3),
    delete: jest.fn(async () => {}),
  };
  const photos = {
    upload: jest.fn(async () => {}),
    downloadUrl: jest.fn(async (path: string) => `https://cdn/${path}`),
    remove: jest.fn(async () => {}),
  };
  const ids = ['new-1', 'new-2'];
  const useStore = createProfilesStore({
    repo: repo as never,
    photos,
    newId: () => ids.shift() as string,
  });
  return {
    useStore,
    repo,
    photos,
    unsubscribe,
    emit: (l: Profile[]) => emit(l),
    fail: (e: unknown) => fail(e),
  };
}

const flush = () => new Promise((r) => setTimeout(r, 0));

describe('profilesStore', () => {
  it('syncs the signed-in account’s profiles and clears them on stop', () => {
    const { useStore, repo, unsubscribe, emit } = setup();
    expect(useStore.getState().loaded).toBe(false);
    useStore.getState().start('u1');
    expect(repo.subscribe).toHaveBeenCalledWith('u1', expect.any(Function), expect.any(Function));
    emit([profile()]);
    expect(useStore.getState()).toMatchObject({ loaded: true, profiles: [profile()] });
    useStore.getState().stop();
    expect(unsubscribe).toHaveBeenCalled();
    expect(useStore.getState()).toMatchObject({ loaded: false, profiles: [] });
  });

  it('adds a profile with a trimmed name and a new UUID (criterion 1)', async () => {
    const { useStore, repo } = setup();
    useStore.getState().start('u1');
    const id = await useStore.getState().addProfile({ name: '  Ana ', avatarIcon: 'star' });
    expect(id).toBe('new-1');
    expect(repo.create).toHaveBeenCalledWith('u1', 'new-1', { name: 'Ana', avatarIcon: 'star' });
  });

  it('does not wait for the server to acknowledge a write (offline)', async () => {
    const { useStore, repo } = setup();
    repo.create.mockReturnValueOnce(new Promise(() => {}));
    useStore.getState().start('u1');
    await expect(useStore.getState().addProfile({ name: 'Ana', avatarIcon: null })).resolves.toBe(
      'new-1',
    );
  });

  it('refuses a blank name and writes nothing (criterion 2)', async () => {
    const { useStore, repo } = setup();
    useStore.getState().start('u1');
    await expect(
      useStore.getState().addProfile({ name: '  ', avatarIcon: null }),
    ).rejects.toThrow();
    expect(repo.create).not.toHaveBeenCalled();
  });

  it('uploads a chosen photo and records its path (criterion 3)', async () => {
    const { useStore, repo, photos } = setup();
    useStore.getState().start('u1');
    await useStore
      .getState()
      .addProfile({ name: 'Ana', avatarIcon: null, photoUri: 'file:///a.jpg' });
    expect(photos.upload).toHaveBeenCalledWith('users/u1/profiles/new-1.jpg', 'file:///a.jpg');
    expect(repo.update).toHaveBeenCalledWith('u1', 'new-1', {
      photoPath: 'users/u1/profiles/new-1.jpg',
    });
  });

  it('keeps the profile and reports the error when the photo upload fails', async () => {
    const { useStore, repo, photos } = setup();
    photos.upload.mockRejectedValueOnce(new Error('offline'));
    useStore.getState().start('u1');
    await useStore
      .getState()
      .addProfile({ name: 'Ana', avatarIcon: null, photoUri: 'file:///a.jpg' });
    expect(repo.create).toHaveBeenCalled();
    expect(repo.update).not.toHaveBeenCalled();
    expect(useStore.getState().error).toBe(
      "The profile was saved, but its photo couldn't be uploaded. Check your connection and try again.",
    );
    useStore.getState().clearError();
    expect(useStore.getState().error).toBeNull();
  });

  it('reports a write the server rejected', async () => {
    const { useStore, repo } = setup();
    repo.create.mockRejectedValueOnce({ code: 'permission-denied' });
    useStore.getState().start('u1');
    await useStore.getState().addProfile({ name: 'Ana', avatarIcon: null });
    await flush();
    expect(useStore.getState().error).toBe("Couldn't save your change. Please try again.");
  });

  it('resolves photo URLs for profiles that have a photo (criterion 3)', async () => {
    const { useStore, emit, photos } = setup();
    useStore.getState().start('u1');
    emit([profile({ photoPath: 'users/u1/profiles/p1.jpg' }), profile({ id: 'p2' })]);
    await flush();
    expect(photos.downloadUrl).toHaveBeenCalledTimes(1);
    expect(useStore.getState().photoUrls).toEqual({
      p1: 'https://cdn/users/u1/profiles/p1.jpg',
    });
  });

  it('edits name and icon, replaces and removes photos', async () => {
    const { useStore, emit, repo, photos } = setup();
    useStore.getState().start('u1');
    emit([profile({ photoPath: 'users/u1/profiles/p1.jpg' })]);

    await useStore.getState().updateProfile('p1', { name: ' Ana B ', avatarIcon: 'run' });
    expect(repo.update).toHaveBeenLastCalledWith('u1', 'p1', { name: 'Ana B', avatarIcon: 'run' });

    await useStore.getState().updateProfile('p1', {
      name: 'Ana B',
      avatarIcon: 'run',
      photoUri: 'file:///b.jpg',
    });
    expect(photos.upload).toHaveBeenCalledWith('users/u1/profiles/p1.jpg', 'file:///b.jpg');

    await useStore.getState().updateProfile('p1', {
      name: 'Ana B',
      avatarIcon: 'run',
      removePhoto: true,
    });
    expect(repo.update).toHaveBeenLastCalledWith('u1', 'p1', {
      name: 'Ana B',
      avatarIcon: 'run',
      photoPath: null,
    });
    expect(photos.remove).toHaveBeenCalledWith('users/u1/profiles/p1.jpg');
  });

  it('counts workouts and deletes the profile, its workouts and its photo (criterion 6)', async () => {
    const { useStore, emit, repo, photos } = setup();
    useStore.getState().start('u1');
    emit([profile({ photoPath: 'users/u1/profiles/p1.jpg' })]);
    await expect(useStore.getState().countWorkouts('p1')).resolves.toBe(3);
    await useStore.getState().deleteProfile('p1');
    await flush();
    expect(repo.delete).toHaveBeenCalledWith('u1', 'p1');
    expect(photos.remove).toHaveBeenCalledWith('users/u1/profiles/p1.jpg');
  });

  it('surfaces a subscription error', () => {
    const { useStore, fail } = setup();
    useStore.getState().start('u1');
    fail({ code: 'permission-denied' });
    expect(useStore.getState().error).toBe("Couldn't load your data. Please try again.");
  });
});
