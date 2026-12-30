import { importLegacyData, type ImportDeps } from '../importLegacyData';
import type { LegacyData } from '../readLegacyStore';

// Spec 012, criteria 3, 4 and 5.
const UID = 'uid-1';
const PHOTO = new Uint8Array([0xff, 0xd8, 1]);
const date = new Date('2026-05-04T18:30:00.000Z');
const strength = { weight: 80, reps: 8, series: 3, distance: null, isIndoor: null, seconds: null };

function legacy(): LegacyData {
  return {
    profiles: [
      { id: 'p-dad', name: 'Dad', avatarIcon: null, photo: PHOTO },
      { id: 'p-kid', name: 'Sofía', avatarIcon: 'run', photo: null },
    ],
    exercises: [
      { id: 'e-bench', name: 'Bench press', type: 'strength' },
      { id: 'e-run', name: 'Run', type: 'distance' },
    ],
    workouts: [
      { id: 'w1', profileId: 'p-dad', exerciseId: 'e-bench', date, ...strength },
      {
        id: 'w2',
        profileId: 'p-kid',
        exerciseId: 'e-run',
        date,
        weight: null,
        reps: null,
        series: null,
        distance: 2.5,
        isIndoor: true,
        seconds: null,
      },
    ],
    skippedWorkouts: 1,
  };
}

function deps(existing: Partial<ImportDeps['existing']> = {}) {
  const d = {
    uid: UID,
    existing: { profiles: [], exercises: [], workoutIds: [], ...existing },
    profiles: {
      create: jest.fn(() => Promise.resolve()),
      update: jest.fn(() => Promise.resolve()),
    },
    exercises: { create: jest.fn(() => Promise.resolve()) },
    workouts: { create: jest.fn(() => Promise.resolve()) },
    photos: { upload: jest.fn(() => Promise.resolve()) },
    preparePhoto: jest.fn(() => Promise.resolve('file:///cache/p.jpg')),
    onWriteError: jest.fn(),
  } satisfies ImportDeps;
  return d;
}

describe('importLegacyData', () => {
  it('creates everything with the old ids into an empty account', async () => {
    const d = deps();
    const result = await importLegacyData(legacy(), d);

    expect(d.profiles.create).toHaveBeenCalledWith(UID, 'p-dad', { name: 'Dad', avatarIcon: null });
    expect(d.profiles.create).toHaveBeenCalledWith(UID, 'p-kid', {
      name: 'Sofía',
      avatarIcon: 'run',
    });
    expect(d.exercises.create).toHaveBeenCalledWith(UID, 'e-bench', {
      name: 'Bench press',
      type: 'strength',
    });
    expect(d.exercises.create).toHaveBeenCalledWith(UID, 'e-run', {
      name: 'Run',
      type: 'distance',
    });
    expect(d.workouts.create).toHaveBeenCalledWith(UID, 'w1', {
      profileId: 'p-dad',
      exerciseId: 'e-bench',
      date,
      ...strength,
    });
    expect(d.workouts.create).toHaveBeenCalledTimes(2);
    expect(result).toEqual({
      profiles: 2,
      exercises: 2,
      workouts: 2,
      skippedWorkouts: 1,
      photos: 1,
      failedPhotos: 0,
    });
  });

  it('reuses a profile and exercise with the same name and points workouts at them', async () => {
    const d = deps({
      profiles: [{ id: 'new-dad', name: ' dad ', photoPath: null }],
      exercises: [
        { id: 'new-bench', name: 'BENCH PRESS', type: 'strength' },
        { id: 'new-run', name: 'Run', type: 'strength' }, // same name, other type: not reused
      ],
    });
    const result = await importLegacyData(legacy(), d);

    expect(d.profiles.create).not.toHaveBeenCalledWith(UID, 'p-dad', expect.anything());
    expect(d.exercises.create).not.toHaveBeenCalledWith(UID, 'e-bench', expect.anything());
    expect(d.exercises.create).toHaveBeenCalledWith(UID, 'e-run', {
      name: 'Run',
      type: 'distance',
    });
    expect(d.workouts.create).toHaveBeenCalledWith(
      UID,
      'w1',
      expect.objectContaining({ profileId: 'new-dad', exerciseId: 'new-bench' }),
    );
    expect(result).toMatchObject({ profiles: 1, exercises: 1, workouts: 2 });
  });

  it('writes nothing when run again', async () => {
    const d = deps({
      profiles: [
        { id: 'p-dad', name: 'Dad', photoPath: `users/${UID}/profiles/p-dad.jpg` },
        { id: 'p-kid', name: 'Sofía', photoPath: null },
      ],
      exercises: [
        { id: 'e-bench', name: 'Bench press', type: 'strength' },
        { id: 'e-run', name: 'Run', type: 'distance' },
      ],
      workoutIds: ['w1', 'w2'],
    });
    const result = await importLegacyData(legacy(), d);

    expect(d.profiles.create).not.toHaveBeenCalled();
    expect(d.profiles.update).not.toHaveBeenCalled();
    expect(d.exercises.create).not.toHaveBeenCalled();
    expect(d.workouts.create).not.toHaveBeenCalled();
    expect(d.photos.upload).not.toHaveBeenCalled();
    expect(result).toMatchObject({ profiles: 0, exercises: 0, workouts: 0, photos: 0 });
  });

  it('uploads the old photo to the profile path and sets photoPath', async () => {
    const d = deps();
    await importLegacyData(legacy(), d);

    expect(d.preparePhoto).toHaveBeenCalledWith(PHOTO);
    expect(d.photos.upload).toHaveBeenCalledWith(
      `users/${UID}/profiles/p-dad.jpg`,
      'file:///cache/p.jpg',
    );
    expect(d.profiles.update).toHaveBeenCalledWith(UID, 'p-dad', {
      photoPath: `users/${UID}/profiles/p-dad.jpg`,
    });
  });

  it('gives a reused profile without a photo the old one, but keeps an existing photo', async () => {
    const without = deps({ profiles: [{ id: 'new-dad', name: 'Dad', photoPath: null }] });
    await importLegacyData(legacy(), without);
    expect(without.photos.upload).toHaveBeenCalledWith(
      `users/${UID}/profiles/new-dad.jpg`,
      'file:///cache/p.jpg',
    );

    const withPhoto = deps({
      profiles: [{ id: 'new-dad', name: 'Dad', photoPath: `users/${UID}/profiles/new-dad.jpg` }],
    });
    await importLegacyData(legacy(), withPhoto);
    expect(withPhoto.photos.upload).not.toHaveBeenCalled();
  });

  it('still imports everything else when a photo upload fails, and reports it', async () => {
    const d = deps();
    d.photos.upload.mockRejectedValueOnce(new Error('offline'));
    const result = await importLegacyData(legacy(), d);

    expect(d.profiles.update).not.toHaveBeenCalled();
    expect(d.workouts.create).toHaveBeenCalledTimes(2);
    expect(result).toMatchObject({ photos: 0, failedPhotos: 1, workouts: 2 });
  });

  it('reports a rejected write without waiting for writes to be acknowledged', async () => {
    const d = deps();
    d.workouts.create.mockReturnValueOnce(Promise.reject(new Error('rules')));
    await importLegacyData(legacy(), d);
    await new Promise((r) => setTimeout(r, 0));
    expect(d.onWriteError).toHaveBeenCalledTimes(1);
  });
});
