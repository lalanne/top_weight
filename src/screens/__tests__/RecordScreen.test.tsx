// Spec 004 (and spec 003 criteria 1, 5): the Record tab.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { makeFakeDataStores } from '../../__tests__/helpers/fakeDataStores';
import { fakeTs } from '../../data/__tests__/helpers/fakeFirestore';
import { haptics } from '../../haptics';
import { RecordScreen } from '../RecordScreen';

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
jest.mock('../../auth/store', () => ({
  useAuthStore: (select: (s: object) => unknown) =>
    select({ user: { uid: 'u1', email: null }, signOut: jest.fn(), deleteAccount: jest.fn() }),
}));
jest.mock('../../haptics', () => ({
  haptics: { selection: jest.fn(), light: jest.fn(), medium: jest.fn(), success: jest.fn() },
}));
jest.mock('@react-native-community/datetimepicker', () => {
  const { View } = require('react-native');
  return { __esModule: true, default: (props: object) => <View {...props} /> };
});

const NOW = new Date(2026, 11, 27, 18, 0);
const flush = () => act(async () => {});

function seed() {
  const docs = mockData.firestore.docs;
  docs.set('users/u1/profiles/dad', { name: 'Dad', avatarIcon: 'dumbbell', createdAt: fakeTs(3) });
  docs.set('users/u1/profiles/ana', { name: 'Ana', avatarIcon: null, createdAt: fakeTs(2) });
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
  // Re-subscribe so the stores see the seeded documents.
  mockData.useProfilesStore.getState().start('u1');
  mockData.useExercisesStore.getState().start('u1');
}

async function renderRecord() {
  await render(<RecordScreen />);
  await flush();
}

async function pickExercise(id: string) {
  await fireEvent.press(screen.getByTestId('exercise-picker'));
  await fireEvent.press(screen.getByTestId(`exercise-picker-option-${id}`));
}

const valueOf = (field: string) => screen.getByTestId(`input-${field}-value`);

// Tap the value to type, as a user does, then leave the field.
async function typeValue(field: string, text: string) {
  await fireEvent.press(valueOf(field));
  const input = screen.getByTestId(`input-${field}-input`);
  await fireEvent.changeText(input, text);
  await fireEvent(input, 'blur');
}
const savedWorkouts = () =>
  [...mockData.firestore.docs.entries()].filter(([k]) => k.includes('/workouts/'));

beforeEach(async () => {
  jest.useFakeTimers({ now: NOW, doNotFake: ['nextTick', 'setImmediate', 'queueMicrotask'] });
  await AsyncStorage.clear();
  jest.clearAllMocks();
  mockData = makeFakeDataStores();
});
afterEach(() => {
  jest.useRealTimers();
});

describe('RecordScreen: profile and exercise', () => {
  it('switches profile with one tap on its chip', async () => {
    seed();
    await renderRecord();
    await fireEvent.press(screen.getByTestId('profile-chip-ana'));
    expect(screen.getByTestId('profile-chip-ana')).toBeSelected();
    expect(haptics.selection).toHaveBeenCalled();
  });

  it('opens the profile manager from "+" and shows the new profile (spec 003 c1)', async () => {
    await renderRecord();
    await fireEvent.press(screen.getByTestId('profile-add-button'));
    await fireEvent.press(screen.getByTestId('add-profile'));
    await fireEvent.changeText(screen.getByTestId('profile-name'), 'Ana');
    await fireEvent.press(screen.getByTestId('profile-save'));
    await flush();
    await fireEvent.press(screen.getByTestId('profiles-close'));
    expect(screen.getByTestId('profile-chip-id-1')).toHaveTextContent(/Ana/);
  });

  it('opens the exercise manager from "+" and lists the new exercise (spec 003 c5)', async () => {
    await renderRecord();
    await fireEvent.press(screen.getByTestId('exercise-add-button'));
    await fireEvent.press(screen.getByTestId('add-exercise'));
    await fireEvent.changeText(screen.getByTestId('exercise-name'), 'Run');
    await fireEvent.press(screen.getByTestId('exercise-save'));
    await flush();
    await fireEvent.press(screen.getByTestId('exercises-close'));
    await fireEvent.press(screen.getByTestId('exercise-picker'));
    expect(screen.getByTestId('exercise-picker-option-id-1')).toHaveTextContent(/Run/);
  });

  it('still opens the account screen', async () => {
    await renderRecord();
    await fireEvent.press(screen.getByTestId('account-button'));
    expect(screen.getByTestId('account-screen')).toBeTruthy();
  });
});

