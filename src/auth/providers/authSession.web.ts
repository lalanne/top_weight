import { deleteUser, onAuthStateChanged, signOut } from 'firebase/auth';

import { auth } from '../../firebase/firebaseApp';
import type { AuthSession } from '../types';
import { toAuthUser } from './toAuthUser';

export const authSession: AuthSession = {
  onAuthStateChanged(callback) {
    if (!auth) {
      // No Firebase config: show the sign-in screen, not a stuck spinner.
      callback(null);
      return () => {};
    }
    return onAuthStateChanged(auth, (user) => callback(user ? toAuthUser(user) : null));
  },

  async signOut() {
    if (auth) await signOut(auth);
  },

  async deleteCurrentUser() {
    if (!auth?.currentUser) throw { code: 'auth/no-current-user' };
    await deleteUser(auth.currentUser);
  },
};
