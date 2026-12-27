// Spec 007: Evolution and Compare.
import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { makeFakeDataStores } from '../../__tests__/helpers/fakeDataStores';
import { fakeTs } from '../../data/__tests__/helpers/fakeFirestore';
import { CompareScreen } from '../CompareScreen';
import { EvolutionScreen } from '../EvolutionScreen';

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

const none = {
  weight: null,
  reps: null,
  series: null,
  distance: null,
  isIndoor: null,
  seconds: null,
};
const day = (d: number) => fakeTs(new Date(2026, 11, d, 10).getTime());

function seed() {
  const docs = mockData.firestore.docs;
  docs.set('users/u1/profiles/ana', { name: 'Ana', avatarIcon: null, createdAt: fakeTs(1) });
  docs.set('users/u1/profiles/bob', { name: 'Bob', avatarIcon: null, createdAt: fakeTs(2) });
  docs.set('users/u1/profiles/cat', { name: 'Cat', avatarIcon: null, createdAt: fakeTs(3) });
  docs.set('users/u1/profiles/idle', { name: 'Idle', avatarIcon: null, createdAt: fakeTs(4) });
  docs.set('users/u1/exercises/bench', { name: 'Bench', type: 'strength', createdAt: fakeTs(1) });
  docs.set('users/u1/exercises/plank', { name: 'Plank', type: 'timed', createdAt: fakeTs(2) });
  docs.set('users/u1/exercises/unused', { name: 'Unused', type: 'strength', createdAt: fakeTs(3) });
  const w = (id: string, data: object) => docs.set(`users/u1/workouts/${id}`, { ...none, ...data });
  [1, 3, 8, 15, 20].forEach((d, i) =>
    w(`ana-bench-${d}`, {
      profileId: 'ana',
      exerciseId: 'bench',
      date: day(d),
      weight: 10 * (i + 1),
      reps: 10,
      series: 1,
    }),
  );
  w('ana-plank', { profileId: 'ana', exerciseId: 'plank', date: day(2), seconds: 30, series: 1 });
  w('bob-plank', { profileId: 'bob', exerciseId: 'plank', date: day(3), seconds: 45, series: 2 });
  w('cat-plank', { profileId: 'cat', exerciseId: 'plank', date: day(4), seconds: 60, series: 1 });
  w('bob-bench', {
    profileId: 'bob',
    exerciseId: 'bench',
    date: day(5),
    weight: 20,
    reps: 5,
    series: 1,
  });
  mockData.useProfilesStore.getState().start('u1');
  mockData.useExercisesStore.getState().start('u1');
  mockData.useWorkoutsStore.getState().start('u1');
}

async function show(ui: React.ReactElement) {
  await render(ui);
  await act(async () => {});
}
async function pick(picker: string, value: string) {
  await fireEvent.press(screen.getByTestId(picker));
  await fireEvent.press(screen.getByTestId(`${picker}-option-${value}`));
}
const options = (picker: string) =>
  screen
    .getAllByTestId(new RegExp(`^${picker}-option-`))
    .map((el) => el.props.testID.split('-option-')[1]);

beforeEach(() => {
  mockData = makeFakeDataStores();
});

describe('EvolutionScreen', () => {
  it('shows an empty state with no workouts (criterion 7)', async () => {
    await show(<EvolutionScreen />);
    expect(screen.getByText('No progress to show yet')).toBeTruthy();
  });

  it('plots one point per workout at its volume, labelled (criterion 1)', async () => {
    seed();
    await show(<EvolutionScreen />);
    await pick('evolution-profile', 'ana');
    await pick('evolution-exercise', 'bench');
    const points = screen.getAllByTestId(/^chart-point-ana-\d+$/);
    expect(points).toHaveLength(5);
    const xs = points.map((p) => p.props.cx);
    expect([...xs].sort((a, b) => a - b)).toEqual(xs);
    expect(screen.getByText('volume (kg)')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('chart-point-ana-4'));
    expect(screen.getByTestId('chart-tooltip')).toHaveTextContent('Dec 20, 2026: 500 volume (kg)');
  });

  it('offers only profiles with workouts and exercises the profile did (criterion 2)', async () => {
    seed();
    await show(<EvolutionScreen />);
    await fireEvent.press(screen.getByTestId('evolution-profile'));
    expect(options('evolution-profile')).toEqual(['ana', 'bob', 'cat']);
    await fireEvent.press(screen.getByTestId('evolution-profile-option-cat'));
    await fireEvent.press(screen.getByTestId('evolution-exercise'));
    expect(options('evolution-exercise')).toEqual(['plank']);
  });

  it('starts on the first profile and its first exercise', async () => {
    seed();
    await show(<EvolutionScreen />);
    expect(screen.getByTestId('evolution-profile')).toHaveTextContent(/Ana/);
    expect(screen.getByTestId('evolution-exercise')).toHaveTextContent(/Bench/);
    expect(screen.getAllByTestId(/^chart-point-ana-\d+$/)).toHaveLength(5);
  });
});

