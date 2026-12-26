// Spec 001, criteria 1–5 and 10 at the screen level.
import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { makeFakeAuth } from '../../auth/__tests__/helpers/fakeAuth';
import { SignInScreen } from '../SignInScreen';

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
jest.mock('../../auth/store', () => ({
  get useAuthStore() {
    return mockAuth.useAuthStore;
  },
}));

async function renderWith(opts?: { appleAvailable?: boolean }) {
  mockAuth = makeFakeAuth(opts);
  mockAuth.emit(null);
  await render(<SignInScreen />);
  await act(async () => {});
}

describe('SignInScreen', () => {
  it('offers Google, Apple and email sign-in (criteria 1, 10)', async () => {
    await renderWith();
    expect(screen.getByTestId('google-button')).toBeTruthy();
    expect(screen.getByTestId('apple-button')).toBeTruthy();
    expect(screen.getByTestId('email-input')).toBeTruthy();
    expect(screen.getByTestId('password-input')).toBeTruthy();
  });

  it('hides the Apple button where Apple sign-in is unavailable (Android)', async () => {
    await renderWith({ appleAvailable: false });
    expect(screen.queryByTestId('apple-button')).toBeNull();
  });

  it('signs in with Google and Apple (criteria 2, 10)', async () => {
    await renderWith();
    await fireEvent.press(screen.getByTestId('google-button'));
    await fireEvent.press(screen.getByTestId('apple-button'));
    expect(mockAuth.providers.google.signIn).toHaveBeenCalled();
    expect(mockAuth.providers.apple.signIn).toHaveBeenCalled();
  });

  it('signs in with email and password', async () => {
    await renderWith();
    await fireEvent.changeText(screen.getByTestId('email-input'), 'ana@example.com');
    await fireEvent.changeText(screen.getByTestId('password-input'), 'secret1');
    await fireEvent.press(screen.getByTestId('submit-button'));
    expect(mockAuth.providers.email.signIn).toHaveBeenCalledWith('ana@example.com', 'secret1');
  });

  it('registers in "Create account" mode (criterion 3)', async () => {
    await renderWith();
    await fireEvent.press(screen.getByTestId('mode-1'));
    await fireEvent.changeText(screen.getByTestId('email-input'), 'ana@example.com');
    await fireEvent.changeText(screen.getByTestId('password-input'), 'secret1');
    await fireEvent.press(screen.getByTestId('submit-button'));
    expect(mockAuth.providers.email.register).toHaveBeenCalledWith('ana@example.com', 'secret1');
  });

  it('shows the mapped error and stays on the screen (criterion 4)', async () => {
    await renderWith();
    mockAuth.providers.email.signIn.mockRejectedValueOnce({ code: 'auth/wrong-password' });
    await fireEvent.changeText(screen.getByTestId('email-input'), 'ana@example.com');
    await fireEvent.changeText(screen.getByTestId('password-input'), 'nope');
    await fireEvent.press(screen.getByTestId('submit-button'));
    expect(await screen.findByText('Incorrect email or password.')).toBeTruthy();
    expect(screen.getByTestId('sign-in-screen')).toBeTruthy();
  });

  it('shows a Google error under the Google button', async () => {
    await renderWith();
    mockAuth.providers.google.signIn.mockRejectedValueOnce({ code: 'auth/network-request-failed' });
    await fireEvent.press(screen.getByTestId('google-button'));
    expect(screen.getByTestId('social-error')).toHaveTextContent(
      'No connection. Check your internet and try again.',
    );
  });

  it('asks for the email before sending a reset link', async () => {
    await renderWith();
    await fireEvent.press(screen.getByTestId('forgot-password'));
    expect(mockAuth.providers.email.sendPasswordReset).not.toHaveBeenCalled();
    expect(screen.getByText('Enter your email first.')).toBeTruthy();
  });

  it('confirms a reset without revealing whether the email exists (criterion 5)', async () => {
    await renderWith();
    mockAuth.providers.email.sendPasswordReset.mockRejectedValueOnce({
      code: 'auth/user-not-found',
    });
    await fireEvent.changeText(screen.getByTestId('email-input'), 'nobody@example.com');
    await fireEvent.press(screen.getByTestId('forgot-password'));
    expect(mockAuth.providers.email.sendPasswordReset).toHaveBeenCalledWith('nobody@example.com');
    expect(screen.getByTestId('reset-confirmation')).toHaveTextContent(
      'If an account exists for nobody@example.com, a reset link is on its way.',
    );
  });

  it('shows the notice left by a stale account deletion (criterion 11)', async () => {
    await renderWith();
    await act(async () => {
      mockAuth.useAuthStore.setState({ notice: 'For your security, sign in again.' });
    });
    expect(screen.getByTestId('auth-notice')).toHaveTextContent(
      'For your security, sign in again.',
    );
  });
});
