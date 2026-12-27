// Spec 006, criteria 4 and 6 (and 3/5 end to end): Tops.
import { act, render, screen, within } from '@testing-library/react-native';

import { makeFakeDataStores } from '../../__tests__/helpers/fakeDataStores';
import { fakeTs } from '../../data/__tests__/helpers/fakeFirestore';
import { TopsScreen } from '../TopsScreen';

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
  docs.set('users/u1/profiles/zoe', { name: 'Zoe', avatarIcon: 'star', createdAt: fakeTs(3) });
  docs.set('users/u1/profiles/ana', { name: 'Ana', avatarIcon: null, createdAt: fakeTs(2) });
  docs.set('users/u1/profiles/idle', { name: 'Bob', avatarIcon: null, createdAt: fakeTs(1) });
  docs.set('users/u1/exercises/squat', { name: 'Squat', type: 'strength', createdAt: fakeTs(1) });
  docs.set('users/u1/exercises/bench', {
    name: 'Bench press',
    type: 'strength',
    createdAt: fakeTs(2),
  });
  docs.set('users/u1/exercises/run', { name: 'Run', type: 'distance', createdAt: fakeTs(3) });
  docs.set('users/u1/exercises/pullups', {
    name: 'Pull-ups',
    type: 'repsOnly',
    createdAt: fakeTs(4),
  });
  docs.set('users/u1/exercises/plank', { name: 'Plank', type: 'timed', createdAt: fakeTs(5) });
  const w = (id: string, data: object) => docs.set(`users/u1/workouts/${id}`, { ...none, ...data });
  w('a-squat', {
    profileId: 'ana',
    exerciseId: 'squat',
    date: day(1),
    weight: 40,
    reps: 10,
    series: 3,
  });
  w('a-squat-small', {
    profileId: 'ana',
    exerciseId: 'squat',
    date: day(5),
    weight: 20,
    reps: 10,
    series: 3,
  });
  w('a-bench', {
    profileId: 'ana',
    exerciseId: 'bench',
    date: day(21),
    weight: 42.5,
    reps: 10,
    series: 3,
  });
  w('a-run', {
    profileId: 'ana',
    exerciseId: 'run',
    date: day(2),
    distance: 10.5,
    isIndoor: false,
  });
  w('z-pullups', { profileId: 'zoe', exerciseId: 'pullups', date: day(3), reps: 12, series: 3 });
  w('z-plank', { profileId: 'zoe', exerciseId: 'plank', date: day(4), seconds: 45, series: 3 });
  mockData.useProfilesStore.getState().start('u1');
  mockData.useExercisesStore.getState().start('u1');
  mockData.useWorkoutsStore.getState().start('u1');
}

async function renderTops() {
  await render(<TopsScreen />);
  await act(async () => {});
}

const sectionNames = () =>
  screen
    .getAllByTestId(/^tops-section-[^-]+$/)
    .map((el) => within(el).getByRole('header').props.children);
const rowIds = (profileId: string) =>
  screen
    .getAllByTestId(new RegExp(`^best-${profileId}-[^-]+$`))
    .map((el) => el.props.testID as string);

beforeEach(() => {
  mockData = makeFakeDataStores();
});

describe('TopsScreen', () => {
  it('shows the empty state with no workouts (criterion 6)', async () => {
    await renderTops();
    expect(screen.getByText('No personal bests yet')).toBeTruthy();
  });

  it('shows a section per profile by name, rows by exercise name (criterion 4)', async () => {
    seed();
    await renderTops();
    expect(sectionNames()).toEqual(['Ana', 'Zoe']);
    expect(screen.getByTestId('tops-section-zoe-avatar-icon')).toBeTruthy();
    expect(rowIds('ana')).toEqual(['best-ana-bench', 'best-ana-run', 'best-ana-squat']);
    expect(rowIds('zoe')).toEqual(['best-zoe-plank', 'best-zoe-pullups']);
  });

  it('formats each best with its date (criterion 4)', async () => {
    seed();
    await renderTops();
    const expectRow = (id: string, name: string, detail: string, date: string) => {
      const row = within(screen.getByTestId(`best-${id}`));
      expect(row.getByText(name)).toBeTruthy();
      expect(screen.getByTestId(`best-${id}-detail`)).toHaveTextContent(detail);
      expect(screen.getByTestId(`best-${id}-date`)).toHaveTextContent(date);
    };
    expectRow('ana-squat', 'Squat', '40 kg × 10 reps × 3 series = 1200 kg vol', 'Dec 1, 2026');
    expectRow(
      'ana-bench',
      'Bench press',
      '42.5 kg × 10 reps × 3 series = 1275 kg vol',
      'Dec 21, 2026',
    );
    expectRow('ana-run', 'Run', '10.5 km', 'Dec 2, 2026');
    expectRow('zoe-pullups', 'Pull-ups', '12 reps × 3 series = 36 total', 'Dec 3, 2026');
    expectRow('zoe-plank', 'Plank', '45s × 3 series = 135s total', 'Dec 4, 2026');
  });

  it('shows the runner-up after the best is deleted, with no other step (criterion 3; spec 005 c5)', async () => {
    seed();
    await renderTops();
    await act(async () => {
      mockData.useWorkoutsStore.getState().deleteWorkout('a-squat');
    });
    expect(screen.getByTestId('best-ana-squat-detail')).toHaveTextContent(
      '20 kg × 10 reps × 3 series = 600 kg vol',
    );
    await act(async () => {
      mockData.useWorkoutsStore.getState().deleteWorkout('a-squat-small');
    });
    expect(screen.queryByTestId('best-ana-squat')).toBeNull();
  });

  it('re-scores when an exercise changes type (criterion 5)', async () => {
    seed();
    await renderTops();
    await act(async () => {
      await mockData.useExercisesStore
        .getState()
        .updateExercise('pullups', { name: 'Pull-ups', type: 'timed' });
    });
    expect(screen.getByTestId('best-zoe-pullups-detail')).toHaveTextContent(
      '0s × 3 series = 0s total',
    );
  });
});
