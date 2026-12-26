import { OAuthProvider, signInWithRedirect } from 'firebase/auth';

import { auth } from '../../firebase/firebaseApp';
import type { AppleAuth } from '../types';

// Sign in with Apple on web through Firebase's apple.com provider, using
// the redirect flow for the same Safari reason as Google (spec 010).
export const appleAuth: AppleAuth = {
  async isAvailable() {
    return auth !== null;
  },

  async signIn() {
    if (!auth) throw { code: 'app/not-configured' };
    const provider = new OAuthProvider('apple.com');
    provider.addScope('email');
    provider.addScope('name');
    await signInWithRedirect(auth, provider);
  },
};
