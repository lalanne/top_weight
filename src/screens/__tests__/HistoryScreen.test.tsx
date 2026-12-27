// Spec 005: History.
import { act, fireEvent, render, screen, within } from '@testing-library/react-native';

import { makeFakeDataStores } from '../../__tests__/helpers/fakeDataStores';
import { fakeTs } from '../../data/__tests__/helpers/fakeFirestore';
import { haptics } from '../../haptics';
import { HistoryScreen } from '../HistoryScreen';

let mockData: ReturnType<typeof makeFakeDataStores>;
jest.mock('../../profiles/store', () => ({
  get useProfilesStore() {
    return mockData.useProfilesStore;
  },
}));
jest.mock('../../exercises/store', () => ({
  get useExercisesStore() {
    return mockData.useExercisesStore;
  },
}));
jest.mock('../../workouts/store', () => ({
  get useWorkoutsStore() {
    return mockData.useWorkoutsStore;
  },
}));
jest.mock('../../haptics', () => ({
  haptics: { selection: jest.fn(), light: jest.fn(), medium: jest.fn(), success: jest.fn() },
}));
jest.mock('@react-native-community/datetimepicker', () => {
  const { View } = require('react-native');
  return { __esModule: true, default: (props: object) => <View {...props} /> };
});

const NOW = new Date(2026, 11, 27, 18, 0);
const none = {
  weight: null,
  reps: null,
  series: null,
  distance: null,
  isIndoor: null,
  seconds: null,
};

function seed() {
  const docs = mockData.firestore.docs;
  docs.set('users/u1/profiles/dad', { name: 'Dad', avatarIcon: 'dumbbell', createdAt: fakeTs(2) });
  docs.set('users/u1/profiles/ana', { name: 'Ana', avatarIcon: null, createdAt: fakeTs(1) });
  docs.set('users/u1/exercises/bench', {
    name: 'Bench press',
    type: 'strength',
    createdAt: fakeTs(4),
  });
  docs.set('users/u1/exercises/run', { name: 'Run', type: 'distance', createdAt: fakeTs(3) });
  docs.set('users/u1/exercises/pullups', {
    name: 'Pull-ups',
    type: 'repsOnly',
    createdAt: fakeTs(2),
  });
  docs.set('users/u1/exercises/plank', { name: 'Plank', type: 'timed', createdAt: fakeTs(1) });
  const w = (id: string, data: object) => docs.set(`users/u1/workouts/${id}`, { ...none, ...data });
  w('w-bench', {
    profileId: 'dad',
    exerciseId: 'bench',
    date: fakeTs(new Date(2026, 11, 27, 17, 5).getTime()),
    weight: 42.5,
    reps: 10,
    series: 3,
  });
  w('w-run', {
    profileId: 'ana',
    exerciseId: 'run',
    date: fakeTs(new Date(2026, 11, 27, 7, 30).getTime()),
    distance: 5.2,
    isIndoor: false,
  });
  w('w-pullups', {
    profileId: 'dad',
    exerciseId: 'pullups',
    date: fakeTs(new Date(2026, 11, 26, 19, 0).getTime()),
    reps: 12,
    series: 3,
  });
  w('w-plank', {
    profileId: 'ana',
    exerciseId: 'plank',
    date: fakeTs(new Date(2026, 11, 21, 9, 0).getTime()),
    seconds: 45,
    series: 3,
  });
  mockData.useProfilesStore.getState().start('u1');
  mockData.useExercisesStore.getState().start('u1');
  mockData.useWorkoutsStore.getState().start('u1');
}

async function renderHistory() {
  await render(<HistoryScreen />);
  await act(async () => {});
}

const sectionTitles = () =>
  screen
    .getAllByTestId(/^history-section-/)
    .map((el) => within(el).getByRole('header').props.children);
const rowIds = () =>
  screen.getAllByTestId(/^workout-row-[^-]+-[^-]+$/).map((el) => el.props.testID as string);

beforeEach(() => {
  jest.useFakeTimers({ now: NOW, doNotFake: ['nextTick', 'setImmediate', 'queueMicrotask'] });
  jest.clearAllMocks();
  mockData = makeFakeDataStores();
});
afterEach(() => {
  jest.useRealTimers();
});