describe('CompareScreen', () => {
  it('shows an empty state with no workouts (criterion 7)', async () => {
    await show(<CompareScreen />);
    expect(screen.getByText('Nothing to compare yet')).toBeTruthy();
  });

  it('selects everyone who did the exercise: one line each, distinct colors, legend (criterion 3)', async () => {
    seed();
    await show(<CompareScreen />);
    await pick('compare-exercise', 'plank');
    for (const id of ['ana', 'bob', 'cat']) {
      expect(screen.getByTestId(`compare-profile-${id}`)).toBeSelected();
      expect(screen.getByTestId(`chart-line-${id}`)).toBeTruthy();
    }
    expect(screen.queryByTestId('compare-profile-idle')).toBeNull();
    const strokes = ['ana', 'bob', 'cat'].map(
      (id) => screen.getByTestId(`chart-line-${id}`).props.stroke,
    );
    expect(new Set(strokes.map((s) => JSON.stringify(s))).size).toBe(3);
    expect(screen.getByTestId('compare-profile-bob-avatar-initials')).toBeTruthy();
    expect(screen.getByText('total seconds')).toBeTruthy();
  });

  it('toggles a profile off and on', async () => {
    seed();
    await show(<CompareScreen />);
    await pick('compare-exercise', 'plank');
    await fireEvent.press(screen.getByTestId('compare-profile-bob'));
    expect(screen.getByTestId('compare-profile-bob')).not.toBeSelected();
    expect(screen.queryByTestId('chart-line-bob')).toBeNull();
    await fireEvent.press(screen.getByTestId('compare-profile-bob'));
    expect(screen.getByTestId('chart-line-bob')).toBeTruthy();
  });

  it('keeps the still-valid selection when the exercise changes (criterion 4)', async () => {
    seed();
    await show(<CompareScreen />);
    await pick('compare-exercise', 'plank'); // ana, bob, cat did it
    await fireEvent.press(screen.getByTestId('compare-profile-bob')); // {ana, cat}
    await pick('compare-exercise', 'bench'); // only ana and bob did it
    expect(screen.getByTestId('compare-profile-ana')).toBeSelected();
    expect(screen.getByTestId('compare-profile-bob')).not.toBeSelected();
    expect(screen.queryByTestId('compare-profile-cat')).toBeNull();
    expect(screen.getByTestId('chart-line-ana')).toBeTruthy();
    expect(screen.queryByTestId('chart-line-bob')).toBeNull();
  });

  it('selects everyone when no selection would remain (criterion 4)', async () => {
    seed();
    await show(<CompareScreen />);
    await pick('compare-exercise', 'plank');
    await fireEvent.press(screen.getByTestId('compare-profile-ana'));
    await fireEvent.press(screen.getByTestId('compare-profile-bob')); // {cat}
    await pick('compare-exercise', 'bench'); // ana, bob → none kept → all
    expect(screen.getByTestId('compare-profile-ana')).toBeSelected();
    expect(screen.getByTestId('compare-profile-bob')).toBeSelected();
  });

  it('asks to choose someone when everyone is deselected', async () => {
    seed();
    await show(<CompareScreen />);
    await pick('compare-exercise', 'bench');
    await fireEvent.press(screen.getByTestId('compare-profile-ana'));
    await fireEvent.press(screen.getByTestId('compare-profile-bob'));
    expect(screen.getByText(/Choose who to compare/)).toBeTruthy();
    expect(screen.queryByTestId(/^chart-line-/)).toBeNull();
  });
});
