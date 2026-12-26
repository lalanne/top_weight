import {
  createUserWithEmailAndPassword,
  getAuth,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
} from '@react-native-firebase/auth';

import type { EmailAuth } from '../types';

// The native SDK throws when no action-code settings are passed, since
// Firebase Dynamic Links shut down (cheap and da2 both hit it). Firebase's
// own hosted page handles the reset link.
function actionCodeSettings() {
  const domain = process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN;
  if (!domain) throw { code: 'app/not-configured' };
  return { url: `https://${domain}`, handleCodeInApp: false };
}

export const emailAuth: EmailAuth = {
  async register(email, password) {
    // No verification email: spec 001 doesn't require one.
    await createUserWithEmailAndPassword(getAuth(), email, password);
  },

  async signIn(email, password) {
    await signInWithEmailAndPassword(getAuth(), email, password);
  },

  async sendPasswordReset(email) {
    await sendPasswordResetEmail(getAuth(), email, actionCodeSettings());
  },
};
