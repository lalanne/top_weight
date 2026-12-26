// Spec 001, criterion 4.
import { mapAuthError } from '../mapAuthError';

describe('mapAuthError', () => {
  it.each([
    ['auth/wrong-password', 'Incorrect email or password.'],
    ['auth/user-not-found', 'Incorrect email or password.'],
    ['auth/invalid-credential', 'Incorrect email or password.'],
    ['auth/invalid-login-credentials', 'Incorrect email or password.'],
    ['auth/email-already-in-use', 'An account with this email already exists. Sign in instead.'],
    ['auth/weak-password', 'Password must be at least 6 characters.'],
    ['auth/invalid-email', 'Enter a valid email address.'],
    ['auth/missing-password', 'Enter your password.'],
    ['auth/too-many-requests', 'Too many attempts. Try again later.'],
    ['auth/network-request-failed', 'No connection. Check your internet and try again.'],
    ['auth/requires-recent-login', 'For your security, sign in again, then delete your account.'],
    ['app/not-configured', "Sign-in isn't set up yet."],
  ])('%s → plain-language message', (code, message) => {
    expect(mapAuthError({ code })).toEqual({ code, message });
  });

  it('falls back to a generic message for unknown or missing codes', () => {
    expect(mapAuthError({ code: 'auth/whatever' }).message).toBe(
      'Something went wrong. Please try again.',
    );
    expect(mapAuthError({})).toEqual({
      code: 'unknown',
      message: 'Something went wrong. Please try again.',
    });
  });
});
