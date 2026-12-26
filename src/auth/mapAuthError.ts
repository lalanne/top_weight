import type { AuthErrorLike } from './types';

// Spec 001, criterion 4: Firebase error codes → plain language.
const INCORRECT = 'Incorrect email or password.';
export const RECENT_LOGIN_MESSAGE = 'For your security, sign in again, then delete your account.';

const MESSAGES: Record<string, string> = {
  'auth/wrong-password': INCORRECT,
  'auth/user-not-found': INCORRECT,
  // Newer Firebase Auth folds the two above into these (cheap and da2 saw it).
  'auth/invalid-credential': INCORRECT,
  'auth/invalid-login-credentials': INCORRECT,
  'auth/email-already-in-use': 'An account with this email already exists. Sign in instead.',
  // Firebase's own minimum; the app doesn't add a stricter one.
  'auth/weak-password': 'Password must be at least 6 characters.',
  'auth/invalid-email': 'Enter a valid email address.',
  'auth/missing-password': 'Enter your password.',
  'auth/too-many-requests': 'Too many attempts. Try again later.',
  'auth/network-request-failed': 'No connection. Check your internet and try again.',
  'auth/requires-recent-login': RECENT_LOGIN_MESSAGE,
  'app/not-configured': "Sign-in isn't set up yet.",
};

const GENERIC = 'Something went wrong. Please try again.';

export function mapAuthError(error: AuthErrorLike): { code: string; message: string } {
  const code = error?.code ?? 'unknown';
  return { code, message: MESSAGES[code] ?? GENERIC };
}
