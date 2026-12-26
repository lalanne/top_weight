import {
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
} from 'firebase/auth';

import { auth } from '../../firebase/firebaseApp';
import type { EmailAuth } from '../types';

function requireAuth() {
  if (!auth) throw { code: 'app/not-configured' };
  return auth;
}

export const emailAuth: EmailAuth = {
  async register(email, password) {
    await createUserWithEmailAndPassword(requireAuth(), email, password);
  },

  async signIn(email, password) {
    await signInWithEmailAndPassword(requireAuth(), email, password);
  },

  async sendPasswordReset(email) {
    await sendPasswordResetEmail(requireAuth(), email);
  },
};