describe('RecordScreen: inputs per type (criterion 2)', () => {
  it.each([
    ['bench', ['weight', 'reps', 'series'], { weight: '0.0', reps: '10', series: '1' }],
    ['run', ['distance'], { distance: '0.0' }],
    ['pullups', ['reps', 'series'], { reps: '1', series: '1' }],
    ['plank', ['seconds', 'series'], { seconds: '0', series: '1' }],
  ] as const)('%s shows only its fields with the defaults', async (id, fields, defaults) => {
    seed();
    await renderRecord();
    await pickExercise(id);
    for (const f of ['weight', 'reps', 'series', 'distance', 'seconds']) {
      if ((fields as readonly string[]).includes(f)) {
        expect(valueOf(f)).toHaveTextContent((defaults as Record<string, string>)[f]);
      } else {
        expect(screen.queryByTestId(`input-${f}-value`)).toBeNull();
      }
    }
    expect(screen.queryByTestId('input-indoor-0') !== null).toBe(id === 'run');
  });

  it('defaults distance to Outdoors', async () => {
    seed();
    await renderRecord();
    await pickExercise('run');
    expect(screen.getByTestId('input-indoor-1')).toBeSelected();
  });

  it('enables Save exactly when profile, exercise and inputs are valid', async () => {
    seed();
    await renderRecord();
    expect(screen.getByTestId('save-button')).toBeDisabled();
    await fireEvent.press(screen.getByTestId('profile-chip-dad'));
    await pickExercise('bench');
    expect(screen.getByTestId('save-button')).toBeDisabled(); // 0 kg
    await fireEvent.press(screen.getByTestId('input-weight-increment'));
    expect(screen.getByTestId('save-button')).toBeEnabled();
    await pickExercise('pullups');
    expect(screen.getByTestId('save-button')).toBeEnabled(); // 1 × 1
  });

  it('fires a light haptic on stepper taps (criterion 8)', async () => {
    seed();
    await renderRecord();
    await pickExercise('bench');
    await fireEvent.press(screen.getByTestId('input-reps-increment'));
    expect(haptics.light).toHaveBeenCalled();
  });
});

