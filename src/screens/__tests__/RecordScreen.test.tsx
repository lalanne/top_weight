// Spec 003, criteria 1 and 5: managers open from Record, and what they
// save appears in Record's pickers at once.
import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { makeFakeDataStores } from '../../__tests__/helpers/fakeDataStores';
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
jest.mock('../../auth/store', () => ({
  useAuthStore: (select: (s: object) => unknown) =>
    select({ user: null, signOut: jest.fn(), deleteAccount: jest.fn() }),
}));

const flush = () => act(async () => {});

beforeEach(() => {
  mockData = makeFakeDataStores();
});

describe('RecordScreen', () => {
  it('opens the profile manager from "+" and lists the new profile (criterion 1)', async () => {
    await render(<RecordScreen />);
    await fireEvent.press(screen.getByTestId('profile-add-button'));
    await fireEvent.press(screen.getByTestId('add-profile'));
    await fireEvent.changeText(screen.getByTestId('profile-name'), 'Ana');
    await fireEvent.press(screen.getByTestId('profile-save'));
    await flush();
    await fireEvent.press(screen.getByTestId('profiles-close'));

    await fireEvent.press(screen.getByTestId('profile-picker'));
    await fireEvent.press(screen.getByTestId('profile-picker-option-id-1'));
    expect(screen.getByTestId('profile-picker')).toHaveTextContent(/Ana/);
  });

  it('opens the exercise manager from "+" and lists the new exercise (criterion 5)', async () => {
    await render(<RecordScreen />);
    await fireEvent.press(screen.getByTestId('exercise-add-button'));
    await fireEvent.press(screen.getByTestId('add-exercise'));
    await fireEvent.changeText(screen.getByTestId('exercise-name'), 'Run');
    await fireEvent.press(screen.getByTestId('exercise-type-1'));
    await fireEvent.press(screen.getByTestId('exercise-save'));
    await flush();
    await fireEvent.press(screen.getByTestId('exercises-close'));

    await fireEvent.press(screen.getByTestId('exercise-picker'));
    expect(screen.getByTestId('exercise-picker-option-id-1')).toHaveTextContent(/Run/);
  });

  it('still opens the account screen', async () => {
    await render(<RecordScreen />);
    await fireEvent.press(screen.getByTestId('account-button'));
    expect(screen.getByTestId('account-screen')).toBeTruthy();
  });
});
