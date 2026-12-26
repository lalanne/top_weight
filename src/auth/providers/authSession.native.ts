import { deleteUser, getAuth, onAuthStateChanged, signOut } from '@react-native-firebase/auth';
import { GoogleSignin } from '@react-native-google-signin/google-signin';

import type { AuthSession } from '../types';
import { toAuthUser } from './toAuthUser';

// One @react-native-firebase Auth instance for every provider on native.
export const authSession: AuthSession = {
  onAuthStateChanged(callback) {
    return onAuthStateChanged(getAuth(), (user) => callback(user ? toAuthUser(user) : null));
  },

  async signOut() {
    await signOut(getAuth());
    try {
      await GoogleSignin.signOut();
    } catch {
      // Best effort: clearing Google's session mustn't block signing out.
    }
  },

  async deleteCurrentUser() {
    const user = getAuth().currentUser;
    if (!user) throw { code: 'auth/no-current-user' };
    await deleteUser(user);
  },
};
