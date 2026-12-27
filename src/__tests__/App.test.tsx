import { act, fireEvent, render, screen } from '@testing-library/react-native';

import App from '../../App';
import { makeFakeAuth } from '../auth/__tests__/helpers/fakeAuth';
import { useExercisesStore } from '../exercises/store';
import { useProfilesStore } from '../profiles/store';
import { useWorkoutsStore } from '../workouts/store';

jest.mock('expo-apple-authentication', () => {
  const { Pressable } = require('react-native');
  return {
    AppleAuthenticationButton: (props: { onPress: () => void; testID?: string }) => (
      <Pressable testID={props.testID} onPress={props.onPress} />
    ),
    AppleAuthenticationButtonType: { CONTINUE: 1 },
    AppleAuthenticationButtonStyle: { BLACK: 2 },
  };
});

let mockAuth: ReturnType<typeof makeFakeAuth>;
jest.mock('../auth/store', () => ({
  get useAuthStore() {
    return mockAuth.useAuthStore;
  },
}));

const signedInUser = { uid: 'u1', email: 'ana@example.com', lastSignInAt: 1_800_000_000_000 };

beforeEach(() => {
  mockAuth = makeFakeAuth();
});

// Spec 001, criteria 1, 6, 7: the sign-in gate.
describe('App sign-in gate', () => {
  it('wraps the app in a gesture root, for swipe rows (spec 005)', async () => {
    await render(<App />);
    expect(screen.getByTestId('gesture-root')).toBeTruthy();
  });

  it('shows a loading screen until the auth state is known', async () => {
    await render(<App />);
    expect(screen.getByTestId('auth-loading')).toBeTruthy();
    expect(screen.queryByTestId('sign-in-screen')).toBeNull();
    expect(screen.queryByTestId('tab-record')).toBeNull();
  });

  it('shows only the sign-in screen when signed out (criterion 1)', async () => {
    await render(<App />);
    await act(async () => mockAuth.emit(null));
    expect(screen.getByTestId('sign-in-screen')).toBeTruthy();
    expect(screen.queryByTestId('tab-record')).toBeNull();
  });

  it('syncs profiles and exercises while signed in, and stops on sign-out (spec 003)', async () => {
    const startProfiles = jest.spyOn(useProfilesStore.getState(), 'start');
    const stopProfiles = jest.spyOn(useProfilesStore.getState(), 'stop');
    const startExercises = jest.spyOn(useExercisesStore.getState(), 'start');
    const stopExercises = jest.spyOn(useExercisesStore.getState(), 'stop');
    const startWorkouts = jest.spyOn(useWorkoutsStore.getState(), 'start');
    const stopWorkouts = jest.spyOn(useWorkoutsStore.getState(), 'stop');
    await render(<App />);
    await act(async () => mockAuth.emit(signedInUser));
    expect(startProfiles).toHaveBeenCalledWith('u1');
    expect(startExercises).toHaveBeenCalledWith('u1');
    expect(startWorkouts).toHaveBeenCalledWith('u1');
    await act(async () => mockAuth.emit(null));
    expect(stopProfiles).toHaveBeenCalled();
    expect(stopExercises).toHaveBeenCalled();
    expect(stopWorkouts).toHaveBeenCalled();
  });

  it('goes back to sign-in after signing out from Account (criterion 7)', async () => {
    await render(<App />);
    await act(async () => mockAuth.emit(signedInUser));
    await fireEvent.press(await screen.findByTestId('account-button'));
    await fireEvent.press(await screen.findByTestId('sign-out-button'));
    expect(await screen.findByTestId('sign-in-screen')).toBeTruthy();
    expect(screen.queryByTestId('account-screen')).toBeNull();
  });
});

// Spec 002, criterion 6.
describe('App tabs', () => {
  beforeEach(async () => {
    await render(<App />);
    await act(async () => mockAuth.emit(signedInUser));
  });

  it('shows five tabs in the order Record, History, Tops, Evolution, Compare', async () => {
    const tabs = await screen.findAllByTestId(/^tab-/);
    expect(tabs.map((t) => t.props.testID)).toEqual([
      'tab-record',
      'tab-history',
      'tab-tops',
      'tab-evolution',
      'tab-compare',
    ]);
  });

  it('opens on the Record tab (criterion 2: lands on Record)', async () => {
    expect(await screen.findByTestId('record-screen')).toBeTruthy();
  });
});
