// Spec 003, criteria 1, 3, 6 at the repository level.
import { fakeTs, makeFakeFirestore, SERVER_TS } from '../../data/__tests__/helpers/fakeFirestore';
import { createProfileRepository, profilePhotoPath } from '../profileRepository';

function setup() {
  const f = makeFakeFirestore();
  return { ...f, repo: createProfileRepository(f.fs as never) };
}

describe('profileRepository', () => {
  it('builds the Storage path for a profile photo', () => {
    expect(profilePhotoPath('u1', 'p1')).toBe('users/u1/profiles/p1.jpg');
  });

  it('creates users/{uid}/profiles/{id} with exactly the spec fields', async () => {
    const { repo, writes } = setup();
    await repo.create('u1', 'p1', { name: 'Ana', avatarIcon: 'star' });
    expect(writes).toEqual([
      {
        op: 'set',
        path: 'users/u1/profiles/p1',
        data: {
          name: 'Ana',
          avatarIcon: 'star',
          photoPath: null,
          createdAt: SERVER_TS,
          updatedAt: SERVER_TS,
        },
      },
    ]);
  });

  it('updates only the given fields and bumps updatedAt', async () => {
    const { repo, writes } = setup();
    await repo.create('u1', 'p1', { name: 'Ana', avatarIcon: null });
    await repo.update('u1', 'p1', { photoPath: 'users/u1/profiles/p1.jpg' });
    expect(writes[1]).toEqual({
      op: 'update',
      path: 'users/u1/profiles/p1',
      data: { photoPath: 'users/u1/profiles/p1.jpg', updatedAt: SERVER_TS },
    });
  });

  it('streams profiles newest first, pending writes on top', async () => {
    const { repo, docs } = setup();
    docs.set('users/u1/profiles/old', { name: 'Old', createdAt: fakeTs(1000) });
    docs.set('users/u1/profiles/new', { name: 'New', createdAt: fakeTs(2000), avatarIcon: 'run' });
    docs.set('users/u2/profiles/other', { name: 'Not mine', createdAt: fakeTs(3000) });
    const seen: string[][] = [];
    const stop = repo.subscribe('u1', (list) => seen.push(list.map((p) => p.name)), jest.fn());
    expect(seen[0]).toEqual(['New', 'Old']);
    await repo.create('u1', 'p9', { name: 'Pending', avatarIcon: null });
    expect(seen[seen.length - 1]).toEqual(['Pending', 'New', 'Old']);
    stop();
  });

  it('maps documents to profiles, tolerating missing optional fields', () => {
    const { repo, docs } = setup();
    docs.set('users/u1/profiles/p1', { name: 'Ana', createdAt: fakeTs(5) });
    const cb = jest.fn();
    repo.subscribe('u1', cb, jest.fn());
    expect(cb).toHaveBeenCalledWith([
      { id: 'p1', name: 'Ana', avatarIcon: null, photoPath: null, createdAt: new Date(5) },
    ]);
  });

  it('counts a profile’s workouts', async () => {
    const { repo, docs } = setup();
    docs.set('users/u1/workouts/w1', { profileId: 'p1' });
    docs.set('users/u1/workouts/w2', { profileId: 'p1' });
    docs.set('users/u1/workouts/w3', { profileId: 'p2' });
    await expect(repo.countWorkouts('u1', 'p1')).resolves.toBe(2);
  });

  it('deletes the profile and its workouts in batches, nobody else’s (criterion 6)', async () => {
    const { repo, docs, commits } = setup();
    docs.set('users/u1/profiles/p1', { name: 'Ana' });
    for (let i = 0; i < 450; i++) docs.set(`users/u1/workouts/w${i}`, { profileId: 'p1' });
    docs.set('users/u1/workouts/keep', { profileId: 'p2' });

    await repo.delete('u1', 'p1');

    expect(docs.has('users/u1/profiles/p1')).toBe(false);
    expect([...docs.keys()].filter((p) => p.includes('/workouts/'))).toEqual([
      'users/u1/workouts/keep',
    ]);
    expect(Math.max(...commits)).toBeLessThanOrEqual(400);
  });
});