describe('HistoryScreen', () => {
  it('shows the empty state with no workouts (criterion 6)', async () => {
    await renderHistory();
    expect(screen.getByText('No workouts yet')).toBeTruthy();
    expect(screen.getByText(/Record tab/)).toBeTruthy();
  });

  it('groups by day, newest first (criterion 1)', async () => {
    seed();
    await renderHistory();
    expect(sectionTitles()).toEqual(['Today', 'Yesterday', 'Dec 21, 2026']);
    expect(rowIds()).toEqual([
      'workout-row-w-bench',
      'workout-row-w-run',
      'workout-row-w-pullups',
      'workout-row-w-plank',
    ]);
  });

  it('shows avatar, name, time, exercise and summary per row (criterion 2)', async () => {
    seed();
    await renderHistory();
    const row = within(screen.getByTestId('workout-row-w-bench'));
    expect(row.getByText('Dad')).toBeTruthy();
    expect(row.getByText('17:05')).toBeTruthy();
    expect(row.getByText('Bench press')).toBeTruthy();
    expect(row.getByTestId('workout-row-w-bench-avatar-icon')).toBeTruthy();
    expect(screen.getByTestId('workout-summary-w-bench')).toHaveTextContent(
      '42.5 kg × 10 reps × 3 series',
    );
    expect(screen.getByTestId('workout-summary-w-run')).toHaveTextContent('5.2 km, outdoors');
    expect(screen.getByTestId('workout-summary-w-pullups')).toHaveTextContent('12 reps × 3 series');
    expect(screen.getByTestId('workout-summary-w-plank')).toHaveTextContent('45s × 3 series');
  });

  it('edits the same document and moves it to its new day (criterion 3)', async () => {
    seed();
    await renderHistory();
    await fireEvent.press(screen.getByTestId('workout-row-w-bench'));
    const editor = within(screen.getByTestId('workout-editor'));
    expect(editor.getByText('Dad')).toBeTruthy();
    expect(editor.getByText('Bench press')).toBeTruthy();
    expect(screen.getByTestId('input-weight-value')).toHaveTextContent('42.5');
    expect(screen.queryByTestId('input-distance-value')).toBeNull();

    await fireEvent.press(screen.getByTestId('input-reps-increment'));
    await fireEvent.press(screen.getByTestId('edit-date-field'));
    const picker = screen.getByTestId('edit-date-field-picker');
    expect(picker.props.maximumDate).toEqual(NOW);
    const yesterday = new Date(2026, 11, 26, 20, 0);
    await fireEvent(picker, 'onValueChange', { type: 'set' }, yesterday);
    await fireEvent.press(screen.getByTestId('edit-save'));
    await act(async () => {});

    expect(haptics.success).toHaveBeenCalled();
    expect(screen.queryByTestId('workout-editor')).toBeNull();
    const workouts = [...mockData.firestore.docs.keys()].filter((k) => k.includes('/workouts/'));
    expect(workouts).toHaveLength(4);
    expect(mockData.firestore.writes.at(-1)).toMatchObject({
      op: 'update',
      path: 'users/u1/workouts/w-bench',
      data: {
        date: yesterday,
        weight: 42.5,
        reps: 11,
        series: 3,
        distance: null,
        updatedAt: expect.anything(),
      },
    });
    expect(sectionTitles()).toEqual(['Today', 'Yesterday', 'Dec 21, 2026']);
    expect(rowIds()).toEqual([
      'workout-row-w-run',
      'workout-row-w-bench',
      'workout-row-w-pullups',
      'workout-row-w-plank',
    ]);
  });

  it('also edits from the Edit action, and cancel changes nothing', async () => {
    seed();
    await renderHistory();
    await fireEvent.press(screen.getByTestId('workout-row-w-run-edit'));
    expect(screen.getByTestId('input-distance-value')).toHaveTextContent('5.2');
    expect(screen.getByTestId('input-indoor-1')).toBeSelected();
    await fireEvent.press(screen.getByTestId('edit-cancel'));
    expect(screen.queryByTestId('workout-editor')).toBeNull();
    expect(mockData.firestore.writes).toHaveLength(0);
  });

  it('never moves a workout into the future', async () => {
    seed();
    await renderHistory();
    await fireEvent.press(screen.getByTestId('workout-row-w-plank'));
    await fireEvent.press(screen.getByTestId('edit-date-field'));
    await fireEvent(
      screen.getByTestId('edit-date-field-picker'),
      'onValueChange',
      { type: 'set' },
      new Date(2027, 0, 1),
    );
    expect(screen.getByTestId('edit-date-field')).toHaveTextContent('Dec 27, 2026, 18:00');
  });

  it('deletes with a medium haptic and no confirmation (criterion 4)', async () => {
    seed();
    await renderHistory();
    await fireEvent.press(screen.getByTestId('workout-row-w-pullups-delete'));
    await act(async () => {});
    expect(haptics.medium).toHaveBeenCalled();
    expect(mockData.firestore.docs.has('users/u1/workouts/w-pullups')).toBe(false);
    expect(screen.queryByTestId('workout-row-w-pullups')).toBeNull();
    expect(sectionTitles()).toEqual(['Today', 'Dec 21, 2026']);
  });

  it('shows a write error', async () => {
    seed();
    await renderHistory();
    jest
      .spyOn(mockData.firestore.fs, 'deleteDoc')
      .mockRejectedValueOnce({ code: 'permission-denied' });
    await fireEvent.press(screen.getByTestId('workout-row-w-pullups-delete'));
    await act(async () => {});
    expect(screen.getByText("Couldn't save your change. Please try again.")).toBeTruthy();
  });
});
