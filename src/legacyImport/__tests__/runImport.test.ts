import { runImport } from '../runImport';
import type { LegacyData } from '../readLegacyStore';

// Spec 012: wires the import to the signed-in account, what it already
// holds, the app's repositories and photo storage.
const mockImport = jest.fn(async () => ({ workouts: 1 }));
jest.mock('../importLegacyData', () => ({
  importLegacyData: (...args: unknown[]) => (mockImport as jest.Mock)(...args),
}));
jest.mock('../legacyStore', () => ({ preparePhoto: jest.fn() }));
jest.mock('../../data/firestore', () => ({ firestoreFns: {} }));
jest.mock('../../profiles/photoStorage', () => ({ photoStorage: { upload: jest.fn() } }));

let mockUser: { uid: string } | null = { uid: 'u1' };
const mockState = {
  profiles: {
    loaded: true,
    profiles: [{ id: 'p1', name: 'Dad', photoPath: null, avatarIcon: null }],
  },
  exercises: { loaded: true, exercises: [{ id: 'e1', name: 'Run', type: 'distance' }] },
  workouts: { loaded: true, workouts: [{ id: 'w1' }, { id: 'w2' }] },
};
const mockSetWorkoutsState = jest.fn();
jest.mock('../../auth/store', () => ({
  useAuthStore: { getState: () => ({ user: mockUser }) },
}));
jest.mock('../../profiles/store', () => ({
  useProfilesStore: { getState: () => mockState.profiles },
}));
jest.mock('../../exercises/store', () => ({
  useExercisesStore: { getState: () => mockState.exercises },
}));
jest.mock('../../workouts/store', () => ({
  useWorkoutsStore: {
    getState: () => mockState.workouts,
    setState: (s: unknown) => mockSetWorkoutsState(s),
  },
}));

const DATA = { profiles: [], exercises: [], workouts: [], skippedWorkouts: 0 } as LegacyData;

beforeEach(() => {
  mockUser = { uid: 'u1' };
  mockState.profiles.loaded = true;
  mockImport.mockClear();
});

describe('runImport', () => {
  it('imports into the signed-in account, matching what it already holds', async () => {
    await expect(runImport(DATA)).resolves.toEqual({ workouts: 1 });
    expect(mockImport).toHaveBeenCalledWith(
      DATA,
      expect.objectContaining({
        uid: 'u1',
        existing: {
          profiles: [{ id: 'p1', name: 'Dad', photoPath: null }],
          exercises: [{ id: 'e1', name: 'Run', type: 'distance' }],
          workoutIds: ['w1', 'w2'],
        },
      }),
    );
  });

  it('shows the app’s save error when a write is rejected', async () => {
    await runImport(DATA);
    const deps = (mockImport.mock.calls[0] as unknown[])[1] as { onWriteError(e: unknown): void };
    deps.onWriteError(new Error('rules'));
    expect(mockSetWorkoutsState).toHaveBeenCalledWith({ error: expect.any(String) });
  });

  it('refuses without a signed-in account', async () => {
    mockUser = null;
    await expect(runImport(DATA)).rejects.toThrow('No signed-in account.');
    expect(mockImport).not.toHaveBeenCalled();
  });

  it('refuses while the account’s data is still loading, so nothing is duplicated', async () => {
    mockState.profiles.loaded = false;
    await expect(runImport(DATA)).rejects.toThrow();
    expect(mockImport).not.toHaveBeenCalled();
  });
});
