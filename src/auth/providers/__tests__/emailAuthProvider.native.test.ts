// Spec 001, criteria 3 and 5 (native).
import {
  createUserWithEmailAndPassword,
  getAuth,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
} from '@react-native-firebase/auth';

import { emailAuth } from '../emailAuthProvider.native';

const saved = process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN;
beforeEach(() => {
  jest.clearAllMocks();
  process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN = 'top-weight.firebaseapp.com';
});
afterAll(() => {
  process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN = saved;
});

describe('emailAuth (native)', () => {
  it('registers with exactly email and password', async () => {
    (createUserWithEmailAndPassword as jest.Mock).mockResolvedValueOnce({ user: {} });
    await emailAuth.register('ana@example.com', 'secret1');
    expect(createUserWithEmailAndPassword).toHaveBeenCalledWith(
      getAuth(),
      'ana@example.com',
      'secret1',
    );
  });

  it('signs in with exactly email and password', async () => {
    (signInWithEmailAndPassword as jest.Mock).mockResolvedValueOnce({ user: {} });
    await emailAuth.signIn('ana@example.com', 'secret1');
    expect(signInWithEmailAndPassword).toHaveBeenCalledWith(
      getAuth(),
      'ana@example.com',
      'secret1',
    );
  });

  it('sends the reset email with explicit action-code settings', async () => {
    // The native SDK throws without them since Dynamic Links shut down
    // (cheap and da2 both hit this).
    (sendPasswordResetEmail as jest.Mock).mockResolvedValueOnce(undefined);
    await emailAuth.sendPasswordReset('ana@example.com');
    expect(sendPasswordResetEmail).toHaveBeenCalledWith(getAuth(), 'ana@example.com', {
      url: 'https://top-weight.firebaseapp.com',
      handleCodeInApp: false,
    });
  });

  it('fails as not configured without an auth domain', async () => {
    delete process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN;
    await expect(emailAuth.sendPasswordReset('a@b.c')).rejects.toEqual({
      code: 'app/not-configured',
    });
  });
});
