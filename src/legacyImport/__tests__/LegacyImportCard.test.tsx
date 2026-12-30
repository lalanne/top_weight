import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { LegacyImportCard } from '../LegacyImportCard';
import type { LegacyData } from '../readLegacyStore';

// Spec 012, criterion 7.
const mockLoad = jest.fn<Promise<LegacyData | null>, []>();
jest.mock('../legacyStore', () => ({ loadLegacyStore: () => mockLoad() }));
const mockRun = jest.fn();
jest.mock('../runImport', () => ({ runImport: (data: unknown) => mockRun(data) }));
const mockSuccess = jest.fn();
jest.mock('../../haptics', () => ({ haptics: { success: () => mockSuccess() } }));

const date = new Date(0);
const none = {
  weight: null,
  reps: null,
  series: null,
  distance: null,
  isIndoor: null,
  seconds: null,
};
const DATA: LegacyData = {
  profiles: [
    { id: 'p1', name: 'Dad', avatarIcon: null, photo: null },
    { id: 'p2', name: 'Sofía', avatarIcon: null, photo: null },
  ],
  exercises: [{ id: 'e1', name: 'Run', type: 'distance' }],
  workouts: [
    { id: 'w1', profileId: 'p1', exerciseId: 'e1', date, ...none, distance: 1, isIndoor: false },
    { id: 'w2', profileId: 'p2', exerciseId: 'e1', date, ...none, distance: 2, isIndoor: true },
    { id: 'w3', profileId: 'p2', exerciseId: 'e1', date, ...none, distance: 3, isIndoor: true },
  ],
  skippedWorkouts: 0,
};

beforeEach(() => {
  mockLoad.mockReset();
  mockRun.mockReset();
  mockSuccess.mockReset();
});

describe('LegacyImportCard', () => {
  it('shows nothing when this phone has no previous-version data', async () => {
    mockLoad.mockResolvedValue(null);
    await render(<LegacyImportCard />);
    await waitFor(() => expect(mockLoad).toHaveBeenCalled());
    expect(screen.queryByTestId('legacy-import')).toBeNull();
  });

  it('shows the counts and imports on tap', async () => {
    mockLoad.mockResolvedValue(DATA);
    mockRun.mockResolvedValue({
      profiles: 2,
      exercises: 1,
      workouts: 3,
      skippedWorkouts: 0,
      photos: 0,
      failedPhotos: 0,
    });
    await render(<LegacyImportCard />);

    expect(
      await screen.findByText(
        'This phone has data from the previous version: 2 profiles, 1 exercise, 3 workouts.',
      ),
    ).toBeTruthy();
    await fireEvent.press(screen.getByTestId('legacy-import-button'));

    expect(mockRun).toHaveBeenCalledWith(DATA);
    expect(await screen.findByText('Imported 2 profiles, 1 exercise, 3 workouts.')).toBeTruthy();
    expect(screen.getByText('Import again')).toBeTruthy();
    expect(mockSuccess).toHaveBeenCalled();
  });

  it('reports skipped workouts and photos that could not be uploaded', async () => {
    mockLoad.mockResolvedValue(DATA);
    mockRun.mockResolvedValue({
      profiles: 0,
      exercises: 0,
      workouts: 0,
      skippedWorkouts: 2,
      photos: 0,
      failedPhotos: 1,
    });
    await render(<LegacyImportCard />);
    await fireEvent.press(await screen.findByTestId('legacy-import-button'));

    expect(await screen.findByText(/Imported 0 profiles, 0 exercises, 0 workouts\./)).toBeTruthy();
    expect(
      screen.getByText(/2 workouts without a profile or exercise were skipped\./),
    ).toBeTruthy();
    expect(
      screen.getByText(/1 photo couldn’t be uploaded\. Check your connection and import again\./),
    ).toBeTruthy();
  });

  it('says so when the previous version’s data can’t be read', async () => {
    mockLoad.mockRejectedValue(new Error('no such column'));
    await render(<LegacyImportCard />);
    expect(
      await screen.findByText(
        'This phone has data from the previous version, but it couldn’t be read. Nothing was changed.',
      ),
    ).toBeTruthy();
    expect(screen.queryByTestId('legacy-import-button')).toBeNull();
  });

  it('shows an error and keeps the button when the import fails', async () => {
    mockLoad.mockResolvedValue(DATA);
    mockRun.mockRejectedValue(new Error('No signed-in account.'));
    await render(<LegacyImportCard />);
    await fireEvent.press(await screen.findByTestId('legacy-import-button'));
    expect(await screen.findByText('The import didn’t finish. Please try again.')).toBeTruthy();
    expect(screen.getByTestId('legacy-import-button')).toBeTruthy();
  });
});