describe('RecordScreen: saving', () => {
  async function fillStrength() {
    seed();
    await renderRecord();
    await fireEvent.press(screen.getByTestId('profile-chip-dad'));
    await pickExercise('bench');
    await typeValue('weight', '40');
    await typeValue('series', '3');
  }

  it('writes the workout, haptic, and shows "Saved!" for about 1.2 s (criterion 1)', async () => {
    await fillStrength();
    await fireEvent.press(screen.getByTestId('save-button'));
    const [[path, data]] = savedWorkouts();
    expect(path).toBe('users/u1/workouts/id-1');
    expect(data).toMatchObject({
      profileId: 'dad',
      exerciseId: 'bench',
      date: NOW,
      weight: 40,
      reps: 10,
      series: 3,
      distance: null,
      isIndoor: null,
      seconds: null,
    });
    expect(haptics.success).toHaveBeenCalled();
    expect(screen.getByTestId('saved-overlay')).toHaveTextContent(/Saved!/);
    await act(async () => {
      jest.advanceTimersByTime(1250);
    });
    expect(screen.queryByTestId('saved-overlay')).toBeNull();
  });

  it('keeps exercise, date and inputs when switching profile (criterion 3)', async () => {
    await fillStrength();
    await fireEvent.press(screen.getByTestId('save-button'));
    await fireEvent.press(screen.getByTestId('profile-chip-ana'));
    expect(screen.getByTestId('exercise-picker')).toHaveTextContent(/Bench press/);
    expect(valueOf('weight')).toHaveTextContent('40.0');
    expect(valueOf('series')).toHaveTextContent('3');
    await fireEvent.press(screen.getByTestId('save-button'));
    expect(savedWorkouts()[1][1]).toMatchObject({ profileId: 'ana', weight: 40, series: 3 });
  });

  it('resets inputs to the new type’s defaults when switching exercise (criterion 4)', async () => {
    await fillStrength();
    await pickExercise('pullups');
    expect(valueOf('reps')).toHaveTextContent('1');
    await pickExercise('bench');
    expect(valueOf('weight')).toHaveTextContent('0.0');
    expect(valueOf('reps')).toHaveTextContent('10');
  });

  it('limits the date to now and resets it to now after a save (criterion 6)', async () => {
    await fillStrength();
    await fireEvent.press(screen.getByTestId('date-field'));
    const picker = screen.getByTestId('date-field-picker');
    expect(picker.props.maximumDate).toEqual(NOW);
    const earlier = new Date(2026, 11, 26, 9, 30);
    await fireEvent(picker, 'onValueChange', { type: 'set' }, earlier);
    await fireEvent.press(screen.getByTestId('save-button'));
    expect(savedWorkouts()[0][1].date).toEqual(earlier);
    expect(screen.getByTestId('date-field')).toHaveTextContent('Dec 27, 2026, 18:00');
  });

  it('never stores a future date', async () => {
    await fillStrength();
    await fireEvent.press(screen.getByTestId('date-field'));
    await fireEvent(
      screen.getByTestId('date-field-picker'),
      'onValueChange',
      { type: 'set' },
      new Date(2027, 0, 1),
    );
    expect(screen.getByTestId('date-field')).toHaveTextContent('Dec 27, 2026, 18:00');
  });

  it('shows "Could not save" and keeps the inputs when the write fails (criterion 7)', async () => {
    await fillStrength();
    jest
      .spyOn(mockData.firestore.fs, 'setDoc')
      .mockRejectedValueOnce({ code: 'permission-denied' });
    await fireEvent.press(screen.getByTestId('save-button'));
    await flush();
    expect(screen.getByText(/Could not save/)).toBeTruthy();
    expect(valueOf('weight')).toHaveTextContent('40.0');
  });
});

describe('RecordScreen: last used (criterion 5)', () => {
  beforeEach(() => {
    jest.useRealTimers();
  });

  it('remembers the selection and preselects it next time', async () => {
    seed();
    await renderRecord();
    await fireEvent.press(screen.getByTestId('profile-chip-ana'));
    await pickExercise('run');
    await waitFor(async () =>
      expect(await AsyncStorage.getItem('topWeight.lastUsed.u1')).toBe(
        JSON.stringify({ profileId: 'ana', exerciseId: 'run' }),
      ),
    );
    // Remount, as on relaunch: a new key gives a fresh component.
    await screen.rerender(<RecordScreen key="relaunched" />);
    await waitFor(() => expect(screen.getByTestId('profile-chip-ana')).toBeSelected());
    expect(screen.getByTestId('profile-chip-ana')).toBeSelected();
    expect(screen.getByTestId('exercise-picker')).toHaveTextContent(/Run/);
    expect(screen.getByTestId('input-distance-value')).toBeTruthy();
  });

  it('leaves a picker empty when the remembered item was deleted', async () => {
    await AsyncStorage.setItem(
      'topWeight.lastUsed.u1',
      JSON.stringify({ profileId: 'gone', exerciseId: 'bench' }),
    );
    seed();
    await renderRecord();
    await waitFor(() =>
      expect(screen.getByTestId('exercise-picker')).toHaveTextContent(/Bench press/),
    );
    expect(screen.getByTestId('profile-chip-dad')).not.toBeSelected();
    expect(screen.getByTestId('profile-chip-ana')).not.toBeSelected();
    expect(screen.getByTestId('exercise-picker')).toHaveTextContent(/Bench press/);
  });
});
